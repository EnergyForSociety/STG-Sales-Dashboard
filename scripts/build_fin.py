"""สร้าง data/fin.json สำหรับหน้า การเงิน > รายงานการเงิน — ตัวเลขหลักมาจาก TRCloud โดยตรง

ใช้:
  python3 scripts/build_fin.py --tb raw/finance/tb --acct "raw/finance/STG_Group_10.26 - new.xlsx" [--prior raw/finance/TWP10.26.xlsx ...]

แหล่งข้อมูล (ลำดับความสำคัญ)
1. TRCloud งบทดลอง (get_trial_balance_live, อ่านอย่างเดียว) รายเดือน × บริษัท → ไฟล์ดิบ raw/finance/tb/<CO>_<from>_<to>.json
   = แหล่งหลักของปี 2569 ทุกตัวเลข (ไม่รวมรายการปิดบัญชี)
2. ไฟล์บัญชี (Excel ของฝ่ายบัญชี) ใช้เพียง 3 อย่าง
   - โครงจัดกลุ่มบัญชี → บรรทัด Management P&L (เขียนลง config/fin_mapping.json ให้ฝ่ายบัญชียืนยัน แก้ได้โดยไม่แก้โค้ด)
   - ตัวเลขปี 2568 จากโปรแกรมบัญชีเก่า Express (ชีท PL-2025) → เทียบ YoY เท่านั้น
   - ตัวเลขปี 2569 ของฝ่ายบัญชี → กระทบยอดกับ TRCloud ในหน้าสถานะ (ไม่ใช้แสดงผลหลัก)
data/ และ raw/ อยู่ใน .gitignore — ห้าม commit ตัวเลขธุรกิจ
"""
import os, re, sys, json, glob, argparse, datetime, hashlib
sys.path.insert(0, os.path.dirname(__file__))
import openpyxl
from import_fin import read_pl, read_tb, KEYS, INCOME_LINES, COS

ROOT = os.path.join(os.path.dirname(__file__), '..')
MAPF = os.path.join(ROOT, 'config', 'fin_mapping.json')
# บรรทัด Management P&L (ตามรูปแบบรายงานฝ่ายบัญชี) · ชนิด: in = รายได้, ex = ค่าใช้จ่าย, sum = ผลรวม/กำไร
LINES = [('sales', 'ยอดขาย (Sales)', 'in'), ('service', 'รายได้ค่าบริการ (Service)', 'in'), ('rentinc', 'รายได้ค่าเช่า (Rental Inc.)', 'in'),
         ('other', 'รายได้อื่น (Other Income)', 'in'), ('income', 'รายได้รวม (Total Income)', 'sum'), ('cogs', 'ต้นทุนขาย (COGS)', 'ex'),
         ('gm', 'กำไรขั้นต้น (Gross Margin)', 'sum'), ('sell', 'ค่าใช้จ่ายในการขาย', 'ex'), ('salary', 'เงินเดือนและสวัสดิการพนักงาน', 'ex'),
         ('rental', 'ค่าเช่าและค่าบริการ', 'ex'), ('rm', 'ค่าซ่อมแซมและบำรุงรักษา', 'ex'), ('util', 'ค่าสาธารณูปโภค', 'ex'),
         ('bank', 'ค่าธรรมเนียมธนาคาร/บัตรเครดิต', 'ex'), ('director', 'ค่าตอบแทนกรรมการ', 'ex'), ('prof', 'ค่าธรรมเนียมวิชาชีพ/Management Fee', 'ex'),
         ('ins', 'ค่าเบี้ยประกันภัย', 'ex'), ('csr', 'บริจาคและ CSR', 'ex'), ('travel', 'ค่าเดินทาง', 'ex'), ('baddebt', 'หนี้สูญ', 'ex'),
         ('taxdues', 'ภาษีและค่าธรรมเนียม', 'ex'), ('others', 'ค่าใช้จ่ายอื่น', 'ex'), ('sga', 'ค่าใช้จ่ายขายและบริหาร (SG&A)', 'sum'),
         ('ebitda', 'EBITDA', 'sum'), ('prov', 'ประมาณการผลประโยชน์พนักงาน/หนี้สงสัยจะสูญ', 'ex'), ('dep', 'ค่าเสื่อมราคา', 'ex'),
         ('amort', 'ค่าตัดจำหน่าย', 'ex'), ('ebit', 'EBIT', 'sum'), ('int', 'ดอกเบี้ยจ่าย', 'ex'), ('ebt', 'EBT', 'sum'),
         ('tax', 'ภาษีเงินได้นิติบุคคล', 'ex'), ('np', 'กำไร(ขาดทุน)สุทธิ', 'sum')]
