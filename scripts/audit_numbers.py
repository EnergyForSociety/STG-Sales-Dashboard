"""ตรวจตัวเลขบนหน้าจอด้วยการคำนวณใหม่จากไฟล์ดิบ — ไม่ใช้โค้ดหรือผลลัพธ์ของขั้นตอนสร้างข้อมูล

ใช้: node scripts/audit_dump.js <site_dir> <test_key_file> /tmp/screen.json
     python3 scripts/audit_numbers.py /tmp/screen.json
อ่าน: raw/ (IV3, CN3, AR, AP, งบแยกแผนก, งบทดลอง, Factorium, Power BI) + config/ (กฎที่ยืนยันแล้ว)
เทียบกับข้อความที่ผู้ใช้เห็นบนหน้าจอ ต้องตรงถึงทศนิยมที่แสดง · มีข้อผิด = exit 1
ผลที่พิมพ์แสดงตัวเลขธุรกิจ — ห้ามวางลงใน repository"""
import sys, os, re, json, csv, glob, datetime, calendar, collections as C
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = lambda *a: os.path.join(ROOT, *a)
D = json.load(open(sys.argv[1], encoding='utf-8')); ok = 0; bad = []
def chk(name, exp, shown):
    global ok
    if exp == shown: ok += 1
    else: bad.append(f'{name}: คำนวณได้ {exp} · จอแสดง {shown}')
def num(v, dp=0): return ('−' if v < 0 and round(abs(v), dp) else '') + f'{abs(v)+1e-9:,.{dp}f}'
def mb(v): return num(v / 1e6, 2) + ' ล้าน' if abs(v) >= 1e6 else num(v)
def pc(a, b): d = (a - b) / b * 100; return ('+' if a > b else '−' if a < b else '±') + f'{abs(d)+1e-9:,.1f}%'
def lines(k): return [x.strip('\t') for x in D[k].split('\n') if x.strip()]
def after(k, label, n=1):
    L = lines(k); i = next((i for i, x in enumerate(L) if x.startswith(label)), None); return L[i + n] if i is not None and i + n < len(L) else None
def body(f):
    d = json.load(open(f, encoding='utf-8'))['result']; return next((v for v in d.values() if isinstance(v, list)), []) if isinstance(d, dict) else d
latest = lambda pat: sorted(glob.glob(P(pat)))[-1]
TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

# ---------- 1) ยอดขายจาก IV3/CN3 ดิบ ----------
rules = sorted(csv.DictReader(open(P('config', 'product_rules.csv'), encoding='utf-8-sig')), key=lambda r: int(r['priority']))
def rule(r):
    for u in rules:
        f, v = u['match_field'], u['match_value']
        if f not in ('any', '') and v not in ('*', '') and str(r.get(f, '')).strip() != v: continue
        if u['name_contains'] and not re.search(u['name_contains'], r['product_name']): continue
        return u
STN = {(s['company'], s['dept_code']): s for s in csv.DictReader(open(P('config', 'stations.csv'), encoding='utf-8-sig'))}
def grpof(co, dep, u):   # ส่วนลดสมาชิก (@station) นับเข้าธุรกิจของสถานีนั้น
    if u['business_group'] != '@station': return u['business_group']
    return (STN.get((co, dep)) or {}).get('business_group') or {'STG': 'LPG', 'STP': 'น้ำมัน'}.get(co, 'อื่น ๆ / รอจัดประเภท')
COS = ('STG', 'STP', 'TWP'); R = []; seen = set()
for co in COS:
    for k, s in (('iv', 1), ('cn', -1)):
        for f in sorted(glob.glob(P('raw', f'{co.lower()}_{k}3_*_p*.json'))):
            for r in body(f):
                if (co, k, r['item_id']) in seen: continue
                seen.add((co, k, r['item_id'])); u = rule(r)
                if u and u['include_in_sales'] == 'no': continue
                R.append((co, r['department'], r['issue_date'], s * float(r['before_vat'] or 0), s * float(r['quantity'] or 0), r['product_name'], grpof(co, r['department'], u) if u else '', u['sub_unit'] if u else '', k, r))
mx = max(x[2] for x in R); mxd = datetime.date.fromisoformat(mx)
last = lambda y, m: datetime.date(y, m, calendar.monthrange(y, m)[1])
y, m = mxd.year, mxd.month
if mxd != last(y, m): y, m = (y, m - 1) if m > 1 else (y - 1, 12)
py, pm = (y, m - 1) if m > 1 else (y - 1, 12); d1 = datetime.date
cur = (d1(y, m, 1), last(y, m)); prv = (d1(py, pm, 1), last(py, pm)); prev_day = lambda d: d - datetime.timedelta(1)
mtd = (d1(mxd.year, mxd.month, 1), mxd); q = prev_day(mtd[0]); mtp = (d1(q.year, q.month, 1), min(last(q.year, q.month), d1(q.year, q.month, min(mxd.day, last(q.year, q.month).day))))
inr = lambda x, z: z[0].isoformat() <= x[2] <= z[1].isoformat()
tot = lambda z, f=lambda x: True: sum(x[3] for x in R if inr(x, z) and f(x))
days = C.defaultdict(set)
for x in R: days[x[0], x[1]].add(x[2])
def cut(a, b):   # วันที่หน่วยซึ่งขายทุกวันไม่มีเอกสาร → ตัดวันลำดับเดียวกันออกจากทั้งสองช่วง
    out = C.defaultdict(set)
    for k, v in days.items():
        lo, hi = map(datetime.date.fromisoformat, (min(v), max(v))); n = (hi - lo).days + 1
        if n < 20 or len(v) < .93 * n: continue
        for z in (a, b):
            for i in range((z[1] - z[0]).days + 1):
                t = z[0] + datetime.timedelta(i)
                if lo <= t <= mxd and t.isoformat() not in v: out[k].add(i)
    return out
