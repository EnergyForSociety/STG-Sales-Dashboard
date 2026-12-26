#!/usr/bin/env python3
"""นำเข้าไฟล์ Export จากเครื่อง POS Café Amazon (web portal ของ OR) → data/orpos.json

อ่านทุกไฟล์ .xlsx ใน raw/or_pos/ (โฟลเดอร์นี้ห้ามขึ้น Git) แล้วดูชนิดรายงานจากหัวตารางเอง ชื่อไฟล์ตั้งอย่างไรก็ได้
  1) Sale Mix Report By Hour แบบ "Sales"           → เมนู แก้ว ช่วงเวลา
  2) รายงานตามประเภทการขาย มุมมอง "แสดงรายบิล"      → จำนวนบิลและยอดต่อช่องทางต่อวัน
  3) รายงานตามประเภทการขาย มุมมอง "แสดงรายสินค้า"   → สินค้าแต่ละกลุ่มขายผ่านช่องทางไหน
  4) รายงานต้นทุนตามสินค้า                           → ต้นทุนตามสูตรของแต่ละเมนู (ไม่มีก็ได้)
ค่าคอมมิชชันของแอปอ่านจาก raw/stg_delivery_fee_<ปี>.json (TRCloud get_x3_expense_report บัญชี 5201000 ของ Grab LINE MAN Shopee)
ไฟล์แบบ Non Sales ถูกข้าม (เป็นการตัดสต๊อก ไม่ใช่ยอดขาย)

ทุกไฟล์ต้องรวมรายการได้เท่ากับยอดรวมท้ายรายงาน และไฟล์ของสาขา/เดือนเดียวกันต้องรวมเท่ากัน ไม่เช่นนั้นหยุดทันที
จากนั้นเทียบรายวันกับยอดที่บัญชีบันทึกใน TRCloud (data/model.json) และเก็บผลต่างไว้แสดงบนหน้าเว็บ
ไม่นำชื่อผู้ Export หรือข้อมูลสมาชิกเข้า data/ · ยอดทั้งหมดเป็นยอดรวม VAT ตามเครื่อง POS
"""
import collections, datetime, glob, json, os, re, sys
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
SITES = [(re.compile(r'พระราม ?5'), ('STG', '0009')), 
         # รหัสร้าน 3925 = พิบูลสงคราม (ผู้ใช้ยืนยัน 24 ธ.ค. 2569) ชื่อในระบบ OR ไม่มีคำว่าพิบูล ลงท้ายแค่ "สตาร์ แก๊ส"
         (re.compile(r'^3925:|พิบูล|สตาร์ แก๊ส\s+\d{1,2}-\d{4}\s*$'), ('STG', '0023'))]
# FOOD TRUCK = บิลหน้าร้านที่พนักงานกดประเภทผิด (ไม่กี่บิลต่อปี จ่ายหน้าร้าน)
MODES = {'DINE IN': 'shop', 'TAKE AWAY': 'shop', 'FOOD TRUCK': 'shop', 'GRAB FOOD': 'grab', 'LINE MAN': 'lineman', 'SHOPEE FOOD': 'shopee'}
BREW = ('กาแฟ', 'ชา', 'ช็อคโกแลต', 'นม', 'Juice & Smoothies', 'NPD')
num = lambda v: 0.0 if v in (None, '') else float(str(v).replace(',', ''))
die = lambda m: (print('✗ ' + m), sys.exit(1))


def kind(g):
    """brew = เครื่องดื่มชง (1 รายการ = 1 แก้ว) · bake = เบเกอรี่/ของว่าง · add = ช็อต/ท็อปปิ้ง/ตัวเลือก · free = ของแจกและหมายเหตุ · oth = ที่เหลือ"""
    if g in BREW: return 'brew'
    if g == 'Additional': return 'add'
    if g in ('Other', 'Other Menu') or 'เพื่อแจก' in g: return 'free'
    if re.search(r'Bakery|เบเกอรี|โอ้กะจู๋', g): return 'bake'
    return 'oth'


