"""นำเข้ารายงานการเงินที่ฝ่ายบัญชี (CFO) จัดทำ → data/fin.json สำหรับหน้า การเงิน > รายงานการเงิน

ใช้:  python3 scripts/import_fin.py raw/finance/STG_Group_MM.YY*.xlsx [raw/finance/TWP*.xlsx ...] [--year 2026]

ไฟล์หลัก (บังคับ) = ไฟล์รวมกลุ่มของฝ่ายบัญชี มีชีท
  STG_PL_Group (รวมกลุ่ม) · STG_PL / STP_PL / TWP_PL (Management P&L รายบริษัท) · STG_TB / STP_TB / TWP_TB (งบทดลองรายบัญชี × เดือน)
ไฟล์เสริม (ไม่บังคับ) = ไฟล์รายบริษัทที่มีชีทปีก่อน เช่น TWP: PL-2025 / TB-2025 → ใช้เทียบ YoY

ผลที่ได้ (ตัวเลขทุกตัวมาจากไฟล์บัญชีตามเซลล์ ไม่คำนวณใหม่ ยกเว้นผลรวมเพื่อ "ตรวจ" เท่านั้น)
- pl[บริษัท][บรรทัด][YYYY-MM] = บาท ตามชีท PL (รายได้เป็นบวก ค่าใช้จ่ายเป็นบวก กำไรติดลบ = ขาดทุน)
- accounts[บริษัท] = ทุกบัญชีหมวด 4–6 ใน TB ที่มีรายการ × เดือน + บรรทัด P&L ที่บัญชีนั้นถูกรวม (ตามสูตรในชีท TB)
- notes = หมายเหตุอธิบายท้ายบรรทัดในชีท STG_PL_Group
- checks = ผลตรวจความสอดคล้อง (PL = ผลรวม TB · รวมกลุ่ม เทียบผลรวม 3 บริษัท)

data/ และ raw/ อยู่ใน .gitignore — ห้าม commit ตัวเลขธุรกิจ
"""
import sys, os, re, json, hashlib, argparse, datetime
import openpyxl

MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
KEYS = {'Sales': 'sales', 'Service': 'service', 'Rental Inc.': 'rentinc', 'Other Income': 'other', 'Total Income': 'income',
        'Cost of Goods Sold': 'cogs', 'Gross Margin': 'gm', '% Gross Margin': 'gmp', 'Selling Expenses': 'sell',
        'Salary and Employee Benefits': 'salary', 'Rental': 'rental', 'Repair and Maintenance': 'rm', 'Utilities': 'util',
        'Bank Charges': 'bank', 'Director Fee': 'director', 'Professional Fee': 'prof', 'Insurance': 'ins',
        'Donation and CSR': 'csr', 'Travelling': 'travel', 'Bad Debt': 'baddebt', 'Taxes and Dues': 'taxdues', 'Others': 'others',
        'Selling and Admin Exp.': 'sga', 'EBITDA': 'ebitda', 'Provision for Expenses': 'prov', 'Depreciation': 'dep',
        'Amortization': 'amort', 'EBIT': 'ebit', 'Interest Expenses': 'int', 'EBT': 'ebt', 'Corporate Tax': 'tax', 'Net Income': 'np'}
INCOME_LINES = {'sales', 'service', 'rentinc', 'other'}
REQUIRED = ['income', 'cogs', 'gm', 'sga', 'ebitda', 'ebit', 'ebt', 'np']
COS = ['STG', 'STP', 'TWP']


def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def read_pl(ws, year):
    """คืน (ลำดับบรรทัด, {key: {ym: v}}, notes) จากชีท PL รูปแบบฝ่ายบัญชี (หัว Jan..Dec)"""
    hrow, cols = None, {}
    for row in ws.iter_rows(min_row=1, max_row=12):
        c = {x.column: f'{year}-{MON.index(x.value) + 1:02d}' for x in row if isinstance(x.value, str) and x.value.strip() in MON}
        if len(c) == 12: hrow, cols = row[0].row, c; break
    if not hrow: raise SystemExit(f'ชีท {ws.title}: ไม่พบแถวหัว Jan–Dec')
    last = max(cols)
    order, pl, notes = [], {}, []
    for row in ws.iter_rows(min_row=hrow + 1):
        lab = next((x for x in row[:3] if isinstance(x.value, str) and x.value.strip()), None)
        if not lab: continue
        name = lab.value.strip()
        if name not in KEYS: continue
        k = KEYS[name]
        if k in pl: continue
        order.append([k, name]); pl[k] = {}
        for x in row:
            if x.column in cols and isinstance(x.value, (int, float)): pl[k][cols[x.column]] = round(float(x.value), 2)
        for x in row:   # หมายเหตุอธิบายท้ายบรรทัด (ข้อความหลังคอลัมน์ Dec)
            if x.column > last and isinstance(x.value, str) and len(x.value.strip()) > 3:
                notes.append({'line': k, 'label': name, 'text': x.value.strip(), 'cell': x.coordinate})
    return order, pl, notes