def adj(a, b):
    c = cut(a, b); keep = lambda z: lambda x: (datetime.date.fromisoformat(x[2]) - z[0]).days not in c[x[0], x[1]]
    return tot(a, keep(a)), tot(b, keep(b)), any(c.values())
whole = lambda x: x[1] == '362' and x[0] == 'STG' or x[9]['contact_type'] == 'ลูกหนี้การค้า-ค้าส่ง'
sep = (d1(2026, 9, 1), d1(2026, 9, 30)); aug = (d1(2026, 8, 1), d1(2026, 8, 31))
for key, a, b in (('Main|def', cur, prv), ('Main|mtd', mtd, mtp), ('Main|sep', sep, aug)):
    A, B = tot(a), tot(b); t = D[key]
    chk(key + ' ยอดขาย', num(A / 1e6, 2) + ' ล้านบาท', (after(key, 'ยอดขาย IV3') or '').replace('ล้านบาท', ' ล้านบาท').replace('  ', ' '))
    chk(key + ' % เทียบ', pc(A, B), re.search(r'[▲▼] (\S+) ?จาก', t).group(1))
    ra, rb = tot(a, lambda x: not whole(x)), tot(b, lambda x: not whole(x))
    chk(key + ' ค้าปลีก', True, f'ค้าปลีก · {ra/A*100:.1f}%' in t and mb(ra) in t and pc(ra, rb) in t)
    chk(key + ' ค้าส่ง', True, mb(A - ra) in t and pc(A - ra, B - rb) in t)
    for co in COS:
        f = lambda x: x[0] == co; v, w = tot(a, f), tot(b, f); L = lines(key); i = L.index('เปรียบเทียบบริษัท'); j = L.index(co, i); seg = ' '.join(L[j:j + 7])
        chk(f'{key} {co}', True, num(v / 1e6, 2) in seg and pc(v, w) in seg and f'{v/A*100:.1f}% ของยอดรวม' in seg)
    for g in ('น้ำมัน', 'LPG', 'NGV', 'Non-Oil'):
        f = lambda x: x[6] == g; v, w = tot(a, f), tot(b, f); L = lines(key); i = L.index('ยอดตามกลุ่มธุรกิจ'); j = L.index(g, i); seg = ' '.join(L[j:j + 3]); chk(f'{key} กลุ่ม {g}', True, mb(v) in seg and pc(v, w) in seg)
    x1, x0, has = adj(a, b); sh = re.search(r'เทียบเฉพาะวันที่มีข้อมูลทั้งสองช่วง: (\S+)', t); chk(key + ' เทียบเฉพาะวันที่ครบ', pc(x1, x0) if has else None, sh.group(1) if sh else None)
A = tot((d1(mxd.year, 1, 1), mxd)); chk('Main|ytd ยอดขาย', True, num(A / 1e6, 2) in (after('Main|ytd', 'ยอดขาย IV3') or ''))

# ---------- 2) รายสถานี · รายสินค้า · ค้าส่ง ----------
st = {(s['company'], s['dept_code']): s for s in csv.DictReader(open(P('config', 'stations.csv'), encoding='utf-8-sig'))}
U = C.defaultdict(lambda: [0, 0]); Q = C.defaultdict(lambda: [0, 0, 0, 0])
for x in R:
    for i, z in enumerate((cur, prv)):
        if inr(x, z):
            U[x[0], x[1]][i] += x[3]
            if x[7] in ('น้ำมันเชื้อเพลิง', 'LPG ค้าปลีก', 'LPG ค้าส่ง'): p = Q[x[0], x[9]['product_id']]; p[i] += x[4]; p[i + 2] += x[3]
T = D['Stations|def'].split('ภาพรวมตามตัวกรอง')[0]; n = 0
for k, (a, b) in U.items():
    if abs(a) < 1 or k not in st: continue
    n += 1; chk(f'สถานี {k}', True, f'{mb(a)}\t{mb(b)}\t' in T and (b == 0 or f'({pc(a, b)})' in T))
T = D['Products|def']
for (co, name), (a, b, c, d) in Q.items():
    if a > 0 and b > 0: chk(f'สินค้า {co} {name}', True, f'{num(a)}\t{num(b)}\t{num(c/a, 2)}\t{num(d/b, 2)}' in T)
