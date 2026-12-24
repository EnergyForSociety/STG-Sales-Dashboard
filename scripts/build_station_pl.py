"""กำไรรายสถานี (data/station_pl.json) จากงบกำไรขาดทุนแยกแผนกของ TRCloud

ใช้: python3 scripts/build_station_pl.py            (รันหลัง build_model.py และ build_fin.py)
อ่าน: raw/finance/pl_dept/<CO>_<from>_<to>.json = get_profit_and_loss_live group_by=department (อ่านอย่างเดียว)
      data/fin.json (กระทบยอด) · data/model.json (ปริมาณลิตร/กก. จาก IV3) · config/stations.csv · config/fin_mapping.json

สูตร (จัดบรรทัดชุดเดียวกับหน้า การเงิน):
  รายได้ = ขาย + บริการ + ค่าเช่ารับ + รายได้อื่น · กำไรขั้นต้น = รายได้ − COGS
  กำไรส่วนเกิน = กำไรขั้นต้น − ค่าใช้จ่ายขายและบริหาร (ก่อนค่าเสื่อม ดอกเบี้ย ภาษี) = EBITDA ของแผนกนั้น
  กำไรขั้นต้นต่อหน่วย = (บัญชีขาย 4001xxx − ต้นทุนสินค้า 5101xxx) ÷ ลิตรหรือกก. ของเชื้อเพลิงในใบขาย
ผลรวมทุกแผนกต้องเท่ากับหน้า การเงิน ทุกบริษัททุกเดือน (ต่างได้ไม่เกิน 1 บาท) ไม่เช่นนั้นสคริปต์หยุด
data/ และ raw/ อยู่ใน .gitignore — ห้าม commit ตัวเลขธุรกิจ"""
import os, re, sys, json, csv, glob, datetime, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_fin import SGA, FALLBACK
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
J = lambda p: json.load(open(p, encoding='utf-8'))
INC = ('sales', 'service', 'rentinc', 'other')
MISC = [k for k in SGA if k not in ('salary', 'rental', 'sell')]


