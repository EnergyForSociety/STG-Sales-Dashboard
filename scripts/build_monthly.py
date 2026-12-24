"""ตาราง MoM/YoY รายหน้า หน้าผลงานเทียบเป้า และหน้าประเด็นข้อมูล — คำนวณใหม่ทุกครั้งจากข้อมูลล่าสุด

ใช้: python3 scripts/build_monthly.py     (รันหลัง build_model, build_wc, build_fin, build_station_pl)
อ่าน: data/model.json, data/wc.json, data/station_pl.json, data/fin.json
      design/data/ops_model.json (เป้ารายสาขา + ผู้จัดการเขต จากไฟล์ Operation) · design/data/base25.json (ยอดปี 2568 รายสาขา จากไฟล์ Operation)
เขียน: data/ops.json (ผลงานเทียบเป้าของเดือนที่มีเป้า) · data/yoy.json (ปริมาณเทียบปีก่อน) · data/strat.json (ตารางรายหน้า + ประเด็นข้อมูล)

หลัก: เดือนที่เทียบ = เดือนล่าสุดที่จบแล้ว · ปริมาณนับเฉพาะบรรทัดที่หน่วยตรงกับกฎสินค้า · ไม่มีฐาน = "ไม่มีฐาน" ไม่ใช่ 0
ไฟล์ใน data/ และ design/ อยู่ใน .gitignore — ห้าม commit ตัวเลขธุรกิจ"""
import os, re, json, csv, datetime, calendar, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
J = lambda *a: json.load(open(P(*a), encoding='utf-8'))
TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
# สาขา (บริษัท, แผนก) → ชื่อในไฟล์ Operation ปี 2568 (base25.json) และชื่อในชีตเป้า (ops_model.json)
B25 = {('STG', '0002'): 'LPG|ลิ้มบางปะหัน', ('STG', '0003'): 'LPG|ทรัพย์รุ่งเรือง', ('STG', '0004'): 'LPG|บิ๊กแก๊ส', ('STG', '0005'): 'LPG|ซันไชน์',
       ('STG', '0006'): 'LPG|วังน้อย', ('STG', '0007'): 'LPG|อโยธยา', ('STG', '0011'): 'LPG|เสนา', ('STG', '0012'): 'LPG|มังกร', ('STG', '0013'): 'LPG|ธูปะเตมีย์',
       ('STG', '0014'): 'LPG|คลองหลวง', ('STG', '0015'): 'LPG|บางบาล', ('STG', '0017'): 'LPG|เจ อาร์', ('STG', '0019'): 'LPG|สุวิทวงศ์', ('STG', '0024'): 'LPG|สยามสิริวาณิช',
       ('STG', '0025'): 'LPG|นำพารวย', ('STP', '0001'): 'OIL|เจ้าปลุก', ('STP', '0002'): 'OIL|จีนแล', ('STP', '0004'): 'OIL|สนามบิน', ('STP', '0005'): 'OIL|ตาก ลำปาง', ('STP', '0007'): 'OIL|นครหลวง'}
OPS = {'ลิ้มบางปะหัน': ('STG', '0002'), 'ทรัพย์รุ่งเรือง': ('STG', '0003'), 'บิ๊กแก๊ส': ('STG', '0004'), 'ซันไซน์': ('STG', '0005'), 'ลิ้มวังน้อย': ('STG', '0006'),
       'ลิ้มอโยธยา': ('STG', '0007'), 'ลิ้มเสนา': ('STG', '0011'), 'มังกรสยาม': ('STG', '0012'), 'ธูปะเตมีย์': ('STG', '0013'), 'คลองหลวง': ('STG', '0014'), 'บางบาล': ('STG', '0015'),
       'เจ อาร์': ('STG', '0017'), 'สุวินทวงศ์': ('STG', '0019'), 'สยามสิริวาณิชย์': ('STG', '0024'), 'นำพารวย': ('STG', '0025'), 'เจ้าปลุก': ('STP', '0001'), 'เขาจีนแล': ('STP', '0002'),
       'สนามบินตาก': ('STP', '0004'), 'ตากลำปาง': ('STP', '0005'), 'นครหลวง': ('STP', '0007'), 'พระราม 5': ('STG', '0008'), 'พิบูลสงคราม': ('STG', '0022'),
       'Café Amazon พระราม 5': ('STG', '0009'), 'Café Amazon พิบูลสงคราม': ('STG', '0023'), 'ธวัชภิญโญ ขาเข้า (ดีเซล)': ('TWP', 'OIL')}