wa, wb = tot(cur, whole), tot(prv, whole); ka, kb = (sum(x[4] for x in R if inr(x, z) and whole(x)) for z in (cur, prv)); T = D['Wholesale|def']
chk('ค้าส่ง ยอด', True, num(wa / 1e6, 2) in after('Wholesale|def', 'ยอดค้าส่ง') and pc(wa, wb) in T); chk('ค้าส่ง กก.', True, num(ka) in T and num(ka - kb) in T and f'{num(wa/ka, 2)} บาท/กก. (เดิม {num(wb/kb, 2)})' in T)
cust = lambda z: len({n for n, v in (lambda c: [(x[9]['customer_organization'] or x[9]['customer_name'], c.__setitem__(x[9]['customer_organization'] or x[9]['customer_name'], c[x[9]['customer_organization'] or x[9]['customer_name']] + x[3])) for x in R if inr(x, z) and whole(x)])(C.Counter())})
chk('ค้าส่ง จำนวนลูกค้า', f'{cust(cur)} ราย · {cust(prv)} ราย', after('Wholesale|def', 'ลูกค้าที่ซื้อในช่วงนี้').replace('ราย', ' ราย').replace('  ', ' ') + ' · ' + re.search(r'ช่วงเทียบ (\d+ ราย)', T).group(1))
base = json.load(open(P('design', 'data', 'base25.json'), encoding='utf-8'))
for lab, pre, f in (('LPG หน้าร้าน ปริมาณ', 'LPG|', lambda x: x[7] == 'LPG ค้าปลีก' and x[0] == 'STG'), ('น้ำมัน STP ปริมาณ', 'OIL|', lambda x: x[7] == 'น้ำมันเชื้อเพลิง' and x[0] == 'STP')):
    a, b = (sum(x[4] for x in R if inr(x, z) and f(x)) for z in (cur, prv)); o = sum(v['qty'][m - 1] for k, v in base.items() if k.startswith(pre) and k != 'LPG|LPGTOTAL' and 'TOTAL' not in k)
    row = next(l for l in lines('Main|def') if l.startswith(lab)); chk('MoM/YoY ' + lab, [num(a), num(b), pc(a, b), num(o), pc(a, o)], row.split('\t')[1:6])

# ---------- 3) การเงิน: งบทดลอง + งบแยกแผนก ----------
mp = json.load(open(P('config', 'fin_mapping.json'), encoding='utf-8')); acc, side = mp['accounts'], {l[0]: l[2] for l in mp['lines']}
below = ('prov', 'dep', 'amort', 'int', 'tax')
def tb(co, yy, mm):
    o = C.Counter()
    for r in json.load(open(P('raw', 'finance', 'tb', f'{co}_{yy}-{mm:02d}-01_{last(yy, mm)}.json'), encoding='utf-8'))['result']:
        if r['category'] != 'head' and r['acc_code'][:1] in '45': o[acc.get(r['acc_code'], '?' + r['acc_code'])] += (float(r['cr']) - float(r['dr']))
    return o
def pl(o):
    unk = [k for k, v in o.items() if k[0] == '?' and abs(v) > .5]; assert not unk, unk
    inc = sum(v for k, v in o.items() if side.get(k) == 'in'); cg = -o['cogs']; eb = sum(v for k, v in o.items() if k not in below); return {'Income': inc, 'COGS': cg, 'Gross Margin': inc - cg, 'SG&A': inc - cg - eb, 'EBITDA': eb, 'EBIT': eb + o['prov'] + o['dep'] + o['amort'], 'Net Income': sum(o.values())}
par = lambda v: f'({abs(v)/1e6:,.2f})' if round(v / 1e6, 2) < 0 else f'{abs(v)/1e6:,.2f}'
fm = TH.index(re.search(r'รายได้รวม \(Income\) · (\S+) ', D['Finance|def']).group(1)) + 1
def grp(yy, mm): return pl(sum((tb(c, yy, mm) for c in COS), start=Z())) 
class Z(C.Counter):
    def __add__(s, o): r = Z(s); [r.__setitem__(k, r[k] + v) for k, v in o.items()]; return r
a, b = grp(y, fm), grp(y, fm - 1); T = lines('Finance|def'); i = next(i for i, x in enumerate(T) if x.startswith('①')); j = next(i for i, x in enumerate(T) if x.startswith('③')); Y = Z()
for q_ in range(1, fm + 1):
    for c in COS: Y = Y + tb(c, y, q_)
Y = pl(Y)
for k in a:
    r = next(x for x in T[i:] if x.startswith(k + '\t')).split('\t'); chk('การเงิน ' + k, [par(a[k]), par(b[k]), par(a[k] - b[k])], r[1:4])
    r = next(x for x in T[j:] if x.startswith(k + '\t')).split('\t'); chk('การเงิน YTD ' + k, par(Y[k]), r[1])
def dept(co, yy, mm):
    o = C.defaultdict(float)
    for r in json.load(open(P('raw', 'finance', 'pl_dept', f'{co}_{yy}-{mm:02d}-01_{last(yy, mm)}.json'), encoding='utf-8'))['result']:
        if r['category'] != 'head' and acc.get(r['acc_code']) not in below + (None,): o[co, r['department']] += float(r['this_year'])
    return o
for key, mm, cs in (('Profit|def', m, COS), ('Profit|oct', 10, COS), ('Profit|octSTP', 10, ('STP',))):
    o = {}; [o.update(dept(c, y, mm)) for c in cs]; T = D[key]; e = sum(o.values()); e2 = sum(pl(tb(c, y, mm))['EBITDA'] for c in cs)
    chk(key + ' งบแยกแผนก = งบทดลอง', True, abs(e - e2) < 1); sh = (after(key, 'ผลรวม = EBITDA') or '').replace('บาท', '').replace('ล้าน', ' ล้าน').strip(); chk(key + ' ผลรวม', mb(e), re.sub(r'\s+', ' ', sh))
    for k, v in o.items():
        if k in st and abs(v) > 1 and '0000' != k[1] and not re.search('สำนักงาน', st[k]['station_name']): chk(f'{key} กำไรส่วนเกิน {k}', True, any(num(v + z) in T for z in (0, .5, -.5)))