def site(txt, f):
    for rx, k in SITES:
        if rx.search(txt): return k
    die(f'{f}: ไม่รู้จักสาขา "{txt[:80]}" — เพิ่มใน SITES')


def ym_of(m, y): return f'{int(y) - (543 if int(y) > 2400 else 0)}-{int(m):02d}'


def by_hour(R, f):
    m = re.search(r'\((\d\d)-(\d\d)-(\d{4}) - (\d\d)-(\d\d)-(\d{4})\)', R[0][0])
    if not m or m.group(2, 3) != m.group(5, 6): die(f'{f}: ช่วงวันที่ต้องอยู่ในเดือนเดียว ({R[0][0]})')
    cols = [(i, v) for i, v in enumerate(R[1]) if i >= 4 and v]; tot = cols[-1][0]; hs = cols[:-1]
    if [str(R[2][tot + j]) for j in range(3)] != ['จำนวน', 'ส่วนลด', 'ราคาสุทธิ']: die(f'{f}: หัวคอลัมน์เปลี่ยน')
    sites = [r[0] for r in R[3:] if isinstance(r[0], str) and re.match(r'\d+:', r[0])]
    if len(sites) != 1: die(f'{f}: ต้องมีสาขาเดียวต่อไฟล์')
    it = collections.OrderedDict(); disc = 0
    for r in R[3:]:
        if not (r[1] and r[2]): continue
        q, d, v = (num(r[tot + j]) for j in range(3)); disc += d; k = kind(r[0])
        if k in ('free',) and not v: continue
        name = re.sub(r'\s*\(C\)\s*$', '', re.sub(r'\s+', ' ', r[2]).strip()); key = (r[0], r[1], name)
        o = it.setdefault(key, {'g': r[0], 'c': r[1], 'n': name, 'k': k, 'q': 0, 'v': 0, 'qh': [0] * len(hs), 'vh': [0] * len(hs)})
        o['q'] += q; o['v'] += v
        for j, (i, _) in enumerate(hs): o['qh'][j] += num(r[i]); o['vh'][j] += num(r[i + 2])
        if abs(sum(num(r[i + 2]) for i, _ in hs) - v) > .01: die(f'{f}: {name} รายชั่วโมงรวมไม่เท่ายอดสรุป')
    foot = [r for r in R if r[0] == 'ยอดทั้งหมด'][0]; hv = [sum(o['vh'][j] for o in it.values()) for j in range(len(hs))]
    if abs(sum(o['v'] for o in it.values()) - num(foot[tot + 2])) > .01 or any(abs(hv[j] - num(foot[i + 2])) > .01 for j, (i, _) in enumerate(hs)): die(f'{f}: รวมรายการไม่เท่ายอดท้ายรายงาน')
    # บางเดือนรายงานของ OR พิมพ์ยอดของตัวเลือกเสริมซ้ำสองบรรทัด ("ชื่อ (C)" กับ "ชื่อ" ตัวเลขเหมือนกันทุกชั่วโมง) → ตัดออกหนึ่งบรรทัด
    seen, dup = {}, 0
    for r in R[3:]:
        if not (r[1] and r[2]) or kind(r[0]) != 'add' or not num(r[tot + 2]): continue
        nm = re.sub(r'\s*\(C\)\s*$', '', re.sub(r'\s+', ' ', r[2]).strip()); k = (r[0], r[1], nm, r[3]); raw = tuple(num(x) for x in r[4:tot + 3])
        if seen.get(k) == raw:
            o = it[(r[0], r[1], nm)]; o['q'] -= num(r[tot]); o['v'] -= num(r[tot + 2]); dup += num(r[tot + 2])
            for j, (i, _) in enumerate(hs): o['qh'][j] -= num(r[i]); o['vh'][j] -= num(r[i + 2])
        seen[k] = raw
    I = lambda v: int(v) if v == int(v) else round(v, 2); by = lambda k: [I(sum(o['vh'][j] for o in it.values() if k is None or o['k'] == k)) for j in range(len(hs))]
    own = sum(num(r[tot]) for r in R[3:] if r[1] and r[2] and 'นำแก้วมาเอง' in r[2])
    return site(sites[0], f), ym_of(*m.group(2, 3)), {'hours': [int(h.split(':')[0]) for _, h in hs], 'hv': by(None), 'hb': by('bake'), 'own': I(own), '_dup': dup,
        'items': [{'n': o['n'], 'g': o['g'], 'c': o['c'], 'k': 'brew', 'q': I(o['q']), 'v': I(o['v']), 'qh': [I(x) for x in o['qh']]} for o in it.values() if o['k'] == 'brew']}, num(foot[tot + 2]) - dup


