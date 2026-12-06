"""PT Business Intelligence — แปลงข้อมูลที่ดึงจาก Power BI (workspace "PT Business BI") เป็น data/ptbi.json

ที่มา: ไฟล์ดิบใน raw/ptbi/<CODE>.json — ดึงผ่าน Microsoft Fabric IQ MCP (ExecuteQuery, อ่านอย่างเดียว)
       ด้วยชุด DAX มาตรฐานใน scripts/ptbi_queries.py (หนึ่งไฟล์ต่อ Semantic Model ต่อสถานี)
       + raw/powerbi_inventory_<วันที่>.json (รายการ Semantic Model / Report จาก DiscoverArtifacts)
ผล:   data/ptbi.json (อยู่ใน data/ ซึ่ง .gitignore — เข้ารหัสเข้า site/data.enc.js โดย build-static.js เดิม)

กติกา (ดู docs/PTBI-KPI-DICTIONARY.md):
- ไม่สร้างตัวเลขแทน: ค่าว่างจาก DAX (BLANK) เก็บเป็น null ไม่ใช่ 0
- ไม่รวมกับยอด TRCloud — ชุดนี้แยกเป็น dataset ของตัวเอง (source = Power BI POS)
- เก็บยอดก่อนส่วนลด / ส่วนลด / VAT แยกกัน ให้หน้าเว็บคำนวณยอดหลังส่วนลดและยอดไม่รวม VAT เอง
- ปริมาณเก็บพร้อมหน่วยของสถานี (L / kg) — หน้าเว็บไม่บวกต่างหน่วยกัน
- สมาชิก Active เป็นจำนวนบัตรไม่ซ้ำ "ภายในสถานี" — ห้ามรวมข้ามสถานีเป็นจำนวนสมาชิกกลุ่ม

ใช้: python3 scripts/import_ptbi.py
"""
import glob, json, os, re, sys
from datetime import datetime, timedelta, date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'raw', 'ptbi')
OUT = os.path.join(ROOT, 'data', 'ptbi.json')
ICT = timedelta(hours=7)          # RefreshedTime จาก INFO.PARTITIONS เป็น UTC
THRESH = json.load(open(os.path.join(ROOT, 'config', 'ptbi_thresholds.json'), encoding='utf-8'))
THRESH = {k: v for k, v in THRESH.items() if not k.startswith('_')}
STALE_DAYS = THRESH.get('stale', 2)  # ข้อมูลเก่ากว่าวันล่าสุดของกลุ่มเกินกี่วัน = Stale


def num(s):
    s = (s or '').strip()
    if s == '':
        return None
    return float(s.rstrip('.')) if s.endswith('.') else float(s)


def inum(s):
    v = num(s)
    return None if v is None else int(round(v))


def rows(s):
    return [r.split('|') for r in (s or '').split(';') if r.strip()]


def load_inventory():
    files = sorted(glob.glob(os.path.join(ROOT, 'raw', 'powerbi_inventory_*.json')))
    if not files:
        sys.exit('ไม่พบ raw/powerbi_inventory_*.json — สำรวจ workspace ด้วย Fabric IQ DiscoverArtifacts ก่อน (ดู docs/PTBI-DATA-INTEGRATION.md)')
    inv = json.load(open(files[-1], encoding='utf-8'))
    return inv, os.path.basename(files[-1])