# ---------- 4) เป้าขาย ----------
O = json.load(open(P('design', 'data', 'ops_model.json'), encoding='utf-8')); 
T = lines('Ops|def'); i = next(i for i, x in enumerate(T) if x.startswith('สาขา\tAM')); chk('จำนวนหน่วยที่มีเป้า', True, f"{sum(1 for z in O['branches'] if z['kind'] not in ('NGV', '711'))} หน่วยขาย" in D['Ops|def'])
LQ = {k: sum(x[4] for x in R if inr(x, cur) and (x[0], x[1]) == k and x[7] in ('LPG ค้าปลีก', 'น้ำมันเชื้อเพลิง')) for k in st}
for k, s in st.items():
    row = next((x for x in T[i:i + 200] if False), None)
    if LQ[k] > 100 and k[0] == 'STG' and k[1] in ('0002', '0003', '0004', '0006', '0011', '0014', '0024'): chk(f'เป้า ยอดจริง {k}', True, f'\t{num(LQ[k])}' in D['Ops|def'])

# ---------- 5) ลูกหนี้ เจ้าหนี้ ----------
ex = {(r.get('company'), r.get('document')) for r in csv.DictReader(open(P('config', 'wc_exclusions.csv'), encoding='utf-8-sig'))}
ap = {c: sum(float(r['amount']) for r in body(latest(f'raw/{c.lower()}_ap_*.json')) if (c, r['document']) not in ex) for c in COS}; T = D['Cash|def']
chk('เจ้าหนี้รวม', num(sum(ap.values()) / 1e6, 2), re.sub(r'[^\d.,]', '', after('Cash|def', 'เจ้าหนี้ค้างจ่าย') or ''))
for c in COS: chk('เจ้าหนี้ ' + c, num(ap[c] / 1e6, 2), after('Cash|def', 'เจ้าหนี้ ' + c, 2))
ar = {c: sum(float(r['amount']) for r in body(latest(f'raw/{c.lower()}_ar_*.json')) if (c, r['document']) not in ex) for c in COS}
sh = sum(float(re.sub(r'[^\d.,]', '', after('Cash|def', l) or '0').replace(',', '')) for l in ('ลูกหนี้การค้า (ไม่รวม', 'ยอดขายหน้าสถานีรอตัดรับเงิน')); chk('ลูกหนี้รวม (การค้า + หน้าสถานี)', True, abs(sum(ar.values()) / 1e6 - sh) < .011)

# ---------- 6) งานซ่อม ----------
import openpyxl
ws = openpyxl.load_workbook(latest('raw/factorium_STG_*.xlsx')).active; H = [c.value for c in ws[1]]; W = [dict(zip(H, r)) for r in ws.iter_rows(min_row=2, values_only=True) if r[0]]
W = [w for w in W if str(w['แผนกของเครื่องจักร'] or '')[:3] in COS or not str(w['แผนกของเครื่องจักร'] or '').startswith('HEA')]
op = [w for w in W if w['สถานะ'] not in ('ปิดงาน', 'ซ่อมแล้ว รอประเมิน') and 'ปฏิเสธ' not in w['สถานะ'] and 'ยกเลิก' not in w['สถานะ']]
rd = lambda w: w['วันที่แจ้งซ่อม'] if isinstance(w['วันที่แจ้งซ่อม'], datetime.datetime) else datetime.datetime.strptime(str(w['วันที่แจ้งซ่อม'])[:10], '%d/%m/%Y')
end = max(rd(w) for w in W).date(); chk('งานค้าง', str(len(op)), re.sub(r'\D', '', after('Maint|def', 'ใบงานค้างอยู่'))); chk('ใบงานทั้งหมด', True, f'ใบงาน {len(W)} ใบ' in D['Maint|def'])
chk('งานความปลอดภัยค้าง', str(sum(1 for w in op if str(w['ความปลอดภัย']).startswith('เกี่ยวข้อง'))), re.sub(r'\D', '', after('Maint|def', 'งานด้านความปลอดภัยที่ยังค้าง')))
def sla(w):
    s = str(w['ระดับความด่วน']); q = re.search(r'SLA\s*(\d+)\s*(วัน|ชั่วโมง)', s); return None if not q else int(q[1]) / (24 if q[2] == 'ชั่วโมง' else 1)
chk('ค้างเกิน SLA', str(sum(1 for w in op if sla(w) is not None and (end - rd(w).date()).days > sla(w))), re.sub(r'\D', '', after('Maint|def', 'ค้างเกิน SLA')))

# ---------- 7) Power BI ----------
s_ = 0; bills = 0
for f in glob.glob(P('raw', 'ptbi', 'ST*.json')):
    b_ = json.load(open(f, encoding='utf-8'))
    if (datetime.datetime.fromisoformat(b_['refreshed']) + datetime.timedelta(hours=7)).date().isoformat() == b_['last']:   # เวลา refresh เป็น UTC · refresh ระหว่างวัน → วันสุดท้ายยังไม่ครบวัน จอไม่นับ
        for r in b_['d'].split(';'):
            z = r.split('|')
            if z[0] == b_['last'][5:7] + b_['last'][8:]: s_ -= float(z[1] or 0); bills -= int(float(z[4] or 0))
    for r in b_['m'].split(';'):
        z = r.split('|')
        if len(z) > 5: s_ += float(z[1] or 0); bills += int(float(z[5] or 0))
chk('Power BI ยอดขาย', num(s_ / 1e6, 2), re.sub(r'[^\d.,]', '', after('PTBusinessIntelligence|def', 'ยอดขายก่อนส่วนลด'))); chk('Power BI จำนวนบิล', True, num(bills) in D['PTBusinessIntelligence|def'])