def channel(R, f):
    t = R[0][0]; m = re.search(r'(\d{1,2})-(\d{4})\s*$', t)
    if not m: die(f'{f}: อ่านเดือนจากหัวรายงานไม่ได้')
    key = site(t, f); ym = ym_of(*m.groups()); H = [str(x or '') for x in R[1]]
    if H[0] == 'Date':                                   # แสดงรายบิล
        ix = {n: H.index(n) for n in ('จำนวนบิล', 'ส่วนลด', 'ราคาสุทธิ', 'ราคาก่อนรวมภาษี')}; mode = None; rows = []
        for r in R[2:]:
            if isinstance(r[0], str) and r[0].startswith('SaleMode:'):
                mode = MODES.get(r[0][9:].strip()) or die(f'{f}: ช่องทางใหม่ {r[0]}')
            elif isinstance(r[0], datetime.datetime): rows.append([r[0].strftime('%Y-%m-%d'), mode] + [num(r[ix[n]]) for n in ix])
        foot = [r for r in R if isinstance(r[0], str) and r[0].strip() == 'รวมทั้งหมด'][0]
        for j, n in enumerate(ix):
            if abs(sum(r[2 + j] for r in rows) - num(foot[ix[n]])) > .05: die(f'{f}: {n} รวมไม่เท่ายอดท้ายรายงาน')
        return key, ym, {'daily': rows}, num(foot[ix['ราคาสุทธิ']])
    if H[0] != 'รหัสสินค้า': die(f'{f}: ไม่รู้จักมุมมอง {H[:3]}')
    iq, iv = H.index('จำนวน'), H.index('ราคาสุทธิ'); mode = g = None; o = {}; cq = {}
    for r in R[2:]:
        a = r[0] if isinstance(r[0], str) else ''
        if a.startswith('Sale Mode:'): mode = MODES.get(a[10:].strip()) or die(f'{f}: ช่องทางใหม่ {a}')
        elif a.startswith('กลุ่มสินค้า:'): g = a[12:].strip()
        elif a and r[1] and isinstance(r[iq], (int, float)):
            x = o.setdefault(mode, {}).setdefault(kind(g), [0, 0]); x[0] += r[iq]; x[1] += r[iv]
            cq.setdefault(mode, collections.Counter())[a] += r[iq]
    foot = [r for r in R[2:] if r[0] is None and r[1] is None and r[iv] not in (None, '')][-1]
    s = sum(x[1] for d in o.values() for x in d.values())
    if abs(s - num(foot[iv])) > .01: die(f'{f}: รวมรายการไม่เท่ายอดท้ายรายงาน')
    return key, ym, {'mix': o, '_cq': cq}, s