def main():
    amap = J(P('config', 'fin_mapping.json'))['accounts']
    fin = J(P('data', 'fin.json')); model = J(P('data', 'model.json'))
    st = {(s['company'], s['dept_code']): s for s in csv.DictReader(open(P('config', 'stations.csv'), encoding='utf-8'))}

    def line_of(acc):
        return amap.get(acc) or next((k for p, k in FALLBACK if acc.startswith(p)), 'others')

    # ปริมาณเชื้อเพลิงต่อแผนกต่อเดือน (เฉพาะบรรทัดที่หน่วยตรงกับกฎสินค้า — นิยามเดียวกับหน้าอื่น)
    ep = datetime.date.fromisoformat(model['meta']['epoch']); cos = [c['code'] for c in model['meta']['companies']]
    vol = collections.Counter()
    for l in model['lines']:
        p = model['products'][l[3]]
        if not p['include'] or not l[6] or p['group'] not in ('น้ำมัน', 'LPG'): continue
        ym = (ep + datetime.timedelta(l[0])).isoformat()[:7]
        vol[(cos[l[1]], model['units'][l[2]]['dept_code'], ym, p['group'])] += l[5]

    rows, bad, files = [], [], sorted(glob.glob(P('raw', 'finance', 'pl_dept', '*.json')))
    if not files: sys.exit('ไม่พบ raw/finance/pl_dept/*.json')
    for f in files:
        co, d0, d1 = os.path.basename(f)[:-5].split('_'); ym = d0[:7]
        if (datetime.date.fromisoformat(d1) + datetime.timedelta(1)).day != 1: continue   # ใช้เฉพาะเดือนเต็ม
        j = J(f); assert j['date_from'] == d0 and j['date_to'] == d1, f
        by, salesA, cogsA = collections.defaultdict(collections.Counter), collections.Counter(), collections.Counter()
        for r in j['result']:
            acc = r['acc_code']
            if r.get('category') == 'head' or not re.fullmatch(r'\d{7}', acc) or acc[0] not in '4569': continue
            v = float(r['this_year'])                       # รายได้ + · ค่าใช้จ่าย −
            if abs(v) < 0.005: continue
            k, dep = line_of(acc), (r['department'] or '').strip()
            by[dep][k] += v if k in INC else -v
            if acc.startswith('4001'): salesA[dep] += v
            if acc.startswith('5101'): cogsA[dep] += -v
        tot = collections.Counter()
        for dep, L in by.items():
            s = st.get((co, dep)); g = lambda *ks: round(sum(L[k] for k in ks), 2)
            oil, lpg = vol[(co, dep, ym, 'น้ำมัน')], vol[(co, dep, ym, 'LPG')]
            if s and dep == '362': kind, name = 'ws', s['station_name']
            elif s and s['station_type'] in ('สถานี', 'หน่วยธุรกิจในสถานี'):
                kind = {'LPG': 'lpg', 'น้ำมัน': 'oil', 'NGV': 'ngv'}.get(s['business_group'], 'nonoil')
                multi = sum(1 for x in st.values() if x['station_id'] == s['station_id']) > 1
                name = s['station_name'] + (' · ' + s['unit_name'] if multi else '')
            elif s and s['station_type'] in ('ขายกิจการแล้ว', 'ปิดแล้ว'): kind, name = 'none', s['station_name']
            elif dep == '0000': kind, name = 'hq', 'สำนักงานใหญ่'
            else: kind, name = 'hq', ('แผนก ' + dep if dep else 'ไม่ระบุแผนก') + ' (รอจัดเข้าสถานี)'
            inc, cogs = g(*INC), g('cogs'); sga = g(*SGA)
            unit_v = oil if kind == 'oil' else lpg if kind in ('lpg', 'ws') else 0
            row = {'co': co, 'dept': dep, 'unit': name, 'month': ym, 'kind': kind, 'rev': inc, 'cogs': cogs, 'gp': round(inc - cogs, 2),
                   'sell': g('sell'), 'rent': g('rental'), 'salary': g('salary'), 'opex': g(*MISC), 'contrib': round(inc - cogs - sga, 2),
                   'dep': g('dep', 'amort', 'prov'), 'qty': round(unit_v, 2),
                   'm': round((salesA[dep] - cogsA[dep]) / unit_v, 4) if unit_v > 0 else None}
            for k in ('rev', 'gp', 'contrib', 'dep'): tot[k] += row[k]
            if any(abs(row[k]) > 0.004 for k in ('rev', 'cogs', 'sell', 'rent', 'salary', 'opex')): rows.append(row)
        for a, b in (('rev', 'income'), ('gp', 'gm'), ('contrib', 'ebitda')):
            x = fin['pl'][co].get(b, {}).get(ym)
            if x is None or abs(tot[a] - x) > 1: bad.append((co, ym, b, round(tot[a], 2), x))
    if bad:
        print('✗ ผลรวมรายแผนกไม่ตรงกับหน้าการเงิน — ดึงงบทดลองและงบแยกแผนกของเดือนนั้นใหม่พร้อมกัน:'); [print('  ', b) for b in bad]; sys.exit(1)
    rows.sort(key=lambda r: (r['month'], r['co'], r['dept']))
    months = sorted({r['month'] for r in rows})
    json.dump({'source': 'TRCloud get_profit_and_loss_live (group_by=department)', 'built_at': datetime.datetime.now().isoformat(timespec='seconds'),
               'months': months, 'flags': {m: v for m, v in fin['flags'].items() if m in months}, 'rows': rows},
              open(P('data', 'station_pl.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('บันทึก data/station_pl.json ·', len(rows), 'แถว ·', months[0], '–', months[-1], '· กระทบยอดกับหน้าการเงินตรงทุกบริษัททุกเดือน (รายได้ กำไรขั้นต้น EBITDA)')


if __name__ == '__main__':
    main()