# ---------- 8) Café Amazon ----------
AZ = {k: s for k, s in st.items() if s['unit_name'] == 'Café Amazon'}; T = D['CafeAmazon|def']; az = [x for x in R if (x[0], x[1]) in AZ]
ch = lambda x: x[9]['customer_organization']; bv = lambda x: x[9]['product_id'] == 'FG-Beverage'
S1 = lambda z, f=lambda x: True: sum(x[3] for x in az if inr(x, z) and f(x))
chk('Amazon ยอดขาย', True, num(S1(cur) / 1e6, 2) in after('CafeAmazon|def', 'ยอดขายรวม') and pc(S1(cur), S1(prv)) in T)
sf_ = lambda x: bv(x) and not re.search('Grab|LINE MAN|SHOPEE', ch(x)); chk('Amazon หน้าร้านรวม', True, re.search(rf'หน้าร้าน {S1(cur, sf_)/S1(cur, bv)*100:.1f}%\s+{re.escape(num(S1(cur, sf_)))}\b', T) is not None)
dv = lambda x: bv(x) and re.search('Grab|LINE MAN|SHOPEE', ch(x)); chk('Amazon เดลิเวอรี', True, f'{S1(cur, dv)/S1(cur, bv)*100:.1f}' in after('CafeAmazon|def', 'เดลิเวอรี (Grab') and num(S1(cur, dv)) in T)
for lab, pat in (('QR หน้าร้าน', '-App$'), ('Grab', 'Grab'), ('LINE MAN', 'LINE MAN'), ('Shopee', 'SHOPEE'), ('เงินสด', 'เงินสด'), ('EDC', 'EDC')):
    f = lambda x: bv(x) and re.search(pat, ch(x)); chk('Amazon ช่องทาง ' + lab, True, f'{num(S1(cur, f))}\n' in re.sub(r'\n+', '\n', T) and pc(S1(cur, f), S1(prv, f)) in T)
for k, s in AZ.items():
    f = lambda x: x[1] == k[1]; nd = len({x[2] for x in az if inr(x, cur) and f(x)}); chk('Amazon สาขา ' + s['station_name'], True, num(S1(cur, f)) in T and num(S1(cur, f) / nd) in T and pc(S1(cur, f), S1(prv, f)) in T)
    for w in range(7):
        dd = {x[2] for x in az if inr(x, cur) and f(x) and datetime.date.fromisoformat(x[2]).weekday() == w}; v = sum(x[3] for x in az if x[2] in dd and f(x)) / len(dd); chk(f"Amazon {s['station_name']} วันที่ {w}", True, num(v / 1000, 1) in T)

# ---------- 9) Café Amazon จากเครื่อง POS (อ่านไฟล์ Export ซ้ำด้วยวิธีคนละแบบกับ import_or_pos.py) ----------
import openpyxl
nn = lambda v: float(str(v or 0).replace(',', '')); fl = {}
for f in glob.glob(os.path.join('raw', 'or_pos', '*.xlsx')):
    W = [list(r) for r in openpyxl.load_workbook(f, data_only=True).worksheets[0].iter_rows(values_only=True)]; h = str(W[0][0])
    mk_ = re.search(r'(\d\d)-(\d{4})\)?\s*$', h); fl.setdefault((str(int(mk_.group(2)) - (543 if int(mk_.group(2)) > 2400 else 0)), mk_.group(1)), []).append((h, W))