KIND = {'LPG': 'LPG', 'OIL': 'น้ำมัน', 'NGV': 'NGV', 'AMZ': 'Café Amazon', '711': '7-Eleven'}
# บัญชีลูกค้ารวม (เงินสด บัตร แพลตฟอร์ม โปรโมชัน ผู้เช่ารวม) ไม่ใช่ลูกค้ารายราย
POOL = re.compile(r'เงินสด|ลูกหนี้การค้า -|Corp?o?rate|Coporate|Promotion|Wallet|^Amazon|บลูการ์ด|ร้านเช่า|ลูกค้าทั่วไป|Prepaid|Postpaid|EDC|QR', re.I)


def main():
    M = J('data', 'model.json'); U, PR, CT = M['units'], M['products'], M['contacts']; cos = [c['code'] for c in M['meta']['companies']]
    ep = datetime.date.fromisoformat(M['meta']['epoch']); mx = max(l[0] for l in M['lines'] if PR[l[3]]['include']); asof = ep + datetime.timedelta(mx)
    y, m = asof.year, asof.month
    if asof.day < calendar.monthrange(y, m)[1]: y, m = (y, m - 1) if m > 1 else (y - 1, 12)
    ymf = lambda yy, mm: f'{yy}-{mm:02d}'
    back = lambda yy, mm, n=1: divmod(yy * 12 + mm - 1 - n, 12)
    cur = ymf(y, m); a, b = back(y, m); prv = ymf(a, b + 1); lyr = ymf(y - 1, m)
    lab = lambda ym: TH[int(ym[5:]) - 1] + ' ' + str(int(ym[:4]) + 543)[2:]
    months = sorted({(ep + datetime.timedelta(l[0])).isoformat()[:7] for l in M['lines']}); full = [x for x in months if x <= cur]

    # ---------- รวมยอด ----------
    amt, qty, vat = collections.Counter(), collections.Counter(), collections.Counter()   # (co, dept, ym, group)
    co_m, gr_m, ws_a, ws_q, ws_c = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter(), collections.defaultdict(collections.Counter)
    day_q, day_v, cust, custp, docs, nlines = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter(), set(), 0
    exc, pend, nounit, last = collections.Counter(), collections.Counter(), collections.Counter(), {}
    ivs, ivc, ivq = collections.Counter(), collections.Counter(), collections.Counter()   # ยอด ต้นทุน ปริมาณ ในใบขาย (เฉพาะบรรทัดที่มีต้นทุน)
    udays, uname = collections.defaultdict(set), {}
    for l in M['lines']:
        p, u = PR[l[3]], U[l[2]]; d = ep + datetime.timedelta(l[0]); ym = d.isoformat()[:7]; k = (u['company'], u['dept_code'])
        if not p['include']:
            if ym == cur: exc[(p['co'], p['sub'])] += l[7]
            continue
        udays[k].add(l[0]); uname[k] = f"{u['company']} {u['station_name']}" + (f" · {u['unit_name']}" if u['unit_name'] and u['unit_name'] not in ('LPG', 'ไม่ระบุสถานี') else '')
        last[cos[l[1]]] = max(last.get(cos[l[1]], d), d); g = p['group']
        co_m[(cos[l[1]], ym)] += l[7]; gr_m[(g, ym)] += l[7]; amt[k + (ym, g)] += l[7]
        if l[6] and not l[11] and l[8] and l[5]: ivs[k + (ym,)] += l[7]; ivc[k + (ym,)] += l[8]; ivq[k + (ym,)] += l[5]
        if l[6]: qty[k + (ym, g)] += l[5]; day_q[k + (d.isoformat(), g)] += l[5]
        vat[k + (ym, g)] += l[7] + l[13]; day_v[k + (d.isoformat(), g)] += l[7] + l[13]
        if l[14] == 1:
            ws_a[ym] += l[7]; ws_c[ym][l[10]] += l[7]
            if l[6]: ws_q[ym] += l[5]
        if ym == cur:
            cust[l[10]] += l[7]; docs.add(l[4]); nlines += 1
            if p['rule_status'] in ('รอยืนยัน', 'รอตรวจสอบ'): pend[(p['co'], p['sub'])] += l[7]
            if l[6] == 2: nounit[(p['co'], p['sub'])] += l[5]
        if ym == prv: custp[l[10]] += l[7]
    # หน่วยที่ขายทุกวัน (มีเอกสาร ≥ 93% ของวันระหว่างวันแรก–วันล่าสุด) แต่ไม่มีเอกสารบางวัน — กฎเดียวกับ public/star.js
    def gaps(ym):
        y1, m1 = int(ym[:4]), int(ym[5:]); a1 = (datetime.date(y1, m1, 1) - ep).days; b1 = min(a1 + calendar.monthrange(y1, m1)[1] - 1, mx); g = {}
        for k, v in udays.items():
            lo, hi = min(v), max(v)
            if hi - lo + 1 >= 20 and len(v) >= .93 * (hi - lo + 1):
                n = sum(1 for d in range(max(a1, lo), b1 + 1) if d not in v)
                if n: g[k] = n
        return g
    gtx = lambda g: ', '.join(f'{uname[k]} {n} วัน' for k, n in sorted(g.items(), key=lambda t: -t[1]))
    gcur, gprv, gnow = gaps(cur), gaps(prv), gaps(asof.isoformat()[:7])
    def gnote(c=None):
        t = [f'{lab(z)} ขาดเอกสาร ' + gtx({k: n for k, n in g.items() if c in (None, k[0])}) for z, g in ((cur, gcur), (prv, gprv)) if any(c in (None, k[0]) for k in g)]
        return '⚠ ' + ' · '.join(t) if t else ''
    join = lambda *a: ' · '.join(x for x in a if x)
    wsum = lambda ym: sum(co_m[(c, ym)] for c in cos)
    Q = lambda k, ym: qty[k + (ym, 'น้ำมัน' if B25.get(k, 'OIL').startswith('OIL') else 'LPG')]
    base = J('design', 'data', 'base25.json')
    q25 = lambda key, ym: base[key]['qty'][int(ym[5:]) - 1] if ym[:4] == '2025' and len(base[key]['qty']) >= int(ym[5:]) else None

    # ---------- เส้นเทียบปีก่อน (LPG หน้าร้าน · น้ำมัน STP) ----------
    yrows = []
    for ym in full:
        ly = ymf(int(ym[:4]) - 1, int(ym[5:])); r = {'m': ym}
        for tag, pre in (('lpg', 'LPG|'), ('stp', 'OIL|')):
            ks = [k for k, v in B25.items() if v.startswith(pre)]; o = [q25(B25[k], ly) for k in ks]
            r[tag] = round(sum(Q(k, ym) for k in ks), 2); r[tag + 'Ly'] = None if None in o else round(sum(o), 2)
        yrows.append(r)
    json.dump({'cur': cur, 'rows': yrows}, open(P('data', 'yoy.json'), 'w', encoding='utf-8'), ensure_ascii=False)

    # ---------- ตัวช่วยจัดแถวตาราง ----------
    n0 = lambda v: '–' if v is None else ('−' if v < 0 and round(v) else '') + f'{abs(v):,.0f}'
    n2 = lambda v: '–' if v is None else ('−' if v < 0 else '') + f'{abs(v):,.2f}'
    ml = lambda v: '–' if v is None else n2(v / 1e6)
    def pct(a, b): return None if a is None or b is None or b <= 0 else (a - b) / b * 100
    def ptx(p): return '–' if p is None else ('+' if p >= 0 else '−') + f'{abs(p):.1f}%'
    def sg(p, inv=False): return 0 if p is None or abs(p) < 0.05 else (1 if (p > 0) != inv else -1)
    def row(name, c, p, ly=None, f=ml, note='', diff=False, inv=False, nolyr='ไม่มีฐาน'):
        dm = (c - p) if diff and p is not None and c is not None else pct(c, p); dy = pct(c, ly)
        mt = (('+' if dm >= 0 else '−') + f(abs(dm))) if diff and dm is not None else ptx(dm)
        return {'c': [name, f(c), f(p), mt, f(ly) if ly is not None else '–', ptx(dy) if ly is not None else nolyr, note], 'sm': sg(dm, inv), 'sy': sg(dy, inv) if ly is not None else 0,
                'raw': [name, c, p, dm, ly, dy, note]}
    def streak(f):   # จำนวนเดือนที่ลด/เพิ่มติดกันนับถึงเดือนล่าสุด
        v = [f(x) for x in full]; n = 0; s = 0
        for i in range(len(v) - 1, 0, -1):
            t = 1 if v[i] > v[i - 1] else -1
            if s in (0, t): s, n = t, n + 1
            else: break
        return f'{"เพิ่มขึ้น" if s > 0 else "ลดลง"} {n} เดือนติดกัน' if n >= 2 else ''
    YR = yrows[-1]; PR_ = yrows[-2] if len(yrows) > 1 else {}
    def cumy(tag):
        rs = [r for r in yrows if r[tag + 'Ly'] is not None and r['m'][:4] == cur[:4]]
        return pct(sum(r[tag] for r in rs), sum(r[tag + 'Ly'] for r in rs)), (lab(rs[0]['m']) + '–' + lab(rs[-1]['m'])) if rs else ''
    cl, clr = cumy('lpg'); cs, csr = cumy('stp')
    head = ['ตัวชี้วัด', lab(cur), lab(prv), 'MoM', lab(lyr), 'YoY', 'หมายเหตุ']
    S = {}
    S['Main'] = [row('ยอดขายรวมกลุ่ม (ล้านบาท)', wsum(cur), wsum(prv), note=join(streak(wsum), gnote()))] + \
        [row(c + ' (ล้านบาท)', co_m[(c, cur)], co_m[(c, prv)], note=join(streak(lambda x, c=c: co_m[(c, x)]), gnote(c))) for c in cos] + \
        [row('LPG หน้าร้าน ปริมาณ (ลิตร)', YR['lpg'], PR_.get('lpg'), YR['lpgLy'], n0, f'สะสม {clr} {ptx(cl)} YoY' if cl is not None else ''),
         row('น้ำมัน STP ปริมาณ (ลิตร)', YR['stp'], PR_.get('stp'), YR['stpLy'], n0, f'สะสม {csr} {ptx(cs)} YoY' if cs is not None else '')]
    S['Products'] = [row(n + ' (ล้านบาท)', gr_m[(g, cur)], gr_m[(g, prv)], note=streak(lambda x, g=g: gr_m[(g, x)]))
                     for n, g in (('น้ำมัน', 'น้ำมัน'), ('LPG รวม', 'LPG'), ('NGV (ค่าบริหาร)', 'NGV'), ('Non-Oil', 'Non-Oil'), ('อื่น ๆ / รอจัดประเภท', 'อื่น ๆ / รอจัดประเภท'))]
    S['Products'].insert(2, row('LPG ค้าส่ง (ล้านบาท)', ws_a[cur], ws_a[prv], note=streak(lambda x: ws_a[x])))
    st = {(s['company'], s['dept_code']): s for s in csv.DictReader(open(P('config', 'stations.csv'), encoding='utf-8'))}
    rs = []
    for k, key in B25.items():
        o = q25(key, lyr); rs.append((pct(Q(k, cur), o), row(f"{st[k]['station_name']} ({'LPG' if key[0] == 'L' else 'น้ำมัน'}, ลิตร)", Q(k, cur), Q(k, prv), o, n0, k[0])))
    rs.sort(key=lambda r: (r[0] is None, r[0]))
    for k in (('STG', '0008'), ('STG', '0022')): rs.append((None, row(f"{st[k]['station_name']} (น้ำมัน PTT, ลิตร)", qty[k + (cur, 'น้ำมัน')], qty[k + (prv, 'น้ำมัน')], None, n0, k[0] + ' · ยังไม่มียอดปีก่อน')))
    S['Stations'] = [r[1] for r in rs]
    pk = lambda ym: ws_a[ym] / ws_q[ym] if ws_q[ym] else None
    nc = lambda ym: sum(1 for v in ws_c[ym].values() if v > 0)
    S['Wholesale'] = [row('ปริมาณขาย (กก.)', ws_q[cur], ws_q[prv], None, n0, streak(lambda x: ws_q[x])), row('ยอดขาย (ล้านบาท)', ws_a[cur], ws_a[prv], note=streak(lambda x: ws_a[x])),
                      row('ราคาเฉลี่ย (บาท/กก.)', pk(cur), pk(prv), None, n2, 'ยอดขาย ÷ ปริมาณ'), row('จำนวนลูกค้าที่ซื้อ (ราย)', nc(cur), nc(prv), None, n0, f'{lab(full[0])} มี {nc(full[0])} ราย', diff=True)]

    # ---------- กำไรรายสถานี ----------
    SP = J('data', 'station_pl.json'); idx = {(r['co'], r['dept'], r['month']): r for r in SP['rows']}; pm = SP['months'][-1]; pi = SP['months'][-2]
    eb = lambda c, ym: J_fin['pl'][c]['ebitda'].get(ym); J_fin = J('data', 'fin.json')
    fl = SP['flags'].get(pm)
    S['Profit'] = [row(f'EBITDA {c} (บาท)', eb(c, pm), eb(c, pi), None, n0, 'ตรงกับหน้าการเงิน', diff=True) for c in cos]
    st_rows = [r for r in SP['rows'] if r['month'] == pm and r['kind'] not in ('hq',)]
    mv = sorted(((r['contrib'] - idx[(r['co'], r['dept'], pi)]['contrib'], r) for r in st_rows if (r['co'], r['dept'], pi) in idx), key=lambda t: t[0])
    for d, r in mv[:4] + mv[-3:][::-1]:
        S['Profit'].append(row(f"{r['co']} {r['unit']} (บาท)", r['contrib'], idx[(r['co'], r['dept'], pi)]['contrib'], None, n0, 'ลดลงมากสุด' if d < 0 else 'เพิ่มขึ้นมากสุด', diff=True))
    # เรื่องที่ควรตรวจสอบ — กฎคงที่ คำนวณจากงบแยกแผนก
    dec = []
    def D(t, imp, fact, act, own): dec.append({'title': t, 'impact': imp, 'fact': fact, 'act': act, 'owner': own})
    ms = SP['months'][-3:]
    loss = [(sum(idx[(r['co'], r['dept'], x)]['contrib'] for x in ms), r) for r in st_rows if all((r['co'], r['dept'], x) in idx and idx[(r['co'], r['dept'], x)]['contrib'] < 0 for x in ms)]
    if loss:
        loss.sort(key=lambda t: t[0])
        D(f'สถานีที่กำไรส่วนเกินติดลบ {len(ms)} เดือนติดกัน', f'{n0(sum(t[0] for t in loss))} บาท', ' · '.join(f"{r['co']} {r['unit']} {n0(v)}" for v, r in loss) + f' (รวม {lab(ms[0])}–{lab(ms[-1])})', 'ดูว่าติดลบจากกำไรต่อลิตร ค่าเช่า หรือเงินเดือน ก่อนตัดสินใจเรื่องสัญญาเช่าและกำลังคน', 'CEO · OM')
    hist = collections.defaultdict(list)
    for r in SP['rows']:
        if r['m'] is not None and r['month'] < pm: hist[(r['co'], r['dept'])].append(r['m'])
    med = lambda v: sorted(v)[len(v) // 2]
    odd = [(r, med(hist[(r['co'], r['dept'])])) for r in st_rows if r['m'] is not None and len(hist[(r['co'], r['dept'])]) >= 3 and abs(r['m'] / med(hist[(r['co'], r['dept'])]) - 1) > 0.4]
    def ivm(k, ym): return (ivs[k + (ym,)] - ivc[k + (ym,)]) / ivq[k + (ym,)] if ivq[k + (ym,)] else None
    real, book = [], []
    for r, q in odd:   # แยกว่ากำไรในใบขายเปลี่ยนไปทางเดียวกันด้วยหรือไม่
        k = (r['co'], r['dept']); h = [v for v in (ivm(k, z) for z in SP['months'][:-1]) if v is not None]; v = ivm(k, pm); qi = med(h) if len(h) >= 3 else None
        same = v is not None and qi and abs(v / qi - 1) > .25 and (v < qi) == (r['m'] < q)
        (real if same else book).append((r, q, v, qi))
    ot = lambda L: ' · '.join(f"{r['co']} {r['unit']} {r['m']:.2f} (ปกติ {q:.2f}" + (f'; ในใบขาย {v:.2f} ปกติ {qi:.2f}' if v is not None and qi else '') + ')' for r, q, v, qi in L)
    if real: D(f'กำไรขั้นต้นต่อหน่วยผิดจากปกติเกิน 40% ใน {lab(pm)} และในใบขายไปทางเดียวกัน', f'{len(real)} หน่วย', ot(real), 'ต้นทุนในใบขายยืนยันทิศทางเดียวกับบัญชี จึงน่าจะเป็นผลจากราคาขายกับต้นทุนซื้อจริง — ดูจังหวะรับน้ำมันเทียบวันปรับราคา และสต็อกคงเหลือ', 'OM · ฝ่ายจัดซื้อ')
    if book: D(f'กำไรขั้นต้นต่อหน่วยผิดจากปกติเกิน 40% ใน {lab(pm)} เฉพาะในบัญชี', f'{len(book)} หน่วย', ot(book), 'ต้นทุนในใบขายไม่เปลี่ยนตาม จึงควรตรวจการลงต้นทุนสินค้าและการปรับสต็อกของเดือนนั้นก่อนสรุปผล', 'ฝ่ายบัญชี')
    un = [(r['cogs'], r) for r in SP['rows'] if r['kind'] == 'hq' and abs(r['cogs']) > 50000 and r['month'] in SP['months'][-3:]]
    if un: D('ต้นทุนขายที่ลงไว้โดยไม่ระบุสถานี', f'{n0(sum(abs(v) for v, _ in un))} บาท', ' · '.join(f"{r['co']} {r['unit'].replace(' (รอจัดเข้าสถานี)', '')} {lab(r['month'])} {n0(v)}" for v, r in un) + ' (ติดลบ = ลดต้นทุน)', 'ลงแผนกให้ตรงสถานี มิฉะนั้นกำไรรายสถานีของเดือนนั้นจะสูงหรือต่ำกว่าจริง', 'ฝ่ายบัญชี')
    if fl: D(f'{lab(pm)} ยังเป็นผลเบื้องต้น', 'รอปิดงวด', ' · '.join(fl), 'ใช้ดูแนวโน้มได้ แต่ยังไม่ควรใช้ตัดสินใจเรื่องกำไรรายสถานีจนกว่าบัญชีจะปิดงวด', 'ฝ่ายบัญชี')

    # ---------- เงินทุนหมุนเวียน ----------
    W = J('data', 'wc.json'); ar = [d for d in W['docs'] if d[1] == 'AR']; ap = [d for d in W['docs'] if d[1] == 'AP']
    S['Cash'] = [row('ยอดขายค้าส่ง (เครดิต, ล้านบาท)', ws_a[cur], ws_a[prv]), row('ยอดขายรวม (ล้านบาท)', wsum(cur), wsum(prv))]

    # ---------- หน้าผลงานเทียบเป้า: เดือนที่มีเป้า ----------
    O = J('design', 'data', 'ops_model.json'); tm = O['asof'][:7]; dim = calendar.monthrange(int(tm[:4]), int(tm[5:]))[1]
    tl = ymf(int(tm[:4]) - 1, int(tm[5:])); a, b = back(int(tm[:4]), int(tm[5:])); tp = ymf(a, b + 1)
    t3 = [ymf(q, r + 1) for q, r in (back(int(tm[:4]), int(tm[5:]), i) for i in (1, 2, 3))]
    assert tm in full, 'เดือนที่มีเป้ายังไม่จบ — ปรับสูตรคาดการณ์ก่อนใช้'
    AM = J('design', 'data', 'am_names.json')   # ชื่อเล่นในไฟล์เป้า → ชื่อที่หน้าเว็บใช้ (ชื่อพนักงาน ไม่เก็บใน repository)
    orow, nodata = [], []
    for x in O['branches']:
        k = OPS.get(x['name'])
        if not k: nodata.append(x['name']); continue
        g = {'LPG': 'LPG', 'OIL': 'น้ำมัน', 'AMZ': 'Non-Oil'}[x['kind']]; src, ds = (qty, day_q) if x['metric'] == 'qty' else (vat, day_v)
        act = src[k + (tm, g)]; prev = src[k + (tp, g)]; ly = q25(B25[k], tl) if k in B25 else None
        daily = [round(ds[k + (f'{tm}-{i:02d}', g)], 2) for i in range(1, dim + 1)]; av3 = sum(src[k + (z, g)] for z in t3) / 3; t = x['target']
        orow.append([AM.get(x['am'], x['am']), x['name'], x['co'], KIND[x['kind']], x['unit'], round(t), round(act), dim, round(act / t, 4), round(act), round(act / dim), 0,
                     round(act / prev - 1, 4) if prev else None, round(act / ly - 1, 4) if ly else None, 'TRCloud', sum(1 for v in daily if v == 0) > 3, daily, round(x['tAmt']), round(t / av3 - 1, 4) if av3 else None, round(t / dim)])
    ams = sorted({r[0] for r in orow}); ins, actn = {}, {}
    for a_ in ['OM'] + ams:
        R = [r for r in orow if a_ == 'OM' or r[0] == a_]; T = sum(r[17] for r in R); X = sum(r[8] * r[17] for r in R); pc = X / T * 100; I = []
        I.append({'t': f"ปิดเดือน {lab(tm)} ที่ {pc:.0f}% ของเป้า", 'b': f"เป้ารวม {T/1e6:.1f} ล้านบาท ทำได้ {X/1e6:.1f} ล้านบาท (ถ่วงตามยอดเงินเป้า) · ถึงเป้า {sum(r[8] >= 1 for r in R)} จาก {len(R)} หน่วย · ต่ำกว่า 90% {sum(r[8] < .9 for r in R)} หน่วย", 'aud': '', 'tone': 'u' if pc >= 100 else 'w' if pc >= 90 else 'd'})
        gap = sorted(((r[8] - 1) * r[17], r) for r in R if r[8] < 1)[:5]
        if gap: I.append({'t': 'ขาดเป้ามากที่สุดเป็นบาท', 'b': ' · '.join(f"{r[1]} {abs(v)/1e6:.2f} ล้าน ({r[8]*100:.0f}%)" for v, r in gap), 'aud': '', 'tone': 'd'})
        hi = [r for r in R if r[18] is not None and r[18] > .4]
        if hi: I.append({'t': f'{len(hi)} หน่วยมีเป้าสูงกว่ายอดเฉลี่ย 3 เดือนก่อนหน้าเกิน 40%', 'b': ' · '.join(f"{r[1]} +{r[18]*100:.0f}%" for r in sorted(hi, key=lambda r: -r[18])), 'aud': '', 'tone': 'w'})
        yy = sorted([r for r in R if r[13] is not None], key=lambda r: r[13])
        if yy: I.append({'t': f'เทียบ {lab(tl)}', 'b': 'ต่ำสุด ' + ' · '.join(f"{r[1]} {ptx(r[13]*100)}" for r in yy[:3]) + (' · สูงสุด ' + ' · '.join(f"{r[1]} {ptx(r[13]*100)}" for r in yy[-3:][::-1]) if len(yy) > 3 else ''), 'aud': '', 'tone': 'n'})
        ins[a_] = I
        A = [{'t': 'ยังไม่มีเป้าเดือนถัดไป', 'b': f'ไฟล์ Operation ที่ได้รับมีเป้าถึง {lab(tm)} — เมื่อส่งเป้าใหม่เข้ามา หน้านี้จะคิดยอดเทียบเป้ารายวันให้ทันที', 'aud': '', 'tone': 'n'}]
        lo = [r for r in R if r[18] is not None and r[8] < .9 and r[18] > .4]; dn = [r for r in R if r[8] < .9 and r[12] is not None and r[12] < -.05]
        if lo: A.append({'t': 'ทบทวนฐานเป้า', 'b': 'หน่วยที่พลาดเป้าและเป้าสูงกว่าฐานจริงเกิน 40%: ' + ' · '.join(r[1] for r in lo), 'aud': '', 'tone': 'n'})
        if dn: A.append({'t': 'ตรวจหน้างาน', 'b': f'หน่วยที่พลาดเป้าและยอดลดจาก {lab(tp)} เกิน 5%: ' + ' · '.join(f"{r[1]} {ptx(r[12]*100)}" for r in dn), 'aud': '', 'tone': 'n'})
        actn[a_] = A
    ws = [[x, round(ws_q[x]), round(ws_a[x]), nc(x)] for x in full][-12:]
    json.dump({'asof': f'{tm}-{dim:02d}', 'dim': dim, 'branches': [{'daily': r[16]} for r in orow], 'label': lab(tm), 'prevLabel': lab(tp), 'lyLabel': lab(tl), 'closed': True,
               'rows': orow, 'ams': ams, 'ins': ins, 'act': actn, 'ws': ws, 'nodata': nodata}, open(P('data', 'ops.json'), 'w', encoding='utf-8'), ensure_ascii=False)

    # ---------- หน้าประเด็นข้อมูล ----------
    dth = lambda d: f'{d.day} {TH[d.month-1]} {d.year+543}'
    lag = [(c, d) for c, d in last.items() if (asof - d).days > 1]
    j2 = lambda C, f=n2: ' · '.join(f'{c} {s} {f(v)}' for (c, s), v in sorted(C.items()) if abs(v) >= 0.5)
    fpl = J_fin['pl']; gd = []
    for c in cos:
        gl = sum(v['m'].get(cur, 0) for v in J_fin['accounts'][c] if v['line'] in ('sales', 'service', 'rentinc')); d = gl - co_m[(c, cur)]
        if abs(d) > 1000: gd.append(f'{c} {("+" if d > 0 else "−")}{n0(abs(d))}')
    hb = [r for r in SP['rows'] if r['month'] == pm and r['kind'] == 'hq' and 'รอจัดเข้า' in r['unit'] and abs(r['contrib']) > 1000]
    iss = [
        ['วันที่ข้อมูลล่าสุดและวันที่ขาดเอกสารขาย', 1 if lag or gnow or gprv or gcur else 2, 'เอกสารขายล่าสุด: ' + ' · '.join(f'{c} {dth(d)}' for c, d in last.items()) + (f' · {lab(asof.isoformat()[:7])} ยังไม่มีเอกสาร: ' + gtx(gnow) + ' — ยอดเดือนนี้จึงยังไม่ครบ ไม่ใช่ยอดตก' if gnow else '') + (' · ' + gnote() if gnow != gcur and gnote() else ''),
         'เร่งลงเอกสารของหน่วยที่ค้าง ก่อนใช้ยอดเดือนปัจจุบันเทียบเดือนก่อน' if gnow or lag else 'ตรวจว่าวันที่ขาดคือปิดสถานีหรือยังไม่ลงเอกสาร', 'ฝ่ายบัญชี / ไอที'],
        [f'ยอดขายใน IV3 เทียบบัญชีรายได้ (GL) {lab(cur)}', 1 if gd else 2, 'ต่างกัน (GL − ใบขาย): ' + ' · '.join(gd) + ' · รายได้บางส่วนลงบัญชีโดยไม่ผ่านใบขาย เช่น ค่าเช่าของ STP หน้าขายจึงไม่รวม แต่หน้าการเงินรวม' if gd else 'ตรงกัน', 'ตรวจรายการที่ลงบัญชีโดยไม่ผ่าน IV และใบขายที่ยังไม่ลงบัญชี' if gd else '', 'ฝ่ายบัญชี'],
        ['สถานะงวดบัญชีและต้นทุนที่ไม่ระบุสถานี', 1 if (fl or un) else 2, (f'{lab(pm)}: ' + ' · '.join(fl) + ' · ' if fl else '') + (f'ต้นทุนขายไม่ระบุสถานีใน 3 เดือนล่าสุด {n0(sum(abs(v) for v, _ in un))} บาท (ดูหน้ากำไรรายสถานี)' if un else ''), 'ปิดงวดและลงแผนกให้ครบ', 'ฝ่ายบัญชี'],
        [f'บรรทัดที่ตัดออกจากยอดขาย {lab(cur)} (ไม่ใช่รายการขาย)', 1, j2(exc) or 'ไม่มี', 'ยืนยันหลักเกณฑ์การตัดยอด', 'ฝ่ายบัญชี'],
        [f'การจัดประเภทสินค้าที่รอยืนยัน {lab(cur)}', 1 if pend else 2, (j2(pend) or 'ยอดรวมไม่ถึง 1 บาท') + ' (บาท)', 'ยืนยันกลุ่มสินค้า', 'ผู้บริหาร / ฝ่ายบัญชี'],
        ['บรรทัดจากระบบส่งยอดสถานีที่ไม่ส่งค่าหน่วย', 1 if nounit else 2, (j2(nounit, n0) + f' ลิตร ใน {lab(cur)} — นับเป็นลิตรตามคู่มือ POS') if nounit else 'ทุกบรรทัดมีหน่วย', 'ปรับระบบส่งยอดให้ส่งหน่วย = ลิตร' if nounit else '', 'ไอที'],
        ['ข้อมูลที่ยังไม่มีในแหล่งที่เข้าถึงได้', 0, f'ยอดขายก่อน ม.ค. 2569 ใน TRCloud (YoY ใช้ได้เฉพาะ LPG หน้าร้านและน้ำมัน STP จากไฟล์ Operation) · เป้าขายหลัง {lab(tm)} · ปริมาณ NGV เป็นกิโลกรัม และยอดขายหน้าร้าน 7-Eleven', 'ส่งเป้าเดือนใหม่และยอดปี 2568 ของ PTT / Café Amazon / ค้าส่ง', 'Operation / ฝ่ายบัญชี']]
    idc = sorted(((v, k) for k, v in cust.items() if not POOL.search(CT[k][1]) and (abs(v) > 0.5 or abs(custp[k]) > 0.5)), reverse=True)
    cs_ = [[CT[k][1], CT[k][0], round(v, 2), round(custp[k], 2)] for v, k in idc[:30]]
    json.dump({'cur': cur, 'prev': prv, 'label': lab(cur), 'prevLabel': lab(prv), 'asof': asof.isoformat(), 'last': {c: d.isoformat() for c, d in last.items()}, 'head': head,
               'sub': f'MoM = {lab(cur)} เทียบ {lab(prv)} · YoY = {lab(cur)} เทียบ {lab(lyr)} (ปี {int(lyr[:4])+543} มีเฉพาะ LPG หน้าร้านและน้ำมัน STP จากไฟล์ Operation) · เดือนล่าสุดที่จบแล้ว คำนวณใหม่ทุกครั้งที่อัปเดตข้อมูล',
               'pages': S, 'decisions': dec, 'issues': iss, 'customers': cs_, 'custShare': round(sum(v for v, _ in idc) / wsum(cur) * 100, 1), 'nlines': nlines, 'ndocs': len(docs), 'total': round(wsum(cur), 2)},
              open(P('data', 'strat.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('บันทึก data/strat.json, data/ops.json, data/yoy.json · เดือนที่เทียบ', cur, 'กับ', prv, '· ข้อมูลถึง', asof, '· หน่วยที่ไม่มีข้อมูลจริงเทียบเป้า:', ', '.join(nodata))


if __name__ == '__main__':
    main()