def cost(R, f):
    """ต้นทุนตามสูตรในระบบ OR ต่อรหัสสินค้า · รายได้ในไฟล์นี้เป็นก่อน VAT"""
    t = str(R[0][0]); m = re.search(r'(\d{1,2})-(\d{4})\s*$', t); H = [str(x or '') for x in R[1]]
    if not m: die(f'{f}: อ่านเดือนจากหัวรายงานไม่ได้')
    i = {n: H.index(n) for n in ('จำนวน', 'ราคาสุทธิ', 'รายได้', 'ต้นทุน')}; g = c = None; out = []
    for r in R[2:]:
        a = str(r[0] or '')
        if a.startswith('ชื่อกลุ่มสินค้า:'): g = a[16:].strip()
        elif a.startswith('ชื่อหมวดสินค้า:'): c = a[15:].strip()
        elif a and r[1] and isinstance(r[i['จำนวน']], (int, float)): out.append({'id': a, 'n': re.sub(r'\s+', ' ', r[1]).strip(), 'g': g, 'c': c, 'k': kind(g), 'q': r[i['จำนวน']], 'v': r[i['ราคาสุทธิ']], 'x': r[i['รายได้']], 'cost': r[i['ต้นทุน']]})
    foot = [r for r in R if 'รวมทั้งหมด' in [str(x).strip() for x in r]][0]
    for k, n in (('v', 'ราคาสุทธิ'), ('x', 'รายได้'), ('cost', 'ต้นทุน')):
        if abs(sum(o[k] for o in out) - num(foot[i[n]])) > .05: die(f'{f}: {n} รวมไม่เท่ายอดท้ายรายงาน')
    return site(t, f), ym_of(*m.groups()), {'_cost': out}, num(foot[i['ราคาสุทธิ']])


def fees():
    """ค่าคอมมิชชันก่อน VAT ต่อ (แผนก, เดือน, แอป) จากใบแจ้งหนี้ของแต่ละแอปที่บัญชีบันทึก"""
    who = (('แกร็บ', 'grab'), ('ไลน์แมน', 'lineman'), ('ช้อปปี้', 'shopee')); o = collections.defaultdict(float)
    for f in glob.glob(P('raw', 'stg_delivery_fee_*.json')):
        for r in json.load(open(f, encoding='utf-8'))['result']:
            if r['status'] in ('Cancel',) or 'Amazon' not in r['description']: continue
            k = [v for n, v in who if n in r['organization']]
            if k: o[r['department'], r['issue_date'][:7], k[0]] += float(r['before_vat'])
    return o