if fl:
    sec = lambda v: D['CafeAmazon|' + v][D['CafeAmazon|' + v].index('จากเครื่อง POS ·'):D['CafeAmazon|' + v].index('ลูกค้าซื้อและจ่ายทางไหน')]
    X = re.sub(r'\n+', '\n', sec('def')); BR = ('กาแฟ', 'ชา', 'ช็อคโกแลต', 'นม', 'Juice & Smoothies', 'NPD'); SH = lambda m: 'หน้าร้าน' if m in ('DINE IN', 'TAKE AWAY') else m
    bn_ = lambda h, W: 'พิบูลสงคราม' if '3925:' in str(W[3][0]) or ('ลิ้มพระราม5' not in h and not h.startswith('Sales Mix')) else 'พระราม 5'
    Q = {}; mq = C.Counter(); bl = C.Counter(); bv_ = C.Counter(); bk = C.Counter(); bb = C.Counter(); bs_ = C.Counter(); bm_ = C.Counter(); mv = {}; days = set(); hb_ = set()
    for h, W in fl[max(fl)]:
        if W[1][0] == 'Date': hb_.add(bn_(h, W))
    for h, W in fl[max(fl)]:
        b_ = bn_(h, W)
        if h.startswith('Sales Mix'):
            q = Q[b_] = C.Counter()
            for r in W:                                   # ใช้แถวยอดรวมกลุ่มของรายงาน ไม่ใช่รวมรายเมนู
                if str(r[0]).startswith('ยอดรวม ') and str(r[0])[7:] in BR:
                    for j in range(4, len(r) - 3, 3): q[W[1][j]] += nn(r[j])
                if r[0] in BR and r[2]: mq[re.sub(r'\s*\(C\)\s*$', '', r[2]).strip()] += nn(r[-3])
        elif W[1][0] == 'Date':
            m_ = ''
            for r in W:
                if str(r[0]).startswith('SaleMode'): m_ = SH(r[0][10:].strip())
                elif hasattr(r[0], 'year'): days.add(r[0]); bl[m_] += r[1]; bb[b_] += r[1]; bs_[b_] += r[W[1].index('ยอดชำระสุทธิ')]; bm_[b_, m_] += r[1]; bv_[m_] += r[W[1].index('ยอดชำระสุทธิ')]
        elif W[1][0] == 'รหัสสินค้า' and not h.startswith('รายงานต้นทุน'):
            m_ = g_ = ''; mv[b_] = C.Counter()
            for r in W:
                z_ = str(r[0])
                if z_.startswith('Sale Mode'): m_ = SH(z_[11:].strip())
                elif z_.startswith('กลุ่มสินค้า'): g_ = z_
                elif r[10] == 'V':
                    mv[b_][m_] += r[8]
                    if b_ in hb_ and re.search('Bakery|เบเกอรี|โอ้กะจู๋', g_): bk[m_] += r[3]
    for b_ in ('พระราม 5', 'พิบูลสงคราม'):               # บัญชี Amazon-App ต้องเท่ากับ QR + e-Wallet + คูปอง/แลกแต้มของการขายหน้าร้านใน POS
        for h, W in fl[max(fl)]:
            if W[1][0] == 'Date' and bn_(h, W) == b_:
                m_ = ''; q = 0
                for r in W:
                    if str(r[0]).startswith('SaleMode'): m_ = SH(r[0][10:].strip())
                    elif hasattr(r[0], 'year') and m_ == 'หน้าร้าน': q += sum(v or 0 for k_, v in zip(W[1], r) if k_ and (re.match(r'QRPayment|blueplus\+ (wallet|Credit)', str(k_)) or k_ == 'คูปอง blueplus+'))
                tr = sum(x[3] * 1.07 for x in az if AZ[x[0], x[1]]['station_name'] == b_ and str(x[2])[:7] == '-'.join(max(fl)) and ch(x).endswith('-App')); chk('บัญชี Amazon-App = QR/e-Wallet หน้าร้าน ' + b_, True, abs(tr - q) / q < 0.002)
    N_ = calendar.monthrange(*map(int, max(fl)))[1]; C_ = sum(sum(q.values()) for q in Q.values())
    chk('POS แก้วรวม', True, num(C_) + ' แก้ว' in X and f'\n{num(C_ / N_)} แก้ว' in X)
    for b_, q in Q.items():
        if len(Q) > 1: chk('POS แก้วต่อวัน ' + b_, True, f'{b_}: {num(sum(q.values()) / N_)}' in X)
        for h, v in q.items(): chk(f'POS แก้วช่วง {h} {b_}', True, f'\n{num(v / N_)}\n' in X)
    if hb_:
        B_ = sum(bl.values()); V_ = sum(bv_.values()); chk('POS จำนวนวันในรายงานบิล', N_, len(days)); chk('POS บิล', True, num(B_) + ' บิล' in X and f'\n{num(B_ / N_)} บิล' in X); chk('POS ต่อบิล', True, f'\n{num(V_ / B_, 1)} บาท' in X)
        for m_ in bl: nm_ = {'GRAB FOOD': 'Grab', 'SHOPEE FOOD': 'Shopee'}.get(m_, m_); chk('POS ช่องทาง ' + nm_, True, re.search(rf'\n{nm_}\n{re.escape(num(bv_[m_]))} บาท(?:\n[^\t\n]*)?\s+{re.escape(num(bl[m_]))}\s+{re.escape(num(bv_[m_] / bl[m_], 1))}\s+{num(bk[m_] / bl[m_] * 100)}\b', X) is not None)
    if len(bb) > 1:
        for b_ in bb: chk('POS บิลต่อวันและยอดต่อบิล ' + b_, True, f'{b_}: {num(bb[b_] / N_)}' in X and f'{b_}: {num(bs_[b_] / bb[b_], 1)}' in X)
        for (b_, m_), v in bm_.items(): chk(f'POS ต่อบิล {m_} {b_}', True, f'{b_}: {num(mv[b_][m_] / v, 1)}' in X)
    if len(mv) > 1:
        lm = {b_: v['LINE MAN'] for b_, v in mv.items()}; chk('POS LINE MAN เทียบสาขา', True, all(f'{b_} ขาย {num(v)} บาท' in X and f'{v / sum(mv[b_].values()) * 100:.1f}%' in X for b_, v in lm.items()))
    # กำไรต่อแก้วและกำไรแยกช่องทาง: อ่านรายงานต้นทุน รายงานตามช่องทาง และใบแจ้งหนี้คอมมิชชันใหม่ทั้งหมด
    CS = {bn_(h, W): W for h, W in fl[max(fl)] if h.startswith('รายงานต้นทุนตามสินค้า')}
    if CS:
        mp = {}; ch_ = {}
        for b_, W in CS.items():
            H_ = [str(z) for z in W[1]]; a_ = lambda r, k: r[H_.index(k)] or 0; g_ = ''; cst = {}
            for r in W[2:]:
                if str(r[0]).startswith('ชื่อกลุ่มสินค้า:'): g_ = str(r[0]).split(':', 1)[1].strip()
                elif r[0] and r[1] and isinstance(a_(r, 'จำนวน'), (int, float)) and not str(r[0]).startswith('ชื่อ') and re.match(r'\d', str(r[0])):
                    cst[r[0]] = a_(r, 'ต้นทุน')
                    if g_ in BR and a_(r, 'ต้นทุน'): z = mp.setdefault(re.sub(r'\s+', ' ', r[1]).strip(), [0, 0]); z[0] += a_(r, 'จำนวน'); z[1] += a_(r, 'กำไร')
            it = [W2 for h2, W2 in fl[max(fl)] if W2[1][0] == 'รหัสสินค้า' and not h2.startswith('รายงานต้นทุน') and bn_(h2, W2) == b_][0]; m_ = ''; qx = {}; qt = C.Counter()
            for r in it:
                if str(r[0]).startswith('Sale Mode'): m_ = SH(str(r[0])[11:].strip())
                elif r[10] == 'V': qx[m_, r[0]] = qx.get((m_, r[0]), 0) + r[3]; qt[r[0]] += r[3]
            for (m_, id_), q in qx.items(): ch_.setdefault(m_, [0, 0, 0, 0])[1] += cst.get(id_, 0) * q / qt[id_] if qt[id_] else 0
            bw = [W2 for h2, W2 in fl[max(fl)] if W2[1][0] == 'Date' and bn_(h2, W2) == b_][0]; m_ = ''
            for r in bw:
                if str(r[0]).startswith('SaleMode'): m_ = SH(r[0][10:].strip())
                elif hasattr(r[0], 'year'): ch_[m_][0] += r[9]; ch_[m_][3] += r[1]
            for f_ in glob.glob('raw/stg_delivery_fee_*.json'):
                for r in json.load(open(f_, encoding='utf-8'))['result']:
                    if r['issue_date'][:7] == '-'.join(max(fl)) and r['department'] == {'พระราม 5': '0009', 'พิบูลสงคราม': '0023'}[b_]: ch_[{'6134': 'GRAB FOOD', '6274': 'LINE MAN', '6151': 'SHOPEE FOOD'}[r['contact_id']]][2] += float(r['before_vat'])
        for n_, (q, p_) in sorted(((n_, z) for n_, z in mp.items() if z[0] >= 2 * N_ * len(CS)), key=lambda t: -t[1][1] / t[1][0])[:10]: chk('POS กำไรต่อแก้ว ' + n_, True, re.search(rf'{re.escape(n_)}\s+{re.escape(num(p_ / q, 1))}\s+[\d.]+%\s+{re.escape(num(q))}\s+{re.escape(num(p_))}\b', X) is not None)
        for m_, (x_, c_, f__, b__) in ch_.items(): l_ = x_ - c_ - f__; chk('POS กำไรช่องทาง ' + m_, True, f'{num(l_)} บาท' in X and f'เหลือ {l_ / x_ * 100:.1f}% ของยอดขาย · {num(l_ / b__, 1)} บาทต่อบิล' in X)
    for n_, v in mq.most_common(10): chk('POS เมนู ' + n_, True, n_ in X and num(v) in X and f'{v / C_ * 100:.1f}%' in X)