def read_tb(ws, year):
    """บัญชีหมวด 4–6/9 ใน TB → [{acc, name, line, m:{ym: v}}] · บรรทัด = แถวสรุปถัดไปใต้กลุ่มบัญชี"""
    hdr = [c for c in next(ws.iter_rows(min_row=1, max_row=1, values_only=True))]
    cols = {i: f'{year}-{MON.index(h) + 1:02d}' for i, h in enumerate(hdr) if isinstance(h, str) and h.strip() in MON}
    out, pend, started = [], [], False
    for r in ws.iter_rows(min_row=2, values_only=True):
        a = r[0]
        code = str(a).strip() if a is not None else ''
        if re.fullmatch(r'\d{7}', code):
            if code[0] in '4569': started = True
            if not started: continue
            m = {cols[i]: round(float(r[i]), 2) for i in cols if isinstance(r[i], (int, float)) and abs(r[i]) > 0.004}
            pend.append({'acc': code, 'name': (r[2] or r[1] or '').strip() if isinstance(r[2] or r[1], str) else str(r[1] or ''), 'm': m})
        elif started and isinstance(a, str) and a.strip():
            lab = a.strip()
            k = KEYS.get(lab) or ('tax' if lab == 'TOTAL' else None)
            for p in pend:
                p['line'] = k or lab
                if p['m']: out.append(p)
            pend = []
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('files', nargs='+'); ap.add_argument('--year', default='2026')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'data', 'fin.json'))
    a = ap.parse_args(); Y = a.year; PY = str(int(Y) - 1)
    main_f = a.files[0]
    wb = openpyxl.load_workbook(main_f, data_only=True)
    need = ['STG_PL_Group'] + [c + '_PL' for c in COS] + [c + '_TB' for c in COS]
    miss = [s for s in need if s not in wb.sheetnames]
    if miss: sys.exit('ไฟล์หลักขาดชีท: ' + ', '.join(miss))
    pl, order, notes, accounts, srcs = {}, None, [], {}, [{'file': os.path.basename(main_f), 'sha256': sha(main_f), 'sheets': need}]
    o, pl['GRP'], notes = read_pl(wb['STG_PL_Group'], Y)
    order = o
    for c in COS:
        _, pl[c], _ = read_pl(wb[c + '_PL'], Y)
        accounts[c] = read_tb(wb[c + '_TB'], Y)
    for k in REQUIRED:
        if k not in pl['GRP']: sys.exit('ไม่พบบรรทัดที่จำเป็นในชีท STG_PL_Group: ' + k)
    # ไฟล์เสริม: ชีทปีก่อน (PL-YYYY / TB-YYYY) ของบริษัทที่ระบุในชื่อไฟล์
    prior = {}
    for f in a.files[1:]:
        co = next((c for c in COS if os.path.basename(f).upper().startswith(c)), None)
        if not co: print('ข้าม (ระบุบริษัทจากชื่อไฟล์ไม่ได้):', f); continue
        w2 = openpyxl.load_workbook(f, data_only=True)
        used = []
        if 'PL-' + PY in w2.sheetnames:
            _, p2, _ = read_pl(w2['PL-' + PY], PY)
            for k, v in p2.items(): pl[co].setdefault(k, {}).update(v)
            used.append('PL-' + PY)
        if 'TB-' + PY in w2.sheetnames:
            t2 = {x['acc']: x for x in read_tb(w2['TB-' + PY], PY)}
            for x in accounts[co]:
                if x['acc'] in t2: x['m'].update(t2.pop(x['acc'])['m'])
            accounts[co].extend(t2.values())
            used.append('TB-' + PY)
        if used: prior[co] = PY; srcs.append({'file': os.path.basename(f), 'sha256': sha(f), 'sheets': used})
    # เดือนที่มีรายงาน = รายได้รวมกลุ่มไม่เป็นศูนย์
    months = sorted(m for m, v in pl['GRP']['income'].items() if v and m.startswith(Y))
    checks = []
    for c in COS:   # PL รายบริษัท = ผลรวมบัญชีใน TB ตามบรรทัด (ตรวจ ไม่แก้ตัวเลข)
        for k in ['sales', 'cogs', 'dep', 'int']:
            for m in months:
                tb = sum(x['m'].get(m, 0) for x in accounts[c] if x['line'] == k) * (-1 if k in INCOME_LINES else 1)
                d = round(pl[c].get(k, {}).get(m, 0) - tb, 2)
                if abs(d) > 1: checks.append({'type': 'pl_vs_tb', 'co': c, 'line': k, 'ym': m, 'diff': d})
    elim = {}
    for k in ['income', 'cogs', 'sga', 'ebitda', 'np']:
        for m in months:
            d = round(pl['GRP'][k].get(m, 0) - sum(pl[c].get(k, {}).get(m, 0) for c in COS), 2)
            if abs(d) > 1: elim.setdefault(k, {})[m] = d
    for c in accounts:   # เครื่องหมายแบบ P&L: รายได้เป็นบวก
        for x in accounts[c]:
            if x['line'] in INCOME_LINES: x['m'] = {m: -v for m, v in x['m'].items()}
    out = {'source': {'files': srcs, 'imported_at': datetime.datetime.now().isoformat(timespec='seconds'),
                      'note': 'รายงานฝ่ายบัญชี (Management P&L) จาก TRCloud งบทดลองรวมรายการปิดบัญชี + รายการปรับปรุงเพื่อการบริหาร'},
           'year': Y, 'months': months, 'prior': prior, 'lines': order, 'pl': pl, 'accounts': accounts,
           'notes': notes, 'checks': checks, 'elim': elim}
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    json.dump(out, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('บันทึก', os.path.abspath(a.out))
    print('เดือนที่มีรายงาน:', months[0], '–', months[-1], f'({len(months)} เดือน) · บรรทัด {len(order)} · บัญชี',
          {c: len(v) for c, v in accounts.items()}, '· ปีก่อน', prior or '-', '· หมายเหตุ', len(notes))
    print('ตรวจ PL = TB:', 'ผ่าน' if not checks else f'ต่าง {len(checks)} จุด')
    print('รวมกลุ่ม − ผลรวม 3 บริษัท:', 'เท่ากัน' if not elim else 'มีผลต่าง (ตัดรายการระหว่างกัน) ใน ' + ', '.join(elim))


if __name__ == '__main__':
    main()
