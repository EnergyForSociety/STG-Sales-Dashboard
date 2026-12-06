"""ทดสอบ Pilot (STG02) ของ PT Business Intelligence เทียบค่าอ้างอิงในเอกสารข้อกำหนด §15

อ่าน:  data/ptbi.json (จาก scripts/import_ptbi.py) + raw/ptbi_reference.json (ค่าอ้างอิง — อยู่ใน raw/ ไม่ขึ้น Git)
เขียน: raw/ptbi_validation.md (มีตัวเลขจริง — ไม่ขึ้น Git) · พิมพ์สรุปผ่าน/ไม่ผ่านบนหน้าจอ
ไม่ hardcode ค่าอ้างอิงในโค้ด และไม่เขียนค่าใด ๆ กลับเข้า data/ptbi.json
ใช้: python3 scripts/validate_ptbi.py
"""
import json, os, sys, calendar
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, 'data', 'ptbi.json'), encoding='utf-8'))
ref_f = os.path.join(ROOT, 'raw', 'ptbi_reference.json')
if not os.path.exists(ref_f):
    sys.exit('ไม่พบ raw/ptbi_reference.json — ใส่ค่าอ้างอิงจากเอกสารข้อกำหนดก่อน (ดู docs/PTBI-VALIDATION-REPORT.md)')
R = json.load(open(ref_f, encoding='utf-8'))
B = [b for b in D['branches'] if b['code'] == R['branch']][0]
M = {r[0]: r for r in B['monthly']}
rows, fails = [], 0


def chk(kpi, got, ref, tol_pct=0.05, tol_abs=0.0, note=''):
    global fails
    if got is None:
        rows.append((kpi, 'N/A', ref, '–', 'ไม่ได้ทดสอบ', note)); return
    diff = got - ref
    ok = abs(diff) <= max(tol_abs, abs(ref) * tol_pct / 100)
    fails += 0 if ok else 1
    rows.append((kpi, round(got, 2), ref, round(diff, 2), 'ผ่าน' if ok else 'ไม่ผ่าน', note))


n, o = M[R['nov']['ym']], M['2026-10']
chk('พ.ย. ยอดขาย (Sales_Net = ก่อนส่วนลด)', n[1], R['nov']['sales'])
chk('ต.ค. ยอดขาย', o[1], R['nov']['oct_sales'])
chk('พ.ย. ปริมาณ', n[4], R['nov']['qty'])
chk('พ.ย. จำนวนบิล', n[5], R['nov']['bills'], 0)
chk('พ.ย. เป้าหมาย', n[9], R['nov']['target'], tol_abs=1)
chk('พ.ย. % ทำได้ตามเป้า', n[1] / n[9] * 100, R['nov']['achievement_pct'], tol_abs=0.01)
chk('พ.ย. MoM %', (n[1] / o[1] - 1) * 100, R['nov']['mom_pct'], tol_abs=0.01)
chk('พ.ย. วันที่มียอดขาย', n[6], R['nov']['days'], 0)
dd = R['dec']['to_day']
day = [r for r in B['daily'] if r[0].startswith(R['dec']['ym']) and int(r[0][8:]) <= dd]
g = sum(r[1] for r in day); d = sum(r[2] for r in day); q = sum(r[3] for r in day); bl = sum(r[4] for r in day); mt = sum(r[5] or 0 for r in day)
dec = M[R['dec']['ym']]; tg = dec[9]; dim = calendar.monthrange(2026, 12)[1]
chk('ธ.ค. 1–5 ยอดก่อนส่วนลด', g, R['dec']['gross'])
chk('ธ.ค. 1–5 ส่วนลด', d, R['dec']['discount'])
chk('ธ.ค. 1–5 ยอดหลังส่วนลด', g - d, R['dec']['net'])
chk('ธ.ค. 1–5 ปริมาณ', q, R['dec']['qty'])
chk('ธ.ค. 1–5 จำนวนบิล', bl, R['dec']['bills'], 0)
chk('ธ.ค. เป้าหมายทั้งเดือน', tg, R['dec']['target'], tol_abs=1)
chk('ธ.ค. เป้าสะสมถึงวันที่ 5', tg * dd / dim, R['dec']['target_to_date'], tol_abs=1)
chk('ธ.ค. Target Pace %', g / (tg * dd / dim) * 100, R['dec']['pace_pct'], tol_abs=1, note='อ้างอิงระบุ "ประมาณ"')
chk('ธ.ค. Forecast สิ้นเดือน', g / dd * dim, R['dec']['forecast'], tol_abs=1)
chk('ธ.ค. รายการสมาชิก (TC_MEMBER)', mt, R['dec']['member_tc'], 0)
full_month_cards = dec[8] if not B.get('partial_day') else None
chk('ธ.ค. บัตรสมาชิก Active', full_month_cards, R['dec']['active_cards'], 0)
for k, lb in (('new_cards', 'บัตรใหม่'), ('retained_cards', 'บัตรที่รักษาไว้'), ('returning_cards', 'บัตรที่กลับมา')):
    chk('ธ.ค. ' + lb, None, R['dec'][k], note='ต้องใช้ประวัติรายบัตร — ไม่ดึงเลขบัตรเข้า Dashboard ตามข้อกำหนดความเป็นส่วนตัว (Phase 2: ให้ Power BI คำนวณเป็นยอดรวม)')
lpg = B.get('lpg') or {}
chk('Vendor Minimum (กก.)', lpg.get('vendor_min_kg'), R['dec']['vendor_min_kg'], 0)
chk('LPG Forecast (กก.)', (q / dd * dim) / lpg['litre_per_kg'] if lpg.get('litre_per_kg') else None, R['dec']['lpg_forecast_kg'], 0.5, note='ลิตร ÷ ค่าแปลง กก.→ลิตร ของ Semantic Model (What-if)')
price = g / q if q else None
chk('กำไรขั้นต้นประมาณการ บาท/ลิตร ก่อน VAT', (price - lpg['cost_per_kg_vat'] / lpg['litre_per_kg']) / 1.07 if price and lpg.get('litre_per_kg') else None, R['dec']['margin_per_l_ex_vat'], tol_abs=0.01,
    note='ราคาเฉลี่ยจริง (ยอดก่อนส่วนลด ÷ ลิตร) − ต้นทุน What-if ÷ ค่าแปลง แล้วถอด VAT')
out = ['# ผลทดสอบ Pilot %s (มีตัวเลขจริง — ห้ามขึ้น Git)' % R['branch'], '', 'ข้อมูล: data/ptbi.json · ดึงเมื่อ %s · ข้อมูลครบวันถึง %s' % (D['meta']['extracted_at'], B['complete']), '',
       '| KPI | ค่าที่ได้ | ค่าอ้างอิง | ส่วนต่าง | ผล | หมายเหตุ |', '|---|---:|---:|---:|---|---|']
out += ['| %s | %s | %s | %s | %s | %s |' % r for r in rows]
open(os.path.join(ROOT, 'raw', 'ptbi_validation.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
tested = [r for r in rows if r[4] != 'ไม่ได้ทดสอบ']
print('Pilot %s: ผ่าน %d/%d รายการที่ทดสอบได้ · ไม่ได้ทดสอบ %d รายการ (ดู raw/ptbi_validation.md)' % (R['branch'], len(tested) - fails, len(tested), len(rows) - len(tested)))
for r in rows:
    print('  %-8s %s' % (r[4], r[0]))
sys.exit(1 if fails else 0)