# ---------- 10) แนวโน้มรายเดือนจาก POS: คำนวณจากไฟล์ต้นทุนและไฟล์รายบิลของทุกเดือน ----------
if fl:
    pm_ = {}                                              # (สาขา, เดือน) → เมนู → แก้ว
    for k_, l_ in fl.items():
        for h, W in l_:
            if not h.startswith('รายงานต้นทุนตามสินค้า'): continue
            iq = [str(z) for z in W[1]].index('จำนวน'); g_ = ''; o = pm_[bn_(h, W), k_] = C.Counter()
            for r in W[2:]:
                if str(r[0]).startswith('ชื่อกลุ่มสินค้า:'): g_ = str(r[0]).split(':', 1)[1].strip()
                elif g_ in BR and r[0] and r[1] and isinstance(r[iq], (int, float)): o[re.sub(r'\s+', ' ', r[1]).strip()] += r[iq]
    dm_ = lambda k: calendar.monthrange(*map(int, k))[1]; br_ = [b for b in {b for b, _ in pm_} if sum(1 for x in pm_ if x[0] == b) > 1]
    if br_:
        i_ = X.index('แนวโน้มรายเดือน'); XT = X[i_:X.index('อ่านจากเครื่อง POS ได้ว่า')]
        for (b_, k_), o in sorted(pm_.items()):
            if b_ in br_: chk(f'POS แนวโน้มแก้วต่อวัน {b_} {"-".join(k_)}', True, f'\n{num(sum(o.values()) / dm_(k_))}\n' in XT)
        ks = sorted({k for b, k in pm_ if b in br_}); k1, k0 = ks[-1], ks[-2]; bb_ = [b for b in br_ if (b, k1) in pm_ and (b, k0) in pm_]
        pdx = lambda k: {n_: sum(pm_[b, k][n_] for b in bb_) / dm_(k) for b in bb_ for n_ in pm_[b, k]}; a1, a0 = pdx(k1), pdx(k0); dl_ = sorted(((a1.get(n_, 0) - a0.get(n_, 0), n_) for n_ in set(a1) | set(a0)))
        for d_, n_ in dl_[-5:] + dl_[:5]: chk('POS เมนูขึ้นลง ' + n_, True, f"\n{n_}\n{'+' if d_ > 0 else '−'}{num(abs(d_), 1)}\n{num(a0.get(n_, 0), 1)} → {num(a1.get(n_, 0), 1)} แก้วต่อวัน" in XT)