def main():
    out, tots = {}, collections.defaultdict(dict)
    for f in sorted(glob.glob(P('raw', 'or_pos', '*.xlsx'))):
        b = os.path.basename(f); R = list(openpyxl.load_workbook(f, data_only=True).worksheets[0].iter_rows(values_only=True)); t = str(R[0][0])
        if t.startswith('Non Sales'): print(f'– ข้าม {b}: เป็นแบบ Non Sales (ต้องเลือก Sales)'); continue
        if t.startswith('Sales Mix Hourly'): r = by_hour(R, b)
        elif t.startswith('รายงานตามประเภทการขาย'): r = channel(R, b)
        elif t.startswith('รายงานต้นทุนตามสินค้า'): r = cost(R, b)
        else: die(f'{b}: ไม่รู้จักรายงาน "{t[:60]}"')
        key, ym, part, tot = r; e = out.setdefault((key, ym), {'co': key[0], 'dept': key[1], 'ym': ym})
        if set(part) & set(e): die(f'{b}: มีไฟล์รายงานชนิดเดียวกันของสาขาและเดือนนี้แล้ว')
        e.update(part); tots[key, ym][b] = tot
        if part.get('_dup'): print(f"  ! {b}: ตัดบรรทัดตัวเลือกเสริมที่ OR พิมพ์ซ้ำ {part['_dup']:,.0f} บาท")
    for k, d in tots.items():
        dup = out[k].pop('_dup', 0); v = sorted(d.values())
        # เมื่อมีบรรทัดซ้ำ ยอดจริงของบรรทัดนั้นหายไปจากรายงานรายชั่วโมง (ไม่กี่สิบบาท) จึงยอมต่างได้ไม่เกิน 100 บาท และใช้ยอดของรายงานอื่นเป็นหลัก
        if v[-1] - v[0] > (100 if dup else .01) or (dup and len(set(v[1:])) > 1): die(f'{k}: ไฟล์คนละรายงานรวมไม่เท่ากัน {d}')
        out[k]['net'] = v[-1]
    M = json.load(open(P('data', 'model.json'), encoding='utf-8')); ep = datetime.date.fromisoformat(M['meta']['epoch'])
    uix = {(u['company'], u['dept_code']): i for i, u in enumerate(M['units'])}
    fee = fees()
    for (key, ym), e in out.items():
        cs, cq = e.pop('_cost', None), e.pop('_cq', None)
        if cs:
            e['menu_cost'] = [{k: (round(v, 2) if k in ('x', 'cost') else v) for k, v in o.items() if k in ('n', 'g', 'q', 'x', 'cost')} for o in cs if o['k'] == 'brew']; tot = sum(o['cost'] for o in cs)
            if cq and 'daily' in e:                      # กำไรแยกช่องทาง: ต้นทุนเฉลี่ยต่อหน่วยของแต่ละรหัส × จำนวนที่ขายในช่องทางนั้น
                # ระดับความหวานบางรหัสมีต้นทุนติดลบเล็กน้อยและนับจำนวนต่างกันในสองรายงาน จึงเฉลี่ยต้นทุนรวมของรหัสตามจำนวนที่ขายจริงในแต่ละช่องทาง
                tq = collections.Counter(); [tq.update(q) for q in cq.values()]
                u = {o['id']: o['cost'] / tq[o['id']] for o in cs if tq[o['id']]}; miss = [o['n'] for o in cs if o['k'] != 'add' and tq[o['id']] != o['q'] and abs(o['cost']) > 50]   # ช็อต/ท็อปปิ้งนับต่างกันได้สองสามหน่วย
                if miss: die(f'{key[1]} {ym}: จำนวนในรายงานต้นทุนไม่ตรงกับรายงานตามช่องทาง: {miss[:5]}')
                e['chan'] = {m: {'x': round(sum(r[5] for r in e['daily'] if r[1] == m), 2), 'cost': round(sum(q * u.get(c, 0) for c, q in cq[m].items()), 2), 'fee': round(fee.get((key[1], ym, m), 0), 2)} for m in cq}
                if abs(sum(c['cost'] for c in e['chan'].values()) - tot) > 1: die(f'{key[1]} {ym}: ต้นทุนแยกช่องทางรวมไม่เท่ายอดรวม')
                if not all(c['fee'] for m, c in e['chan'].items() if m != 'shop'): print(f'  ! {key[1]} {ym}: ยังไม่มีค่าคอมมิชชันบางแอปใน TRCloud จึงไม่แสดงกำไรแยกช่องทาง'); del e['chan']
        tr = collections.Counter()
        for l in M['lines']:
            if l[2] == uix.get(key) and M['products'][l[3]]['include']:
                d = (ep + datetime.timedelta(days=l[0])).isoformat()
                if d[:7] == ym: tr[d] += l[7] + l[VAT]
        e['tr'] = round(sum(tr.values()), 2); e['days'] = len({r[0] for r in e['daily']}) if 'daily' in e else len(tr)
        if 'daily' in e:
            pos = collections.Counter()
            for r in e['daily']: pos[r[0]] += r[4]
            ds = sorted(set(pos) | set(tr)); e['recon'] = {'days': len(ds), 'diff': [[d, round(tr[d] - pos[d], 2)] for d in ds if abs(tr[d] - pos[d]) >= 1]}
        print(f"✓ {key[1]} {ym}: POS {e['net']:,.2f} · TRCloud รวม VAT {e['tr']:,.2f} · ต่าง {e['tr'] - e['net']:,.2f}" + (f" · ต่าง {len(e['recon']['diff'])} จาก {e['recon']['days']} วัน" if 'recon' in e else '') + ' · มี ' + ', '.join(k for k in ('items', 'daily', 'mix', 'menu_cost', 'chan') if k in e))
    json.dump({'rows': [out[k] for k in sorted(out, key=lambda k: (k[1], k[0]))]}, open(P('data', 'orpos.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'บันทึก data/orpos.json · {len(out)} สาขา-เดือน')


VAT = 13   # ตำแหน่ง vat ใน model.json (meta.line_fields)
if __name__ == '__main__': main()