SGA = ['sell', 'salary', 'rental', 'rm', 'util', 'bank', 'director', 'prof', 'ins', 'csr', 'travel', 'baddebt', 'taxdues', 'others']
# บัญชีที่ไม่มีในโครงของฝ่ายบัญชี → จัดตามหัวบัญชี (ติดธง unmapped ให้ตรวจ)
FALLBACK = [('4001', 'sales'), ('410', 'service'), ('411', 'rentinc'), ('42', 'other'), ('5101', 'cogs'), ('5111', 'cogs'), ('5151', 'cogs'),
            ('512', 'salary'), ('513', 'rm'), ('514', 'rental'), ('520', 'sell'), ('5301', 'salary'), ('5302', 'director'), ('5303', 'rental'),
            ('5304', 'others'), ('5305', 'util'), ('5306', 'taxdues'), ('5307', 'ins'), ('5308', 'rm'), ('5309', 'dep'), ('5310', 'amort'),
            ('5311', 'others'), ('5312', 'others'), ('550', 'int'), ('600', 'tax'), ('9', 'others')]


def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def totals(L, m):
    g = lambda k: L.get(k, {}).get(m, 0.0)
    inc = sum(g(k) for k in ('sales', 'service', 'rentinc', 'other'))
    gm = inc - g('cogs'); sga = sum(g(k) for k in SGA); ebitda = gm - sga
    ebit = ebitda - g('prov') - g('dep') - g('amort'); ebt = ebit - g('int'); np = ebt - g('tax')
    for k, v in (('income', inc), ('gm', gm), ('sga', sga), ('ebitda', ebitda), ('ebit', ebit), ('ebt', ebt), ('np', np)):
        L.setdefault(k, {})[m] = round(v, 2)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--tb', required=True); ap.add_argument('--acct', required=True)
    ap.add_argument('--prior', nargs='*', default=[]); ap.add_argument('--year', default='2026')
    ap.add_argument('--out', default=os.path.join(ROOT, 'data', 'fin.json'))
    a = ap.parse_args(); Y = a.year; PY = str(int(Y) - 1)

    # ---------- 1) โครงจัดกลุ่มจากไฟล์บัญชี → config/fin_mapping.json ----------
    wb = openpyxl.load_workbook(a.acct, data_only=True)
    acct_pl, acct_acc = {}, {}
    _, acct_pl['GRP'], notes = read_pl(wb['STG_PL_Group'], Y)
    for c in COS:
        _, acct_pl[c], _ = read_pl(wb[c + '_PL'], Y)
        acct_acc[c] = read_tb(wb[c + '_TB'], Y)
    mp = json.load(open(MAPF, encoding='utf-8')) if os.path.exists(MAPF) else {}
    amap = mp.get('accounts', {})
    for c in COS:   # อ่านโครงจาก TB ทุกบัญชี (รวมบัญชีที่ยังไม่มีรายการ) — ไม่ทับค่าที่ฝ่ายบัญชีแก้แล้ว
        ws = wb[c + '_TB']; pend, started = [], False
        for r in ws.iter_rows(min_row=2, values_only=True):
            code = str(r[0]).strip() if r[0] is not None else ''
            if re.fullmatch(r'\d{7}', code):
                if code[0] in '4569': started = True
                if started: pend.append(code)
            elif started and isinstance(r[0], str) and r[0].strip():
                k = KEYS.get(r[0].strip()) or ('tax' if r[0].strip() == 'TOTAL' else None)
                for p in pend:
                    if k and p not in amap: amap[p] = k
                pend = []
    mp = {'_note': 'จัดบัญชี (รหัส 7 หลัก) → บรรทัด Management P&L · สร้างจากโครงชีท TB ในไฟล์ฝ่ายบัญชี · แก้ได้โดยไม่ต้องแก้โค้ด — ทุกการเปลี่ยนให้ฝ่ายบัญชียืนยัน',
          'version': mp.get('version') or datetime.date.today().isoformat(), 'lines': [[k, l, t] for k, l, t in LINES],
          'accounts': dict(sorted(amap.items()))}
    os.makedirs(os.path.dirname(MAPF), exist_ok=True)
    json.dump(mp, open(MAPF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    def line_of(acc):
        if acc in amap: return amap[acc], False
        for p, k in FALLBACK:
            if acc.startswith(p): return k, True
        return 'others', True

    # ---------- 2) TRCloud งบทดลองรายเดือน ----------
    files = sorted(glob.glob(os.path.join(a.tb, '*.json')))
    pl, accounts, mtd, unmapped, srcs, bank = {c: {} for c in COS}, {c: {} for c in COS}, {}, set(), [], {c: {} for c in COS}
    for f in files:
        co, d0, d1 = os.path.basename(f)[:-5].split('_')
        if co not in COS: continue
        j = json.load(open(f, encoding='utf-8'))
        ym = d0[:7]
        full = d0.endswith('-01') and (datetime.date.fromisoformat(d1) + datetime.timedelta(days=1)).day == 1
        if not full: mtd[co] = {'ym': ym, 'from': d0, 'to': d1}
        srcs.append({'file': os.path.basename(f), 'co': co, 'from': d0, 'to': d1, 'sha256': sha(f)[:16]})
        for r in j['result']:
            acc = r['acc_code']
            if r.get('category') == 'head' or not re.fullmatch(r'\d{7}', acc): continue
            dr, cr = float(r['dr']), float(r['cr'])
            if acc[0] in '4569':
                net = dr - cr
                if abs(net) < 0.005: continue
                k, fb = line_of(acc)
                if fb: unmapped.add((co, acc, r['acc_name'], k))
                v = -net if k in INCOME_LINES else net
                if not full: continue   # เดือนที่ยังไม่ครบ (MTD) ไม่นำเข้า P&L
                pl[co].setdefault(k, {})[ym] = round(pl[co].get(k, {}).get(ym, 0) + v, 2)
                x = accounts[co].setdefault(acc, {'acc': acc, 'name': r['acc_name'], 'line': k, 'm': {}})
                x['m'][ym] = round(x['m'].get(ym, 0) + v, 2)
            elif acc[:3] in ('100', '101', '102', '103') and full:   # เงินสด/เงินฝาก ยอดปลายเดือน (อ้างอิง)
                bank[co][ym] = round(bank[co].get(ym, 0) + float(r['cf']), 2)
    months = sorted({m for c in COS for k in pl[c] for m in pl[c][k]})
    months = [m for m in months if m.startswith(Y)]
    for c in COS:
        for m in months: totals(pl[c], m)
    grp = {}
    for k, _, _ in LINES:
        for m in months:
            grp.setdefault(k, {})[m] = round(sum(pl[c].get(k, {}).get(m, 0) for c in COS), 2)
    pl['GRP'] = grp

    # ---------- 3) ปีก่อน (Express) จากไฟล์บัญชี → เทียบ YoY ----------
    prior = {}
    for f in a.prior:
        co = next((c for c in COS if os.path.basename(f).upper().startswith(c)), None)
        if not co: print('ข้าม (ระบุบริษัทจากชื่อไฟล์ไม่ได้):', f); continue
        w2 = openpyxl.load_workbook(f, data_only=True)
        if 'PL-' + PY not in w2.sheetnames: print('ไม่มีชีท PL-' + PY, 'ใน', f); continue
        _, p2, _ = read_pl(w2['PL-' + PY], PY)
        pm = sorted(m for m, v in p2.get('income', {}).items() if v)
        for k, v in p2.items():
            if k == 'gmp': continue
            for m, x in v.items():
                if m in pm: pl[co].setdefault(k, {})[m] = x
        prior[co] = {'year': PY, 'months': pm, 'file': os.path.basename(f), 'sheet': 'PL-' + PY, 'sha256': sha(f)[:16]}
    if all(c in prior for c in COS):   # รวมกลุ่มปีก่อนได้เฉพาะเมื่อมีครบทุกบริษัท
        for k in pl['GRP']:
            for m in prior[COS[0]]['months']:
                pl['GRP'][k][m] = round(sum(pl[c].get(k, {}).get(m, 0) for c in COS), 2)

    # ---------- 4) กระทบยอดกับไฟล์บัญชี (ปี Y) ----------
    rec = []
    for c in COS + ['GRP']:
        for m in months:
            for k in ('income', 'cogs', 'sga', 'ebitda', 'dep', 'np'):
                t = pl[c].get(k, {}).get(m); x = acct_pl[c].get(k, {}).get(m)
                if t is None or x is None or (x == 0 and m > max(mm for mm, v in acct_pl['GRP']['income'].items() if v)): continue
                rec.append([c, m, k, t, x])
    acct_months = sorted(m for m, v in acct_pl['GRP']['income'].items() if v and m.startswith(Y))
    rec_acc = []   # รายบัญชี: TRCloud เทียบชีทข้อมูลดิบในไฟล์บัญชี (<CO>_data) — ชี้ว่าต่างที่บัญชีไหน
    for c in COS:
        rows = list(wb[c + '_data'].iter_rows(values_only=True))
        hdr = next((r for r in rows if r and r[0] == 'รหัสบัญชี'), None)
        if not hdr: continue
        idx = {i: h for i, h in enumerate(hdr) if isinstance(h, str) and re.fullmatch(r'\d{4}-\d\d', h)}
        fdat = {}
        for r in rows:
            code = str(r[0]).strip() if r and r[0] is not None else ''
            if re.fullmatch(r'\d{7}', code) and code[0] in '4569':
                fdat[code] = (r[1], {h: float(r[i] or 0) for i, h in idx.items()})
        trc = {x['acc']: x for x in accounts[c].values()}
        for acc in sorted(set(trc) | set(fdat)):
            k = trc[acc]['line'] if acc in trc else line_of(acc)[0]
            name = trc[acc]['name'] if acc in trc else fdat[acc][0]
            for m in acct_months:
                t = trc[acc]['m'].get(m, 0) if acc in trc else 0
                fv = fdat.get(acc, (None, {}))[1].get(m, 0)
                if k in INCOME_LINES: fv = -fv
                if abs(t - fv) > 1: rec_acc.append([c, m, acc, name, k, round(t, 2), round(fv, 2)])
    flags = {}
    for m in months:
        f = []
        if m not in acct_months: f.append('ฝ่ายบัญชียังไม่ส่งรายงานเดือนนี้')
        if not any(pl[c].get('dep', {}).get(m) for c in COS): f.append('ยังไม่บันทึกค่าเสื่อมราคา')
        if f: flags[m] = f
    out = {'source': {'primary': 'TRCloud งบทดลอง (get_trial_balance_live · อ่านอย่างเดียว · ไม่รวมรายการปิดบัญชี)', 'tb_files': srcs,
                      'acct_file': {'file': os.path.basename(a.acct), 'sha256': sha(a.acct)[:16], 'use': 'โครงจัดกลุ่ม + กระทบยอดเท่านั้น'},
                      'built_at': datetime.datetime.now().isoformat(timespec='seconds'), 'mapping_version': mp['version']},
           'year': Y, 'months': months, 'acct_months': acct_months, 'flags': flags, 'mtd': mtd, 'prior': prior,
           'lines': [[k, l, t] for k, l, t in LINES], 'pl': pl,
           'accounts': {c: sorted(v.values(), key=lambda x: x['acc']) for c, v in accounts.items()},
           'bank': bank, 'rec': rec, 'rec_acc': rec_acc, 'notes': notes,
           'unmapped': [{'co': c, 'acc': x, 'name': n, 'line': k} for c, x, n, k in sorted(unmapped)]}
    json.dump(out, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('บันทึก', os.path.abspath(a.out), '·', os.path.getsize(a.out) // 1024, 'KB')
    print('เดือน (TRCloud):', months[0], '–', months[-1], '· ไฟล์บัญชีส่งถึง', acct_months[-1], '· MTD', {c: v['to'] for c, v in mtd.items()})
    print('สถานะเดือน:', flags)
    print('ปีก่อน (Express):', {c: (v['year'], len(v['months'])) for c, v in prior.items()} or '-')
    print('บัญชีที่ไม่มีในโครงฝ่ายบัญชี (จัดตามหัวบัญชี):', [(u['co'], u['acc'], u['line']) for u in out['unmapped']] or 'ไม่มี')
    print('รายบัญชีที่ต่างจากไฟล์บัญชี:', len(rec_acc), 'รายการ')
    big = [r for r in rec if abs(r[3] - r[4]) > 1]
    print('กระทบยอดกับไฟล์บัญชี: ต่างเกิน 1 บาท', len(big), 'จุด จาก', len(rec))
    for r in big[:0]: print('  ', r[0], r[1], r[2], 'TRCloud', round(r[3]), 'ไฟล์บัญชี', round(r[4]), 'ต่าง', round(r[3] - r[4]))


if __name__ == '__main__':
    main()