# ---------- 11) กลยุทธ์ B20 และ E20: คำนวณจาก IV3/CN3 ดิบ + นโยบายใน config/policy_biofuel.json ----------
if 'กลยุทธ์ B20 และ E20' in D['Strategy|def']:
    YS = D['Strategy|def']; YS = YS[YS.index('กลยุทธ์ B20 และ E20'):YS.index('ราคาหน้าปั๊ม:')]; BP = json.load(open(P('config', 'policy_biofuel.json'), encoding='utf-8'))
    kd = lambda i: 'b20' if 'HSD_B20' in i else 'b7' if i.endswith('HSD_B7') else 'e20' if 'Gasohol_E20' in i else 'g95' if i.endswith('Gasohol_95') else 'g91' if i.endswith('Gasohol_91') else None
    V = C.defaultdict(lambda: [0, 0, 0]); sg_ = set(); last_ = ''
    for co in COS:
        for k, sgn in (('iv', 1), ('cn', -1)):
            for f in sorted(glob.glob(P('raw', f'{co.lower()}_{k}3_2026_p*.json'))):
                for r in body(f):
                    if (co, k, r['item_id']) in sg_: continue
                    sg_.add((co, k, r['item_id'])); last_ = max(last_, r['issue_date']); z = kd(r['product_id'])
                    if z: v = V[co, r.get('department') or '', r['issue_date'][:7], z]; v[0] += sgn * float(r['quantity'] or 0); v[1] += sgn * float(r['before_vat']); v[2] += sgn * float(r.get('cost') or 0)
    dm = lambda m: calendar.monthrange(int(m[:4]), int(m[5:]))[1]; Ms = [m for m in sorted({k[2] for k in V}) if f'{m}-{dm(m):02d}' <= last_]; c_ = Ms[-1]; l3 = Ms[-3:]
    Q = lambda st, m, *ks: sum(V[st + (m, k)][0] for k in ks); ST_ = sorted({k[:2] for k in V if k[2] == c_}); b_ = [t for t in ST_ if Q(t, c_, 'b20') > 0]; e_ = [t for t in ST_ if Q(t, c_, 'e20') > 0]
    q20 = sum(Q(t, c_, 'b20') for t in ST_); qe = sum(Q(t, c_, 'e20') for t in ST_); d_ = sum(Q(t, c_, 'b7', 'b20') for t in ST_); g_ = sum(Q(t, c_, 'e20', 'g95', 'g91') for t in ST_)
    gl = lambda l, k: sum(V[t + (m, k)][1] - V[t + (m, k)][2] for t in l for m in l3) / sum(V[t + (m, k)][0] for t in l for m in l3)
    chk('B20 ลิตรเดือนล่าสุด', True, f'{num(q20)} ลิตร' in YS and f'เป็น {q20 / d_ * 100:.1f}% ของดีเซลทุกสาขาเรา' in YS); chk('E20 ลิตรเดือนล่าสุด', True, f'{num(qe)} ลิตร' in YS and f'เป็น {qe / g_ * 100:.1f}% ของแก๊สโซฮอล์ทุกสาขาเรา' in YS)
    chk('B20/E20 ส่วนต่างราคา', True, f"{BP['prices']['b7'] - BP['prices']['b20']:.2f} บาท/ลิตร" in YS and f"อยู่ {BP['prices']['g95'] - BP['prices']['e20']:.2f} บาท" in YS)
    chk('B20/E20 กำไรต่อลิตร', True, f"{num(gl(b_, 'b20'), 2)} บาท" in YS and f"B7 สาขาเดียวกัน {num(gl(b_, 'b7'), 2)} · E20 {num(gl(e_, 'e20'), 2)} เทียบแก๊สโซฮอล์ 95 {num(gl(e_, 'g95'), 2)}" in YS)
    chk('แก๊สโซฮอล์ 91 ลิตร', True, f"{num(sum(Q(t, c_, 'g91') for t in ST_))} ลิตร" in YS)
    s0 = next(m for m in Ms if any(Q(t, m, 'b20') for t in b_)); bf = Ms[Ms.index(s0) - 2:Ms.index(s0)]; pe = [t for t in ST_ if t[0] == b_[0][0] and t not in b_]
    av = lambda l, mm, *ks: sum(Q(t, m, *ks) for t in l for m in mm) / sum(dm(m) for m in mm)
    for n_, l_ in (('ขาย B20', b_), ('ไม่ขาย B20', pe)): x0, x1 = av(l_, bf, 'b7', 'b20'), av(l_, l3, 'b7', 'b20'); chk('ดีเซลรวมก่อน–หลัง สาขาที่' + n_, True, f'\n{num(x0)}\n' in YS.replace('\n\n', '\n') and f'\n{num(x1)}\n' in YS.replace('\n\n', '\n') and pc(x1, x0) in YS)
    for t in ST_:
        nm_ = STN[t]['station_name']; dd_, gg_ = Q(t, c_, 'b7', 'b20'), Q(t, c_, 'e20', 'g95', 'g91'); rw = next((x for x in YS.split('\n') if x.startswith(nm_ + ' ' + t[0])), '')
        chk('B20/E20 รายสาขา ' + nm_, True, f'{num(dd_ / dm(c_))}\t' in rw and (f"{Q(t, c_, 'b20') / dd_ * 100:.1f}%" if t in b_ else 'ยังไม่ขาย') in rw and (not gg_ or f'{num(gg_ / dm(c_))}\t' in rw) and (t not in e_ or f"{Q(t, c_, 'e20') / gg_ * 100:.1f}%" in rw))

print(f'ตรงกัน {ok} ข้อ · ไม่ตรง {len(bad)} ข้อ'); [print('  ✗', b) for b in bad]; sys.exit(1 if bad else 0)