def main():
    inv, inv_file = load_inventory()
    stations = [i for i in inv['items'] if i.get('station')]
    branches, problems = [], []
    for it in stations:
        m = re.match(r'^(ST[GP])(\d+)_PT_(.+)$', it['name'])
        if not m:
            problems.append('ชื่อ Model ไม่ตรงรูปแบบ: ' + it['name'])
            continue
        co, no, nm = m.group(1), m.group(2), m.group(3).strip()
        code = co + no
        b = {'code': code, 'sid': co + '-' + no, 'company': co, 'name': nm, 'model': it['name'],
             'report_url': it.get('report_url'), 'ok': False}
        f = os.path.join(RAW, code + '.json')
        if not os.path.exists(f):
            b['err'] = 'ยังไม่ได้ดึงข้อมูล'
            branches.append(b)
            continue
        r = json.load(open(f, encoding='utf-8'))
        if r.get('err'):
            b['err'] = r['err']
            branches.append(b)
            continue
        if r.get('model_id') != it['model_id']:
            problems.append(code + ': model_id ในไฟล์ดิบไม่ตรงกับ inventory')
        # เวลา refresh ของ Power BI (UTC → เวลาไทย) และวันที่ข้อมูลครบวัน
        ref = datetime.strptime(r['refreshed'], '%Y-%m-%d %H:%M') + ICT if r.get('refreshed') else None
        last = date.fromisoformat(r['last'])
        partial = bool(ref and ref.date() == last)       # refresh ระหว่างวัน → วันสุดท้ายยังไม่ครบวัน
        complete = last - timedelta(days=1) if partial else last
        yr = last.year
        # รายเดือน: ym|gross|disc|vat|qty|bills|days|member_tc|member_cards|target
        mon = []
        for x in rows(r['m']):
            mon.append([x[0], num(x[1]), num(x[2]), num(x[3]), num(x[4]), inum(x[5]), inum(x[6]), inum(x[7]), inum(x[8]), num(x[9])])
        # รายวัน: MMdd|gross|disc|qty|bills|member_tc — ปีจากเดือน (หน้าต่าง พ.ย.–ธ.ค.)
        day = []
        for x in rows(r['d']):
            mm, dd = int(x[0][:2]), int(x[0][2:])
            y = yr if mm <= last.month else yr - 1
            day.append(['%04d-%02d-%02d' % (y, mm, dd), num(x[1]), num(x[2]), num(x[3]), inum(x[4]), inum(x[5]) if len(x) > 5 else None])
        # ปริมาณเชื้อเพลิงล้วน (Product[PRODUCT_TYPE] = O) — ถ้าไฟล์ดิบมีชุดแยก (qf_m/qf_d) ใช้แทน q ที่รวมสินค้า N (หน่วยขวด/กระป๋อง)
        qf_m = {x[0]: num(x[1]) for x in rows(r.get('qf_m'))}
        qf_d = {x[0]: num(x[1]) for x in rows(r.get('qf_d'))}
        if qf_m:
            for row in mon:
                row[4] = qf_m.get(row[0], row[4] if row[1] is None else None)
        if qf_d:
            for row in day:
                row[3] = qf_d.get(row[0][5:7] + row[0][8:10])
        prod = [[x[0], x[1], x[2], x[3], x[4], num(x[5]), num(x[6])] for x in rows(r.get('p')) if x[3] in ('O', 'N') and num(x[5])]
        if r.get('ln') and not any(x[1] == 'LUBE' for x in prod):   # ยอดสินค้า N (หล่อลื่น/อื่น ๆ) รวมเป็นบรรทัดเดียว ไม่มีปริมาณ (หน่วยต่างกัน)
            prod += [[x[0], 'LUBE', 'น้ำมันหล่อลื่นและสินค้าอื่น (รวม)', 'N', 'ชิ้น', num(x[1]), None] for x in rows(r['ln']) if num(x[1])]
        hrs = [[int(x[0]), num(x[1]), inum(x[2])] for x in rows(r.get('h')) if num(x[1])]
        units = sorted({p[4] for p in prod if p[3] == 'O'})
        is_lpg = any('LPG' in p[2].upper() for p in prod if p[3] == 'O')
        b.update({'ok': True, 'qty_basis': 'เชื้อเพลิงเท่านั้น (PRODUCT_TYPE = O)' if (r.get('fuel_only_q') or qf_m) else 'ItemType O/N (สถานีนี้ขาย LPG อย่างเดียว)', 'type': 'LPG' if is_lpg else 'OIL', 'unit': units[0] if len(units) == 1 else ('/'.join(units) or None),
                  'units': units, 'pos_branch': (r.get('br') or '').split('|')[0] or None,
                  'last': r['last'], 'partial_day': r['last'] if partial else None, 'complete': complete.isoformat(),
                  'refreshed': ref.strftime('%Y-%m-%d %H:%M') if ref else None, 'extracted_at': r.get('extracted_at'),
                  'monthly': mon, 'daily': day, 'products': prod, 'hours': hrs})
        if r.get('vm') or r.get('lpk'):
            vm = rows(r.get('vm'))
            b['lpg'] = {'litre_per_kg': r.get('lpk'), 'cost_per_kg_vat': r.get('cpk'),
                        'vendor_min_kg': num(vm[0][1]) if vm else None, 'vendor_phase': vm[0][0] if vm else None,
                        'assumption': 'ค่าพารามิเตอร์ (What-if) ใน Semantic Model — เป็นค่าประมาณการ ไม่ใช่ยอดซื้อจริง'}
        if r.get('tb') and r['tb'].replace('-', '') != code:
            problems.append(code + ': Target_Update มีรหัสสาขาอื่นปน (' + r['tb'] + ')')
        branches.append(b)
    branches.sort(key=lambda b: (b['company'], int(re.sub(r'\D', '', b['code']))))
    ok = [b for b in branches if b['ok']]
    asof = max(b['complete'] for b in ok) if ok else None
    for b in ok:
        lag = (date.fromisoformat(asof) - date.fromisoformat(b['complete'])).days
        b['stale'] = lag >= STALE_DAYS
        b['lag_days'] = lag
    meta = {
        'source': 'Power BI · PT Business BI (POS)',
        'workspace': inv['workspace'], 'inventory_file': inv_file, 'discovered_at': inv.get('discovered_at'),
        'extracted_at': max((b.get('extracted_at') or '') for b in ok) if ok else None,
        'refreshed_min': min((b['refreshed'] for b in ok if b.get('refreshed')), default=None),
        'refreshed_max': max((b['refreshed'] for b in ok if b.get('refreshed')), default=None),
        'asof': asof, 'models_total': len(stations), 'models_ok': len(ok), 'models_fail': len(stations) - len(ok),
        'excluded': [i['name'] for i in inv['items'] if not i.get('station')],
        'stale_days': STALE_DAYS, 'thresholds': THRESH,
        'definitions': {
            'gross': "SUM(S_Transaction_Detail[Goods_Amt]) บิลที่ไม่ถูกยกเลิก (Bill_Status <> 0002) = ยอดก่อนส่วนลด รวม VAT (เท่ากับ Measure Sales_Net ใน Power BI)",
            'discount': 'SUM(Disc_Amt) บิลที่ไม่ถูกยกเลิก', 'vat': 'SUM(Tax_Amt) — คำนวณจากยอดหลังส่วนลด (ราคารวม VAT 7%)',
            'net': 'ยอดหลังส่วนลด = gross − discount (รวม VAT)', 'net_ex_vat': 'gross − discount − vat',
            'qty': 'SUM(Sell_Qty) ItemType O/N (ไม่รวมของแถม F/CF) หน่วยตาม Product[UNITS]',
            'bills': 'DISTINCTCOUNT(Sale_ID) ItemType O/N บิลที่ไม่ถูกยกเลิก (= Measure Bills_Count / TC_ALL)',
            'member_tc': "DISTINCTCOUNT(S_Transaction_Point[S_Point_ID]) Point_Status = I00 (= Measure TC_MEMBER)",
            'member_cards': 'DISTINCTCOUNT(CARD_NO) Point_Status = I00 ภายในสถานี — ห้ามรวมข้ามสถานี',
            'target': 'SUM(Target_Update[Target]) ตามปี/เดือน (= Measure TargetMonth) เทียบกับยอดก่อนส่วนลด ตามรายงานเดิม',
        },
    }
    out = {'meta': meta, 'branches': branches, 'problems': problems}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('เขียน data/ptbi.json — สถานี %d/%d · ข้อมูลครบวันถึง %s · %d KB' % (len(ok), len(stations), asof, os.path.getsize(OUT) // 1024))
    for p in problems:
        print('  ! ' + p)
    for b in branches:
        if not b['ok']:
            print('  - %s %s: %s' % (b['code'], b['name'], b.get('err')))
        elif b.get('stale'):
            print('  - %s ข้อมูลล่าช้า %d วัน (ครบวันถึง %s)' % (b['code'], b['lag_days'], b['complete']))


if __name__ == '__main__':
    main()
