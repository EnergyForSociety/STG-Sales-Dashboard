/* STAR Dashboard — ตัวคำนวณของแต่ละหน้า (แทนตัวเลขตายตัวในไฟล์ดีไซน์)
   แต่ละหน้า = ฟังก์ชันที่รับ Component ของดีไซน์ แล้วคืนคลาสลูกที่ renderVals() คำนวณจากข้อมูลตามตัวกรอง
   ไฟล์นี้ไม่มีตัวเลขธุรกิจ — ข้อมูลอยู่ใน bundle ที่เข้ารหัส */
'use strict';
window.STAR_PAGES = (function () {
  var S = window.STAR;
  var UP = 'var(--up)', DOWN = 'var(--down)';
  var NUM = "font-family: 'Outfit', 'IBM Plex Sans Thai', sans-serif; ";
  var CHIP = { STG: ['#E7F5E1', '#2F6B1C'], STP: ['#FDF1D3', '#7A5300'], TWP: ['#E6E8F1', '#3E4A7C'] };
  var chip = function (c) { var m = CHIP[c] || ['var(--tint)', 'var(--brand)']; return "flex: none; font-family: 'Outfit', sans-serif; font-size: 12px; font-weight: 600; letter-spacing: 0.04em; padding: 2px 9px; border-radius: 999px; background: " + m[0] + '; color: ' + m[1]; };
  var G_COLOR = { 'น้ำมัน': '#421A26', 'LPG': '#C49A76', 'NGV': '#3E4A7C', 'Non-Oil': '#8C7B80', 'อื่น ๆ / รอจัดประเภท': '#D9CABD' };
  var CH_COLOR = { 'ค้าปลีก': 'var(--hero)', 'ค้าส่ง': '#C49A76' };
  var dcol = function (d) { return d >= 0 ? UP : DOWN; };

  /* ข้อความสถานะข้อมูล (หัวหน้า) */
  function stamp(extra) {
    var m = S.M.meta, f = m.generated_at || '';
    var dt = f ? new Date(f) : null;
    var fetched = dt ? dt.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '–';
    var thd = dt ? S.thDate(S.dayOf(f.slice(0, 10))) + ' ' + fetched.slice(-5) : '';
    return { stamp: 'ข้อมูลจริงจาก TRCloud · ดึง ' + thd + (extra || ''), fetched: fetched, lastDoc: S.thDate(S.MAXDAY) };
  }
  /* ตาราง MoM · YoY ของเดือนล่าสุดที่จบแล้ว — ตัวเลขจาก data/strat.json (scripts/build_monthly.py) คำนวณใหม่ทุกครั้งที่อัปเดตข้อมูล */
  var STR_TD = 'padding: 9px 8px; font-variant-numeric: tabular-nums; border-bottom: 1px solid var(--line); ';
  var strRow = function (name, v, note) { return { c: [name, v, '–', '–', '–', '–', note], sm: 0, sy: 0, raw: [name, v, '', '', '', '', note] }; };
  function strat(page, extra) {
    var D = S.data.strat || { pages: {}, head: [] }, col = function (g) { return g > 0 ? UP : g < 0 ? DOWN : 'var(--muted)'; };
    var rows = (D.pages[page] || []).concat(extra || []);
    return { sub: D.sub || '', head: D.head.map(function (h, i) { return { v: h, st: 'padding: 8px; font-weight: 500; text-align: ' + (i === 0 || i === 6 ? 'left' : 'right') }; }),
      rows: rows.map(function (r) { return { cells: r.c.map(function (v, i) { return { v: v, st: STR_TD + 'text-align: ' + (i === 0 || i === 6 ? 'left' : 'right') + (i === 3 ? '; font-weight: 600; color: ' + col(r.sm) : i === 5 ? '; font-weight: 600; color: ' + col(r.sy) : i === 6 ? '; font-size: 13px; color: var(--muted)' : '') }; }) }; }),
      csv: function () { S.csv('STAR_MoM_YoY_' + page + '_' + (D.cur || '') + '.csv', D.head, rows.map(function (r) { return r.raw.map(function (v) { return typeof v === 'number' ? v.toFixed(4) : v == null ? '' : v; }); })); } };
  }
  /* เส้นปริมาณเทียบปีก่อน (data/yoy.json) — พิกัดคำนวณจากข้อมูลจริง ไม่มีจุดที่เขียนตายตัว */
  function yoyCharts() {
    var R = (S.data.yoy || {}).rows || [], lab = function (ym) { return S.TH_M[+ym.slice(5, 7) - 1]; };
    if (R.length > 12) R = R.slice(-12);
    return [['LPG หน้าร้าน (ลิตร)', 'lpg'], ['น้ำมัน STP (ลิตร)', 'stp']].map(function (d) {
      var k = d[1], n = R.length, vals = []; R.forEach(function (r) { vals.push(r[k]); if (r[k + 'Ly'] != null) vals.push(r[k + 'Ly']); });
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
      var X = function (i) { return 48 + (n > 1 ? i / (n - 1) : 0) * 442; }, Y = function (v) { return 172 - (v - lo) / (hi - lo) * 150; };
      var L = R[n - 1] || {}, both = R.filter(function (r) { return r[k + 'Ly'] != null; });
      var a = both.reduce(function (t, r) { return t + r[k]; }, 0), b = both.reduce(function (t, r) { return t + r[k + 'Ly']; }, 0);
      var py = function (r) { return r[k + 'Ly'] != null ? S.pct(r[k], r[k + 'Ly']) : 'ไม่มีฐาน'; };
      var y1 = L.m ? +L.m.slice(0, 4) + 543 : '', best = both.slice().sort(function (x, z) { return (z[k] / z[k + 'Ly']) - (x[k] / x[k + 'Ly']); });
      return { name: d[0], head: L.m ? lab(L.m) + ' YoY ' + py(L) + ' · สะสม ' + lab(both[0].m) + '–' + lab(both[both.length - 1].m) + ' ' + S.pct(a, b) : '', headSt: 'font-size: 13px; font-weight: 600; color: ' + (a >= b ? UP : DOWN),
        cur: R.map(function (r, i) { return X(i).toFixed(1) + ',' + Y(r[k]).toFixed(1); }).join(' '), ly: R.map(function (r, i) { return r[k + 'Ly'] == null ? '' : X(i).toFixed(1) + ',' + Y(r[k + 'Ly']).toFixed(1); }).filter(Boolean).join(' '),
        dots: R.map(function (r, i) { return { st: 'position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 999px; background: var(--brand); left: ' + (X(i) / 560 * 100).toFixed(2) + '%; top: ' + (Y(r[k]) / 200 * 100).toFixed(2) + '%', tip: lab(r.m) + ' ' + String(+r.m.slice(0, 4) + 543).slice(2) + ': ' + S.fmt(r[k]) + ' ลิตร · ปีก่อน ' + (r[k + 'Ly'] == null ? 'ไม่มีฐาน' : S.fmt(r[k + 'Ly']) + ' ลิตร') + ' (YoY ' + py(r) + ')' }; }),
        yl: [0.1, 0.5, 0.9].map(function (f) { var v = lo + (hi - lo) * f; return { v: S.fmt(v / 1000) + 'k', st: 'position: absolute; right: ' + ((560 - 42) / 560 * 100).toFixed(1) + '%; font-size: 11px; line-height: 1; transform: translateY(-50%); color: var(--muted); top: ' + (Y(v) / 200 * 100).toFixed(1) + '%' }; }),
        xl: R.map(function (r, i) { return { v: lab(r.m), st: 'position: absolute; bottom: 0; transform: translateX(-50%); font-size: 11px; color: var(--muted); left: ' + (X(i) / 560 * 100).toFixed(2) + '%' }; }),
        l1: { v: String(y1), st: 'position: absolute; left: 89%; transform: translateY(-50%); font-size: 12px; font-weight: 600; color: var(--brand); top: ' + (Y(L[k]) / 200 * 100).toFixed(1) + '%' },
        l2: { v: L[k + 'Ly'] != null ? String(y1 - 1) : '', st: 'position: absolute; left: 89%; transform: translateY(-50%); font-size: 12px; color: var(--sandtx); top: ' + (L[k + 'Ly'] != null ? Y(L[k + 'Ly']) / 200 * 100 : 0).toFixed(1) + '%' },
        note: best.length ? 'ดีที่สุดเทียบปีก่อน ' + lab(best[0].m) + ' ' + py(best[0]) + ' · ต่ำสุด ' + lab(best[best.length - 1].m) + ' ' + py(best[best.length - 1]) + ' · สูงกว่าปีก่อน ' + both.filter(function (r) { return r[k] > r[k + 'Ly']; }).length + ' จาก ' + both.length + ' เดือน' : '' };
    });
  }
  /* ตัวกรองมาตรฐานหน้ายอดขาย */
  function salesFilters(rows2) {
    var F = S.F;
    return { rows: [[F.period(), F.from(), F.to(), F.cos(), F.channel()], rows2 || [F.station(), F.biz(), F.group(), F.product()]], reset: F.resetSales, note: F.note };
  }

  /* ================= 1 · Executive Snapshot ================= */
  var Main = function (Base) {
    return class extends Base {
      __filters() { return salesFilters(); }
      renderVals() {
        var th = this.__theme(), self = this, p = th.p, c = S.ctx(), b = this.__calc(c);
        var a = c.tc, pv = c.tp;
        var retail = S.sum(c.cur.filter(function (l) { return l[14] === 0; })), retailP = c.cp ? S.sum(c.cmp.filter(function (l) { return l[14] === 0; })) : null;
        var nonoil = S.sum(c.cur.filter(function (l) { return S.grp(l) === 'Non-Oil'; })), nonoilP = c.cp ? S.sum(c.cmp.filter(function (l) { return S.grp(l) === 'Non-Oil'; })) : null;
        var nShare = a ? nonoil / a * 100 : 0, nShareP = pv ? nonoilP / pv * 100 : null;
        var subs = Array.from(S.groupBy(c.cur.filter(function (l) { return S.grp(l) === 'Non-Oil'; }), function (l) { return S.P[l[3]].sub; })).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 2);
        var cnt = { a: (a / 1e6 * p).toFixed(2), b: pv == null ? '–' : (a - pv >= 0 ? '+' : '−') + (Math.abs(a - pv) / 1e6 * p).toFixed(2), c: (retail / 1e6 * p).toFixed(2), d: (nShare * p).toFixed(1) + '%' };
        var k = {
          aD: pv ? (a >= pv ? '▲ ' : '▼ ') + S.pct(a, pv) : 'ไม่มีช่วงเทียบ', aP: pv ? 'จาก ' + S.mb(pv) : '', aStyle: "font-family: 'Outfit', sans-serif; font-weight: 500; color: " + (a >= (pv || 0) ? '#9FE0A8' : '#F5A3A3'),
          bStyle: "font-family: 'Outfit', 'IBM Plex Sans Thai', sans-serif; font-size: 32px; font-weight: 500; line-height: 1.2; color: " + (pv == null ? 'var(--ink)' : dcol(a - pv)),
          bNote: pv == null ? 'ไม่มีช่วงเปรียบเทียบ (ข้อมูลเริ่ม ม.ค. 2569)' : 'เทียบ ' + c.cmpLabel + (S.gapAdj(c) ? ' · ⚠ มีวันที่เอกสารยังไม่ครบ · ' + S.gapAdj(c) : ''),
          cLbl: 'ค้าปลีก', cD: retailP ? (retail >= retailP ? '▲ ' : '▼ ') + S.pct(retail, retailP) : '', cP: '· ' + S.fmt(a ? retail / a * 100 : 0, 1) + '% ของยอด', cStyle: NUM + 'font-weight: 500; color: ' + dcol(retail - (retailP || 0)),
          dD: nShareP == null ? '' : (nShare >= nShareP ? '▲ ' : '▼ ') + S.fmt(Math.abs(nShare - nShareP), 1) + ' จุด', dP: subs.length ? '· ' + subs.map(function (x) { return x[0] + ' ' + S.mb(x[1]); }).join(' · ') : '· ไม่มียอด Non-Oil ในตัวกรอง', dStyle: NUM + 'font-weight: 500; color: ' + dcol(nShare - (nShareP || 0))
        };
        var exp = {
          companies: function () { S.csv('STAR_เปรียบเทียบบริษัท.csv', ['บริษัท', 'ชื่อ', c.label + ' (บาท)', c.cmpLabel + ' (บาท)', 'ผลต่าง (บาท)', 'สัดส่วน'], b.companies.map(function (x) { return [x.code, x.th, x.rc.toFixed(2), x.rp == null ? '' : x.rp.toFixed(2), x.rp == null ? '' : (x.rc - x.rp).toFixed(2), x.share]; })); },
          movers: function () { S.csv('STAR_หน่วยที่ยอดเปลี่ยนมากสุด.csv', ['บริษัท', 'หน่วย', c.label + ' (บาท)', c.cmpLabel + ' (บาท)', 'ผลต่าง (บาท)'], b.moversAll.map(function (m) { return [m.co, m.name, m.c.toFixed(2), m.p.toFixed(2), (m.c - m.p).toFixed(2)]; })); },
          groups: function () { S.csv('STAR_ยอดตามกลุ่มธุรกิจ.csv', ['กลุ่มธุรกิจ', c.label + ' (บาท)', c.cmpLabel + ' (บาท)', 'ผลต่าง (บาท)'], b.groups.map(function (g) { return [g.name, g.c.toFixed(2), g.p == null ? '' : g.p.toFixed(2), g.p == null ? '' : (g.c - g.p).toFixed(2)]; })); },
          insights: function () { S.csv('STAR_ประเด็นผู้บริหาร.csv', ['ข้อ', 'ประเด็น', 'ตัวเลข', 'สิ่งที่พบ', 'ขอบเขต', 'ผลกระทบ', 'ควรตรวจสอบ', 'ผู้รับผิดชอบ'], b.insights.map(function (i) { return [i.n, i.title, i.fig, i.found, i.scope, i.impact, i.action, i.owner]; })); }
        };
        return Object.assign(b, th, { cnt: cnt, k: k, exp: exp, str: strat('Main'), yoyc: yoyCharts(), pt: Object.assign(stamp(), { label: c.label }) });
      }
      __calc(c) {
        var self = this, st = this.state || {}, view = st.view || 'co', p = this.__theme().p;
        /* กราฟรายเดือน */
        var keyf, keys, colors;
        if (view === 'biz') { keyf = S.grp; keys = S.GROUPS; colors = keys.map(function (g) { return G_COLOR[g]; }); }
        else if (view === 'ch') { keyf = function (l) { return S.CH[l[14]]; }; keys = S.CH; colors = keys.map(function (k) { return CH_COLOR[k]; }); }
        else { keyf = S.co; keys = S.CO.filter(function (x) { return S.S.cos.indexOf(x) >= 0; }); colors = keys.map(function (k) { return S.CO_COLOR[k]; }); }
        var mon = S.monthly(keyf, keys), n = mon.length;
        var maxT = Math.max.apply(null, mon.map(function (m) { return m.total; }).concat([1]));
        var step = [1, 2, 2.5, 5, 10].map(function (x) { var e = Math.pow(10, Math.floor(Math.log10(maxT / 4))); return x * e; }).find(function (s) { return s * 4 >= maxT; }) || maxT / 4;
        var top = step * 4, unit = top >= 4e6 ? 1e6 : 1e3;
        var axis = [4, 3, 2, 1, 0].map(function (i) { return { v: S.fmt(step * i / unit, step / unit < 1 ? 1 : 0), st: 'position: absolute; right: 0; bottom: ' + (i / 4 * 260 - 6) + 'px; line-height: 1' }; });
        var A0 = S.mIdx(c.a), B0 = S.mIdx(c.b), lastM = S.dayDate(S.MAXDAY), partialLast = lastM.getUTCDate() !== new Date(Date.UTC(lastM.getUTCFullYear(), lastM.getUTCMonth() + 1, 0)).getUTCDate();
        var months = mon.map(function (m, i) {
          var t = m.total, sel = i >= A0 && i <= B0;
          var segs = keys.map(function (k, j) { return { k: k, v: m.vals[j], color: colors[j] }; }).filter(function (x) { return x.v > 0; }).reverse()
            .map(function (x) { return { st: 'height: ' + (t > 0 ? (x.v / t * 100).toFixed(2) : 0) + '%; background: ' + x.color }; });
          return { lbl: m.full, h: (t / top * 100 * p).toFixed(2) + '%', segs: segs, op: i === n - 1 && partialLast ? '0.45' : '1',
            tip: m.full + ' · รวม ' + S.mb(t) + ' · ' + keys.map(function (k, j) { return k + ' ' + S.mb(m.vals[j]); }).join(' · '),
            colStyle: 'flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 8px; ' + (sel ? 'background: var(--tint)' : ''),
            lblStyle: 'flex: 1; min-width: 0; text-align: center; font-size: 12px; white-space: nowrap; ' + (sel ? 'color: var(--brand); font-weight: 600' : 'color: var(--muted)') };
        });
        var full = mon.slice(0, partialLast ? n - 1 : n), ma = [];
        for (var i = 2; i < full.length; i++) ma.push({ i: i, v: (full[i].total + full[i - 1].total + full[i - 2].total) / 3 });
        var maPts = ma.map(function (d) { return ((d.i + 0.5) / n * 1100).toFixed(1) + ',' + (260 - d.v / top * 260 * p).toFixed(1); }).join(' ');
        var maDots = ma.map(function (d) { return { tip: mon[d.i].full + ' เฉลี่ย 3 เดือน ' + S.mb(d.v), style: 'position: absolute; width: 9px; height: 9px; margin: 0 0 -4.5px -4.5px; border-radius: 999px; background: var(--card); border: 2px solid var(--brand); left: ' + ((d.i + 0.5) / n * 100).toFixed(2) + '%; bottom: ' + (d.v / top * 100 * p).toFixed(2) + '%' }; });
        var legend = keys.map(function (k, j) { return { name: k, sw: 'width: 12px; height: 12px; border-radius: 2px; background: ' + colors[j] }; });
        var vbtn = function (id, label) { var on = view === id; return { label: label, pressed: String(on), pick: function () { self.setState({ view: id }); },
          style: 'min-height: 38px; padding: 0 14px; border: 0; border-radius: 3px; font: inherit; font-size: 14px; cursor: pointer; ' + (on ? 'background: var(--hero); font-weight: 600; color: #FFFFFF' : 'background: transparent; color: var(--muted)') }; };
        var views = [vbtn('co', 'บริษัท'), vbtn('biz', 'ธุรกิจ'), vbtn('ch', 'ช่องทาง')];
        var chartNote = (partialLast ? mon[n - 1].full + ' ถึง ' + S.thDate(S.MAXDAY) + ' (ยังไม่จบเดือน ไม่ควรเทียบกับเดือนเต็ม) · ' : '') + 'หน่วยแกน: ' + (unit === 1e6 ? 'ล้านบาท' : 'พันบาท');

        /* บริษัท */
        var byC = S.groupBy(c.cur, S.co), byCp = S.groupBy(c.cmp, S.co);
        var companies = S.CO.filter(function (x) { return S.S.cos.indexOf(x) >= 0; }).map(function (code) {
          var rc = byC.get(code) || 0, rp = c.cp ? (byCp.get(code) || 0) : null, sh = c.tc ? rc / c.tc * 100 : 0;
          var lg = S.gapInfo(c).units.filter(function (x) { return x.co === code && x.cur; });
          return { code: code, th: S.CO_TH[code] + (lg.length ? ' · ⚠ เอกสารขาดบางวัน ' + lg.length + ' หน่วย' : ''), rc: rc, rp: rp, cur: S.M2(rc), prev: rp == null ? '–' : S.M2(rp), diff: S.diffTxt(rc, rp), share: S.fmt(sh, 1) + '%', color: S.CO_COLOR[code], chip: chip(code),
            diffStyle: NUM + 'font-size: 14px; font-weight: 500; color: ' + dcol(rc - (rp || 0)), bar: 'height: 100%; border-radius: 999px; width: ' + sh.toFixed(1) + '%; background: ' + S.CO_COLOR[code] };
        });
        var tot = { n: companies.length, v: S.mb(c.tc), d: S.diffTxt(c.tc, c.tp), dStyle: 'font-weight: 500; font-size: 14px; color: ' + dcol(c.tc - (c.tp || 0)) };

        /* หน่วยที่ยอดเปลี่ยนมากสุด */
        var byU = S.groupBy(c.cur, function (l) { return l[2]; }), byUp = S.groupBy(c.cmp, function (l) { return l[2]; });
        var moversAll = Array.from(new Set(Array.from(byU.keys()).concat(Array.from(byUp.keys())))).map(function (ui) {
          var u = S.U[ui]; return { co: u.company, name: S.unitLabel(u) + (u.business_group ? ' · ' + u.business_group : ''), c: byU.get(ui) || 0, p: byUp.get(ui) || 0, gap: S.unitGaps(ui, c.a, c.b).length > 0 };
        }).filter(function (m) { return Math.abs(m.c - m.p) > 1; });
        var ups = moversAll.filter(function (m) { return m.c > m.p; }).sort(function (x, y) { return (y.c - y.p) - (x.c - x.p); }).slice(0, 4);
        var downs = moversAll.filter(function (m) { return m.c < m.p; }).sort(function (x, y) { return (x.c - x.p) - (y.c - y.p); }).slice(0, 4);
        var mvMax = Math.max.apply(null, ups.concat(downs).map(function (m) { return Math.abs(m.c - m.p); }).concat([1]));
        var movers = c.cp ? ups.concat(downs).map(function (m) {
          var d = m.c - m.p, w = (Math.abs(d) / mvMax * 100).toFixed(1) + '%', up = d >= 0;
          return { co: m.co, name: (m.gap ? '△ ' : '') + m.name, val: S.diffTxt(m.c, m.p), chip: chip(m.co),
            pos: up ? 'height: 100%; width: ' + w + '; background: ' + UP + '; border-radius: 0 999px 999px 0' : 'display: none',
            neg: up ? 'display: none' : 'height: 100%; width: ' + w + '; background: ' + DOWN + '; border-radius: 999px 0 0 999px',
            valStyle: NUM + 'font-size: 14px; font-weight: 500; text-align: right; white-space: nowrap; color: ' + (up ? UP : DOWN) };
        }) : [];

        /* ค้าปลีก/ค้าส่ง + กลุ่มธุรกิจ */
        var ch = function (i, rows) { return S.sum(rows.filter(function (l) { return l[14] === i; })); };
        var r1 = ch(0, c.cur), w1 = ch(1, c.cur), r0 = c.cp ? ch(0, c.cmp) : null, w0 = c.cp ? ch(1, c.cmp) : null, T = r1 + w1 || 1;
        var chn = { rShare: S.fmt(r1 / T * 100, 1) + '%', wShare: S.fmt(w1 / T * 100, 1) + '%', rV: S.mb(r1), wV: S.mb(w1), rD: S.diffTxt(r1, r0), wD: S.diffTxt(w1, w0),
          rDStyle: NUM + 'font-size: 13px; font-weight: 500; color: ' + dcol(r1 - (r0 || 0)), wDStyle: NUM + 'font-size: 13px; font-weight: 500; color: ' + dcol(w1 - (w0 || 0)),
          rBar: 'width: ' + (r1 / T * 100).toFixed(1) + '%; background: var(--hero)', wBar: 'width: ' + (w1 / T * 100).toFixed(1) + '%; background: #C49A76' };
        var g1 = S.groupBy(c.cur, S.grp), g0 = S.groupBy(c.cmp, S.grp);
        var groups = S.GROUPS.map(function (g) { var x = g1.get(g) || 0, y = c.cp ? (g0.get(g) || 0) : null; return { name: g, c: x, p: y }; }).filter(function (g) { return g.c || g.p; })
          .map(function (g) { g.val = S.mb(g.c); g.diff = S.diffTxt(g.c, g.p); g.diffStyle = NUM + 'font-size: 13px; font-weight: 500; text-align: right; white-space: nowrap; color: ' + dcol(g.c - (g.p || 0)); return g; });

        /* ประเด็นผู้บริหาร */
        var fig = function (col) { return NUM + 'font-size: 14px; font-weight: 600; color: ' + col; };
        var insights = S.insights(c).map(function (x) { x.figStyle = fig(x.up == null ? 'var(--brand)' : x.up ? UP : DOWN); return x; });
        var insNote = insights.length + ' ข้อ · ' + c.scope;

        return { months: months, maPts: maPts, maDots: maDots, axis: axis, legend: legend, views: views, chartNote: chartNote,
          companies: companies, tot: tot, movers: movers, moversAll: moversAll, groups: groups, chn: chn, insights: insights, insNote: insNote };
      }
    };
  };

  /* ตารางแกน y 5 ค่า (0..สูงสุด) */
  function niceAxis(maxV, n) {
    n = n || 4; maxV = Math.max(maxV, 1);
    var e = Math.pow(10, Math.floor(Math.log10(maxV / n)));
    var step = [1, 2, 2.5, 5, 10].map(function (x) { return x * e; }).find(function (s) { return s * n >= maxV; }) || maxV / n;
    var unit = step * n >= 4e6 ? 1e6 : 1e3;
    return { top: step * n, unit: unit, unitTxt: unit === 1e6 ? 'ล้านบาท' : 'พันบาท', vals: Array.from({ length: n + 1 }, function (_, i) { return { v: S.fmt(step * (n - i) / unit, step / unit < 1 ? 1 : 0) }; }) };
  }
  var cell = function (v, muted) { return { v: v, st: 'padding: 12px 10px; border-bottom: 1px solid var(--line)' + (muted ? '; color: var(--muted)' : '') }; };

  /* ================= 4 · ธุรกิจและสินค้า ================= */
  var Products = function (Base) {
    return class extends Base {
      __filters() { var F = S.F; return { rows: [[F.period(), F.from(), F.to(), F.cos(), F.channel()], [F.station(), F.biz(), F.group(), F.product()]], reset: F.resetSales, note: F.note }; }
      renderVals() {
        var th = this.__theme(), c = S.ctx(), b = this.__calc(c);
        var exp = {
          matrix: function () { S.csv('STAR_ช่องทางxกลุ่มธุรกิจ.csv', ['ช่องทาง'].concat(S.GROUPS, ['รวม', 'ช่วงเทียบ']), b.matrix.map(function (r) { return [r.ch].concat(r.raw.map(function (v) { return v.toFixed(2); }), [r.rc.toFixed(2), r.rp == null ? '' : r.rp.toFixed(2)]); })); },
          units: function () { S.csv('STAR_กลุ่มธุรกิจและหน่วยย่อย.csv', ['ระดับ', 'กลุ่ม/หน่วยย่อย', c.label + ' (บาท)', c.cmpLabel + ' (บาท)', 'สัดส่วน'], b.units.map(function (u) { return [u.lvl, u.name, u.c.toFixed(2), u.p == null ? '' : u.p.toFixed(2), u.share]; })); },
          vols: function () { S.csv('STAR_ปริมาณและราคาเฉลี่ย.csv', ['บริษัท', 'สินค้า', 'กลุ่ม', 'หน่วย', 'ปริมาณ', 'ปริมาณช่วงเทียบ', 'ราคาเฉลี่ย', 'ราคาเฉลี่ยช่วงเทียบ'], b.vols.map(function (v) { return [v.co, v.name, v.grp, v.unit, v.q.toFixed(2), v.qp == null ? '' : v.qp.toFixed(2), v.pr == null ? '' : v.pr.toFixed(4), v.prp == null ? '' : v.prp.toFixed(4)]; })); },
          gps: function () { S.csv('STAR_กำไรขั้นต้นIV3.csv', ['กลุ่ม', 'หน่วยย่อย', 'ยอดขาย (บาท)', 'ความครอบคลุมต้นทุน', 'GP (บาท)', 'GP%'], b.gps.map(function (g) { return [g.grp, g.name, g.s.toFixed(2), g.cov, g.show ? g.g.toFixed(2) : '', g.gpp]; })); }
        };
        return Object.assign(b, th, { exp: exp, str: strat('Products'), pt: stamp(), scope: c.scope });
      }
      __calc(c) {
        var P = S.P, sub = function (l) { return P[l[3]].sub || P[l[3]].group; };
        /* ช่องทาง × กลุ่ม */
        var matrix = S.CH.map(function (ch, ci) {
          var rows = c.cur.filter(function (l) { return l[14] === ci; }), rowsP = c.cmp.filter(function (l) { return l[14] === ci; });
          var g = S.groupBy(rows, S.grp), raw = S.GROUPS.map(function (x) { return g.get(x) || 0; });
          var rc = S.sum(rows), rp = c.cp ? S.sum(rowsP) : null;
          return { ch: ch, raw: raw, rc: rc, rp: rp, cells: raw.map(function (v) { return cell(v ? S.mb(v) : '–', !v); }), tot: S.mb(rc), d: S.diffTxt(rc, rp),
            dSt: 'padding: 12px 10px; border-bottom: 1px solid var(--line); font-weight: 500; color: ' + dcol(rc - (rp || 0)) };
        }).filter(function (r) { return r.rc || r.rp; });
        /* กลุ่ม → หน่วยย่อย */
        var tot = c.tc || 1, units = [];
        S.GROUPS.forEach(function (g) {
          var rows = c.cur.filter(function (l) { return S.grp(l) === g; }), rowsP = c.cmp.filter(function (l) { return S.grp(l) === g; });
          var gc = S.sum(rows), gp = c.cp ? S.sum(rowsP) : null; if (!gc && !gp) return;
          var push = function (lvl, name, x, y) { units.push({ lvl: lvl, name: name, c: x, p: y, cur: S.mb(x), prev: y == null ? '–' : S.mb(y), diff: S.diffTxt(x, y), share: S.fmt(x / tot * 100, 1) + '%',
            trStyle: lvl === 'กลุ่ม' ? 'background: var(--bg)' : '', nameStyle: 'padding: 9px 8px; border-bottom: 1px solid var(--line); ' + (lvl === 'กลุ่ม' ? 'font-weight: 600; color: var(--brand)' : 'padding-left: 24px'),
            diffStyle: NUM + 'font-weight: 500; color: ' + dcol(x - (y || 0)) }); };
          push('กลุ่ม', g, gc, gp);
          var s1 = S.groupBy(rows, sub), s0 = S.groupBy(rowsP, sub);
          Array.from(new Set(Array.from(s1.keys()).concat(Array.from(s0.keys())))).map(function (k) { return [k, s1.get(k) || 0, c.cp ? (s0.get(k) || 0) : null]; })
            .sort(function (a, b) { return b[1] - a[1]; }).forEach(function (r) { push('หน่วยย่อย', r[0], r[1], r[2]); });
        });
        /* ส่วนผสมรายเดือน: น้ำมัน / LPG / อื่น ๆ */
        var mon = S.monthly(function (l) { var g = S.grp(l); return g === 'น้ำมัน' || g === 'LPG' ? g : 'อื่น'; }, ['น้ำมัน', 'LPG', 'อื่น']);
        var ax = niceAxis(Math.max.apply(null, mon.map(function (m) { return m.total; }))), last = S.dayDate(S.MAXDAY);
        var partial = last.getUTCDate() !== new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 0)).getUTCDate();
        var A0 = S.mIdx(c.a), B0 = S.mIdx(c.b);
        var mix = mon.map(function (m, i) {
          var t = m.total || 1, sel = i >= A0 && i <= B0;
          return { lbl: m.label, h: (m.total / ax.top * 100).toFixed(1) + '%', s1: (m.vals[0] / t * 100).toFixed(1) + '%', s2: (m.vals[1] / t * 100).toFixed(1) + '%', s3: (m.vals[2] / t * 100).toFixed(1) + '%',
            op: i === mon.length - 1 && partial ? '0.45' : '1', tip: m.full + ' · น้ำมัน ' + S.mb(m.vals[0]) + ' · LPG ' + S.mb(m.vals[1]) + ' · อื่น ๆ ' + S.mb(m.vals[2]),
            colStyle: 'flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 3px; ' + (sel ? 'background: var(--tint)' : ''),
            lblStyle: 'flex: 1; min-width: 0; text-align: center; font-size: 12px; white-space: nowrap; ' + (sel ? 'color: var(--brand); font-weight: 600' : 'color: var(--muted)') };
        });
        /* ปริมาณและราคาเฉลี่ย (น้ำมัน + LPG) */
        var vq = function (rows) { var m = new Map(); rows.forEach(function (l) { var g = S.grp(l); if ((g !== 'น้ำมัน' && g !== 'LPG') || !(l[6] === 1 || l[6] === 2)) return; var a = m.get(l[3]) || [0, 0]; a[0] += l[5]; a[1] += l[7]; m.set(l[3], a); }); return m; };
        var q1 = vq(c.cur), q0 = vq(c.cmp);
        var vols = Array.from(new Set(Array.from(q1.keys()).concat(Array.from(q0.keys())))).map(function (pi) {
          var p = P[pi], a = q1.get(pi) || [0, 0], b = c.cp ? q0.get(pi) || [0, 0] : null;
          var pr = a[0] ? a[1] / a[0] : null, prp = b && b[0] ? b[1] / b[0] : null;
          return { pi: pi, co: p.co, chip: chip(p.co), name: p.name, grp: p.sub || p.group, unit: p.vol_unit || 'หน่วย', q: a[0], qp: b ? b[0] : null, pr: pr, prp: prp, amt: a[1],
            qty: S.fmt(a[0]), qtyPrev: b ? S.fmt(b[0]) : '–', price: pr == null ? '–' : S.fmt(pr, 2), pricePrev: prp == null ? '–' : S.fmt(prp, 2),
            d: pr != null && prp != null ? (pr >= prp ? '▲ +' : '▼ −') + S.fmt(Math.abs(pr - prp), 2) : '–', dStyle: NUM + 'font-weight: 500; color: ' + (pr != null && prp != null ? dcol(pr - prp) : 'var(--muted)') };
        }).filter(function (v) { return v.q > 0 || (v.qp || 0) > 0; }).sort(function (x, y) { return y.amt - x.amt; });
        /* GP ตาม IV3 */
        var gm = new Map();
        c.cur.forEach(function (l) { var k = S.grp(l) + '|' + sub(l), a = gm.get(k) || { s: 0, cs: 0, cost: 0 }; a.s += l[7]; if (l[8] > 0) { a.cs += l[7]; a.cost += l[8]; } gm.set(k, a); });
        var gps = Array.from(gm).filter(function (x) { return Math.abs(x[1].s) > 1; }).sort(function (a, b) { return b[1].s - a[1].s; }).map(function (x) {
          var k = x[0].split('|'), a = x[1], cov = a.s > 0 ? a.cs / a.s : 0, show = cov >= 0.9, g = a.cs - a.cost;
          return { grp: k[0], name: k[1], s: a.s, g: g, show: show, sales: S.mb(a.s), cov: S.fmt(Math.abs(cov) < 0.005 ? 0 : cov * 100, 0) + '%',
            covBar: 'height: 100%; border-radius: 999px; width: ' + Math.min(100, cov * 100).toFixed(0) + '%; background: ' + (show ? 'var(--up)' : '#C49A76'),
            gp: show ? S.mb(g) : 'ไม่แสดง', gpp: show && a.cs ? S.fmt(g / a.cs * 100, 1) + '%' : '–', gpStyle: NUM + 'font-weight: 500; color: ' + (show ? dcol(g) : 'var(--muted)') };
        });
        return { matrix: matrix, units: units, mix: mix, mixAxis: ax.vals, mixNote: ax.unitTxt + ' · ' + mon[0].full + '–' + mon[mon.length - 1].full + ' · ตามตัวกรองบริษัท/ช่องทาง/สถานี/กลุ่ม (ไม่ขึ้นกับช่วงเวลา)', vols: vols, gps: gps };
      }
    };
  };

  /* ================= 5 · บริษัทและสถานี ================= */
  var Stations = function (Base) {
    return class extends Base {
      __filters() { var F = S.F; return { rows: [[F.period(), F.from(), F.to(), F.cos()], [F.channel(), F.biz(), F.group()]], reset: F.resetSales, note: F.note }; }
      renderVals() {
        var th = this.__theme(), c = S.ctx({ station: true, product: true }), b = this.__calc(c);
        var exp = { rows: function () { S.csv('STAR_สถานีและหน่วยธุรกิจ.csv', ['กลุ่ม', 'บริษัท', 'สถานี/หน่วย', 'สินค้าหลัก', c.label + ' (บาท)', c.cmpLabel + ' (บาท)', 'สัดส่วน', 'วันที่มีรายการ', 'เอกสารล่าสุด'],
          b.rows.filter(function (r) { return r.isRow; }).map(function (r) { return [r.group, r.co, r.name, r.unit, r.c.toFixed(2), r.p == null ? '' : r.p.toFixed(2), r.share, r.days, r.last]; })); } };
        var gpu = this.__gpu(c);
        exp.gpu = function () { S.csv('STAR_กำไรขั้นต้นต่อหน่วย.csv', ['กลุ่ม', 'บริษัท', 'สถานี/หน่วย', 'หน่วยนับ', 'ปริมาณ', 'ราคาขาย/หน่วย', 'ต้นทุน/หน่วย', 'กำไรขั้นต้น/หน่วย', 'ค่ากลางกลุ่ม', 'กำไรขั้นต้นรวม', 'ส่วนต่างถ้าเท่าค่ากลาง', 'ยอดขายที่มีต้นทุน %'],
          gpu.rows.filter(function (r) { return r.isRow; }).map(function (r) { return [r.grp, r.co, r.name, r.vu, r.q.toFixed(0), r.pr.toFixed(3), r.cs.toFixed(3), r.g.toFixed(3), r.med.toFixed(3), r.gpV.toFixed(2), r.potV.toFixed(2), r.covV.toFixed(1)]; })); };
        var stk = this.__stock(c);
        exp.stk = function () { S.csv('STAR_ส่วนต่างสต๊อกตรวจนับ.csv', ['บริษัท', 'สถานี/หน่วย', 'ส่วนเกินจากตรวจนับ (ลิตร)', 'ขายเดือนเดียวกัน (ลิตร)', '% ของปริมาณขาย', 'มูลค่า ณ ต้นทุน', 'ถ้าเป็นยอดขายที่ไม่ได้บันทึก', 'จำนวนเดือน', 'เอกสาร'],
          stk.rows.map(function (r) { return [r.co, r.name, r.q.toFixed(2), r.s.toFixed(2), r.p.toFixed(2), r.v.toFixed(2), r.r.toFixed(2), r.n, r.docs]; })); };
        return Object.assign(b, th, { exp: exp, gpu: gpu, stk: stk, str: strat('Stations'), pt: stamp() });
      }
      /* ใบปรับปรุงสต๊อกจากการตรวจนับสิ้นเดือน (data/stock.json) เทียบปริมาณขายเดือนเดียวกัน · ใช้เดือนที่วันสิ้นเดือนอยู่ในช่วงที่เลือก ถ้าไม่มีใช้ทั้งปี */
      __stock(c) {
        var A = ((S.data.stock || {}).adj || []).filter(function (x) { return S.S.cos.indexOf(x[0]) >= 0; });
        var endOf = function (ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7); return S.dayOf(new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)); };
        var inP = A.filter(function (x) { var e = endOf(x[2]); return e >= c.a && e <= c.b; }), ytd = !inP.length; if (ytd) inP = A;
        var uix = new Map(); S.U.forEach(function (u, i) { uix.set(u.company + '|' + u.dept_code, i); });
        var months = new Set(inP.map(function (x) { return x[2]; })), sold = new Map();
        S.L.forEach(function (l) { var p = S.P[l[3]]; if (!p.include || !p.vol_unit || l[5] <= 0) return; var ym = S.iso(l[0]).slice(0, 7); if (!months.has(ym)) return;
          var k = l[2] + '|' + ym, r = sold.get(k) || [0, 0, 0]; r[0] += l[5]; r[1] += l[7]; r[2] += l[8] || 0; sold.set(k, r); });
        var by = new Map();
        inP.forEach(function (x) { var ui = uix.get(x[0] + '|' + x[1]); if (ui == null) return; var sv = sold.get(ui + '|' + x[2]) || [0, 0, 0], r = by.get(ui) || { ui: ui, q: 0, s: 0, v: 0, r: 0, n: new Set(), docs: [] };
          r.q += x[3]; r.s += sv[0]; if (sv[0]) { r.v += x[3] * sv[2] / sv[0]; r.r += x[3] * sv[1] / sv[0]; } r.n.add(x[2]); r.docs.push(x[4]); by.set(ui, r); });
        var rows = Array.from(by.values()).map(function (r) { r.p = r.s ? r.q / r.s * 100 : 0; return r; }).sort(function (a, b) { return b.p - a.p; });
        var mx = Math.max.apply(null, rows.map(function (r) { return r.p; }).concat([0.01]));
        var lpg = rows.filter(function (r) { return /LPG/.test(S.U[r.ui].business_group); }), oil = rows.filter(function (r) { return /น้ำมัน/.test(S.U[r.ui].business_group); });
        var sm = function (rs, k) { return rs.reduce(function (t, r) { return t + r[k]; }, 0); };
        var pct = function (rs) { var s = sm(rs, 's'); return s ? sm(rs, 'q') / s * 100 : 0; };
        var ml = Array.from(months).sort(), ymT = function (x) { return S.thMonth(+x.slice(0, 4), +x.slice(5, 7) - 1); };
        var lbl = ytd ? (ml.length ? ymT(ml[0]) + '–' + ymT(ml[ml.length - 1]) : '') + ' (ช่วงที่เลือกยังไม่มีการตรวจนับสิ้นเดือน จึงแสดงทุกเดือนที่มี)' : c.label;
        var minus = inP.filter(function (x) { return x[3] < 0; }), lp = lpg.map(function (r) { return r.p; }).sort(function (a, b) { return a - b; });
        return { note: lbl + ' · ' + (minus.length ? 'ปรับเพิ่ม ' + (inP.length - minus.length) + ' ใบ ปรับลด ' + minus.length + ' ใบ' : 'ทั้ง ' + inP.length + ' ใบเป็นการปรับเพิ่ม (นับได้มากกว่าในบัญชี) ไม่พบใบปรับลด') + ' · ข้อมูลจากใบปรับปรุงสต๊อกใน TRCloud',
          kpis: [{ label: 'LPG ส่วนเกินจากตรวจนับ', value: S.fmt(pct(lpg), 2) + '%', sub: S.fmt(sm(lpg, 'q')) + ' ลิตร · ' + S.mb(sm(lpg, 'v')) + ' บาท ณ ต้นทุน' },
            { label: 'น้ำมัน ส่วนเกินจากตรวจนับ', value: S.fmt(pct(oil), 2) + '%', sub: S.fmt(sm(oil, 'q')) + ' ลิตร · ' + S.mb(sm(oil, 'v')) + ' บาท ณ ต้นทุน' },
            { label: 'ถ้าส่วนเกิน LPG เป็นยอดขายที่ไม่ได้บันทึก', value: S.mb(sm(lpg, 'r')), sub: 'บาท ก่อน VAT · คิดที่ราคาขายเฉลี่ยของสถานีเดือนนั้น' }],
          rows: rows.map(function (r) { var u = S.U[r.ui], hi = /LPG/.test(u.business_group) ? r.p > 3 : r.p > 0.5;
            return { co: u.company, chip: chip(u.company), name: S.unitLabel(u), q: r.q, s: r.s, p: r.p, v: r.v, r: r.r, n: r.n.size, docs: r.docs.join(' '),
              qty: S.fmt(r.q) + ' ล.', sold: S.fmt(r.s) + ' ล.', pct: S.fmt(r.p, 2) + '%', val: S.fmt(r.v), rev: S.fmt(r.r),
              bar: 'display: block; height: 100%; border-radius: 999px; width: ' + (r.p / mx * 100).toFixed(0) + '%; background: ' + (hi ? 'var(--down)' : 'var(--sand)') }; }),
          foot: (lp.length ? 'ส่วนต่าง LPG รายสถานีในช่วงนี้อยู่ระหว่าง ' + S.fmt(lp[0], 2) + '% ถึง ' + S.fmt(lp[lp.length - 1], 2) + '% ของปริมาณขาย (ปกติควรใกล้ศูนย์ หรือขาดเล็กน้อย) — ' : '') + 'สาเหตุที่เป็นไปได้: ① ปริมาณรับเข้าตามใบส่งของ (แปลง กก.→ลิตร) ต่ำกว่าปริมาณจริง ② มิเตอร์หัวจ่ายหรือ POS บันทึกขายไม่ครบ ③ วิธีวัดสต๊อกในถัง · ควรให้ฝ่ายปฏิบัติการเทียบมิเตอร์หัวจ่ายกับยอด POS และตรวจอัตราแปลงหน่วยของผู้ค้า' };
      }
      /* กำไรขั้นต้นต่อหน่วย (บาท/ลิตร หรือ บาท/กก.) จากคอลัมน์ต้นทุนใน IV3 · เฉพาะสินค้าที่มีหน่วยปริมาณ · เทียบค่ากลางของสถานีประเภทเดียวกัน */
      __gpu(c) {
        var m = new Map(), miss = new Map();
        c.cur.forEach(function (l) { var p = S.P[l[3]]; if (!p.vol_unit) { if (!l[8] && Math.abs(l[7]) > 0) { var u = S.U[l[2]]; if (/Amazon|NGV|7-Eleven/.test(u.unit_name)) miss.set(u.unit_name, (miss.get(u.unit_name) || 0) + l[7]); } return; }
          var k = l[2] + '|' + p.vol_unit, r = m.get(k) || { ui: l[2], vu: p.vol_unit, q: 0, a: 0, cst: 0, all: 0 }; r.all += l[7];
          if (l[5] > 0 && l[8] > 0) { r.q += l[5]; r.a += l[7]; r.cst += l[8]; } m.set(k, r); });
        var kind = function (u, vu) { return u.unit_name === 'ค้าส่ง LPG' ? 'ค้าส่ง LPG' : (u.business_group || 'อื่น ๆ') + ' · ' + (u.brand || '') + ' (บาท/' + vu + ')'; };
        var rs = Array.from(m.values()).filter(function (r) { return r.q > 0; }).map(function (r) { var u = S.U[r.ui]; r.u = u; r.k = kind(u, r.vu); r.g = (r.a - r.cst) / r.q; r.pr = r.a / r.q; r.cs = r.cst / r.q; r.cov = r.all ? r.a / r.all * 100 : 0; return r; });
        var med = new Map(); Array.from(new Set(rs.map(function (r) { return r.k; }))).forEach(function (k) { var v = rs.filter(function (r) { return r.k === k; }).map(function (r) { return r.g; }).sort(function (a, b) { return a - b; }); med.set(k, v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2); });
        var mx = Math.max.apply(null, rs.map(function (r) { return r.g; }).concat([0.01])), rows = [], potT = 0;
        var order = function (k) { return /^น้ำมัน/.test(k) ? 0 : /^LPG/.test(k) ? 1 : /ค้าส่ง/.test(k) ? 2 : 3; };
        Array.from(med.keys()).sort(function (a, b) { return order(a) - order(b) || a.localeCompare(b); }).forEach(function (k) {
          var grp = rs.filter(function (r) { return r.k === k; }).sort(function (a, b) { return b.g - a.g; }), md = med.get(k);
          rows.push({ isGroup: true, isRow: false, name: k + (grp.length > 1 ? ' · ค่ากลาง ' + S.fmt(md, 2) : '') });
          grp.forEach(function (r) { var d = r.g - md, pot = grp.length > 1 && d < -0.005 ? -d * r.q : 0; potT += pot;
            rows.push({ isGroup: false, isRow: true, grp: k, co: r.u.company, chip: chip(r.u.company), name: S.unitLabel(r.u), vu: r.vu, q: r.q, pr: r.pr, cs: r.cs, g: r.g, med: md, gpV: r.a - r.cst, potV: pot, covV: r.cov,
              qty: S.fmt(r.q) + ' ' + r.vu, price: S.fmt(r.pr, 2), cost: S.fmt(r.cs, 2), gpu: S.fmt(r.g, 2), gp: S.fmt(r.a - r.cst), cov: r.cov < 95 ? 'ยอดที่มีต้นทุน ' + S.fmt(r.cov, 0) + '% ของยอดขายสินค้านี้' : '',
              d: grp.length > 1 ? (Math.abs(d) < 0.005 ? '0.00' : (d > 0 ? '+' : '−') + S.fmt(Math.abs(d), 2)) : '–', dStyle: grp.length < 2 ? 'color: var(--muted)' : d < -0.3 ? 'color: var(--down); font-weight: 600' : d < 0 ? 'color: #B45309' : 'color: var(--up)',
              pot: pot ? '+' + S.mb(pot) : '–', potStyle: pot ? 'color: var(--sandtx); font-weight: 500' : 'color: var(--muted)',
              bar: 'display: block; height: 100%; border-radius: 999px; width: ' + Math.max(0, r.g / mx * 100).toFixed(0) + '%; background: ' + (d < -0.3 && grp.length > 1 ? 'var(--down)' : 'var(--sand)') }); });
        });
        return { rows: rows,
          note: c.label + ' · กำไรขั้นต้น = ยอดขายก่อน VAT − ต้นทุนในใบขาย IV3 ÷ ปริมาณ · ค่ากลาง = มัธยฐานของสถานีประเภทเดียวกัน' + (potT ? ' · ถ้าสถานีที่ต่ำกว่าค่ากลางขยับขึ้นมาเท่าค่ากลาง กำไรขั้นต้นเพิ่ม ' + S.mb(potT) + ' บาท' : ''),
          missing: miss.size ? 'ไม่มีต้นทุนในใบขาย จึงคำนวณกำไรไม่ได้: ' + Array.from(miss).map(function (x) { return x[0] + ' ' + S.mb(x[1]); }).join(' · ') + ' — ต้องให้บัญชีบันทึกต้นทุนขายของหน่วยเหล่านี้' : '' };
      }
      __calc(c) {
        var self = this, st = this.state || {};
        var byU = S.groupBy(c.cur, function (l) { return l[2]; }), byUp = S.groupBy(c.cmp, function (l) { return l[2]; });
        var subOf = new Map(); c.cur.concat(c.cmp).forEach(function (l) { var m = subOf.get(l[2]) || new Map(), k = S.P[l[3]].sub || S.P[l[3]].group; m.set(k, (m.get(k) || 0) + Math.abs(l[7])); subOf.set(l[2], m); });
        var days = Math.min(c.b, S.MAXDAY) - c.a + 1, maxShare = 0;
        var units = Array.from(new Set(Array.from(byU.keys()).concat(Array.from(byUp.keys())))).map(function (ui) {
          var u = S.U[ui], cv = byU.get(ui) || 0, pv = c.cp ? (byUp.get(ui) || 0) : null, sh = c.tc ? cv / c.tc * 100 : 0; maxShare = Math.max(maxShare, sh);
          var subs = Array.from(subOf.get(ui) || []).sort(function (a, b) { return b[1] - a[1]; });
          return { ui: ui, u: u, g: u.business_group || 'อื่น ๆ / สำนักงาน', c: cv, p: pv, sh: sh, main: subs.length ? subs[0][0] : '', have: S.unitDaysIn(ui, c.a, Math.min(c.b, S.MAXDAY)) };
        }).filter(function (r) { return Math.abs(r.c) > 0.5 || Math.abs(r.p || 0) > 0.5; });
        var order = ['น้ำมัน', 'LPG', 'NGV', 'Non-Oil'];
        var groups = Array.from(new Set(units.map(function (r) { return r.g; }))).sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); });
        /* ยังไม่เลือกสถานี (หรือสถานีที่เลือกไม่อยู่ในตัวกรอง) → แผงขวาแสดงผลรวมของทุกหน่วยในตัวกรอง · กดแถวเดิมซ้ำ = กลับไปดูผลรวม */
        var selUi = st.sel != null && units.some(function (r) { return r.ui === st.sel; }) ? st.sel : null;
        var rows = [], selected = null;
        groups.forEach(function (g) {
          rows.push({ isGroup: true, isRow: false, name: g });
          units.filter(function (r) { return r.g === g; }).sort(function (a, b) { return b.c - a.c; }).forEach(function (r) {
            var on = r.ui === selUi, full = r.have >= days || /NGV|สำนักงาน|ค่าเช่า|7-Eleven/.test(r.u.station_name + r.main);
            var row = { isGroup: false, isRow: true, ui: r.ui, co: r.u.company, name: S.unitLabel(r.u), unit: r.main, c: r.c, p: r.p, cur: S.mb(r.c), prev: r.p == null ? '–' : S.mb(r.p), diff: S.diffTxt(r.c, r.p),
              share: S.fmt(r.sh, 1) + '%', days: r.have + '/' + days, last: S.unitLast[r.ui] >= 0 ? S.iso(S.unitLast[r.ui]) : '–', group: g, mapping: g === 'NGV', chip: chip(r.u.company), pressed: String(on),
              pick: function () { self.setState({ sel: on ? null : r.ui }); }, trStyle: on ? 'background: var(--tint)' : '',
              diffStyle: NUM + 'font-weight: 500; color: ' + dcol(r.c - (r.p || 0)),
              bar: 'height: 100%; border-radius: 999px; width: ' + (maxShare ? r.sh / maxShare * 100 : 0).toFixed(0) + '%; background: ' + (S.CO_COLOR[r.u.company] || 'var(--sand)'),
              daysStyle: "font-family: 'Outfit', sans-serif; " + (full ? 'color: var(--muted)' : 'color: var(--sandtx); font-weight: 600') };
            if (on) selected = row; rows.push(row);
          });
        });
        var sel;
        if (selected) {
          sel = Object.assign({}, selected, { head: 'สถานีที่เลือก', isOne: true, sub: selected.unit + ' · ' + selected.group, shareLbl: 'สัดส่วนในตัวกรอง', daysLbl: 'วันที่มีรายการ',
            clear: function () { self.setState({ sel: null }); } });
        } else {
          var tc = units.reduce(function (t, r) { return t + r.c; }, 0), tp = c.cp ? units.reduce(function (t, r) { return t + (r.p || 0); }, 0) : null;
          var lastAll = units.reduce(function (m, r) { return Math.max(m, S.unitLast[r.ui] == null ? -1 : S.unitLast[r.ui]); }, -1);
          var fullN = units.filter(function (r) { return !S.unitGaps(r.ui, c.a, c.b).length; }).length;
          var nCo = Array.from(new Set(units.map(function (r) { return r.u.company; })));
          sel = { head: 'ภาพรวมตามตัวกรอง', isOne: false, co: 'รวม', chip: chip(''), name: units.length ? 'ทุกสถานีและหน่วยธุรกิจ' : 'ไม่มีข้อมูลในตัวกรอง',
            sub: units.length ? units.length + ' หน่วย · ' + nCo.join(' · ') + ' · ' + groups.join(' / ') + ' · กดแถวในตารางเพื่อดูรายสถานี' : '',
            cur: units.length ? S.mb(tc) : '–', prev: tp == null ? '–' : S.mb(tp), diff: tp == null ? '' : S.diffTxt(tc, tp), diffStyle: NUM + 'font-weight: 500; color: ' + dcol(tc - (tp || 0)),
            shareLbl: 'หน่วยที่เอกสารไม่ขาดวัน', share: units.length ? fullN + '/' + units.length + ' หน่วย' : '–',
            daysLbl: 'จำนวนวันในช่วง', days: days + ' วัน', last: lastAll >= 0 ? S.iso(lastAll) : '–', mapping: false, clear: function () {} };
        }
        sel.curLbl = c.label; sel.prevLbl = c.cmpLabel;
        var inSel = selected ? function (l) { return l[2] === selUi; } : function () { return true; };
        /* กราฟรายวัน */
        var n = Math.max(1, Math.min(c.b, S.MAXDAY) - c.a + 1), d1 = new Array(n).fill(0), d0 = new Array(n).fill(0), has = new Array(n).fill(false);
        if (units.length) {
          c.cur.forEach(function (l) { if (inSel(l)) { d1[l[0] - c.a] += l[7]; has[l[0] - c.a] = true; } });
          if (c.cp) c.cmp.forEach(function (l) { if (inSel(l) && l[0] - c.cp[0] < n) d0[l[0] - c.cp[0]] += l[7]; });
        }
        var mx = Math.max.apply(null, d1.concat(d0).concat([1])), X = function (i) { return n === 1 ? 150 : (i / (n - 1) * 296 + 2).toFixed(1); }, Y = function (v) { return (116 - Math.max(0, v) / mx * 108).toFixed(1); };
        sel.pts = d1.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ');
        sel.ptsPrev = c.cp ? d0.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ') : '';
        var gaps = selected ? S.unitGaps(selUi, c.a, c.b) : [];   /* ผลรวม: ไม่แสดงจุดวันที่ขาด เพราะแต่ละหน่วยขาดคนละวัน — ดูรายหน่วยได้ในคอลัมน์ "วันที่มีรายการ" */
        sel.miss = gaps.map(function (d) { var x = +X(d - c.a); return 'M' + (x - 2.5) + ',114 a2.5,2.5 0 1,0 5,0 a2.5,2.5 0 1,0 -5,0'; }).join(' ');
        sel.grid = 'M0,116 H300 M0,62 H300 M0,8 H300';
        sel.d0 = S.thDate(c.a); sel.d1 = S.thDate(Math.min(c.b, S.MAXDAY));
        sel.legend = 'สูงสุด ' + S.mb(mx) + '/วัน · ทึบ = ช่วงที่เลือก · ประ = ช่วงเทียบ' + (gaps.length ? ' · จุดส้ม = ไม่พบรายการ ' + gaps.length + ' วัน' : '');
        sel.chartLbl = 'ยอดขายรายวัน ' + (selected ? sel.name : 'รวมทุกหน่วยในตัวกรอง');
        return { rows: rows, sel: sel };
      }
    };
  };

  /* ================= 6 · ลูกค้าค้าส่ง ================= */
  var WS_ST = { 'เพิ่มขึ้น': ['var(--upbg)', 'var(--up)'], 'ลดลง': ['#FDF1D3', '#7A5300'], 'คงที่': ['var(--tint)', 'var(--muted)'], 'ลูกค้าใหม่': ['#E6E8F1', '#3E4A7C'], 'กลับมาซื้อ': ['#E6E8F1', '#3E4A7C'],
    'หยุดซื้อ': ['var(--downbg)', 'var(--down)'], 'หยุดซื้อนานแล้ว': ['var(--tint)', 'var(--muted)'] };
  var Wholesale = function (Base) {
    return class extends Base {
      __filters() {
        var F = S.F, SS = S.S;
        return { rows: [[F.period(), F.from(), F.to(),
          { label: 'สถานะลูกค้า', options: function () { return [['', 'ทุกสถานะ']].concat(Object.keys(WS_ST).map(function (k) { return [k, k]; })); }, get: function () { return SS.wsStatus; }, set: function (v) { SS.wsStatus = v; } },
          { type: 'text', label: 'ค้นหาลูกค้า', placeholder: 'ชื่อหรือรหัสลูกค้า', get: function () { return SS.wsSearch; }, set: function (v) { SS.wsSearch = v; } }]],
          reset: function () { var d = S.defaults(); SS.preset = d.preset; SS.wsStatus = ''; SS.wsSearch = ''; }, note: F.note };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, b = this.__calc();
        var cnt = { a: (b.tc / 1e6 * p).toFixed(2), b: S.fmt(b.kg * p), c: String(Math.round(b.nCust * p)) };
        var exp = {
          months: function () { S.csv('STAR_ค้าส่งรายเดือน.csv', ['เดือน', 'กก.', 'บาท (ไม่รวม VAT)', 'บาท/กก.', 'จำนวนลูกค้า'], b.months.map(function (m) { return [m.lbl, m.kgv.toFixed(2), m.amt.toFixed(2), m.ppkv == null ? '' : m.ppkv.toFixed(4), m.nc]; })); },
          customers: function () { S.csv('STAR_ลูกค้าค้าส่ง.csv', ['ลูกค้า', 'รหัส', 'สถานะ', b.label + ' (บาท)', b.cmpLabel + ' (บาท)', 'กก.', 'บาท/กก.', 'ซื้อครั้งล่าสุด', 'เดือนที่ซื้อ'], b.customers.map(function (c) { return [c.name, c.code, c.status, c.c.toFixed(2), c.p.toFixed(2), c.kgv.toFixed(2), c.ppkv == null ? '' : c.ppkv.toFixed(4), c.lastIso, c.span]; })); }
        };
        return Object.assign(b, th, { cnt: cnt, exp: exp, str: strat('Wholesale'), pt: stamp() });
      }
      __calc() {
        S.applyPreset();
        var SS = S.S, a = SS.from, bb = SS.to, cp = S.comparePeriod(a, bb), P = S.P, K = S.K, L = S.L;
        var ws = []; for (var i = 0; i < L.length; i++) { var l = L[i]; if (l[14] === 1 && P[l[3]].include) ws.push(l); }
        var nameOf = function (l) { return K[l[10]][1] || K[l[10]][0]; };
        var kgOf = function (l) { return (l[6] === 1 || l[6] === 2) && /กก|kg/i.test(P[l[3]].vol_unit || 'กก.') ? l[5] : 0; };
        /* ลูกค้า (รวมรหัสที่ชื่อเดียวกัน) */
        var C = new Map();
        ws.forEach(function (l) {
          var n = nameOf(l), c = C.get(n) || { name: n, codes: new Set(), c: 0, p: 0, kg: 0, kgp: 0, months: new Set(), first: 1e9, last: -1, byM: {} };
          c.codes.add(K[l[10]][0]); c.first = Math.min(c.first, l[0]); c.last = Math.max(c.last, l[0]);
          var m = S.mIdx(l[0]); c.months.add(m); c.byM[m] = (c.byM[m] || 0) + l[7];
          if (l[0] >= a && l[0] <= bb) { c.c += l[7]; c.kg += kgOf(l); }
          if (cp && l[0] >= cp[0] && l[0] <= cp[1]) { c.p += l[7]; c.kgp += kgOf(l); }
          C.set(n, c);
        });
        var status = function (c) {
          if (c.c > 0 && c.p <= 0 && c.first >= (cp ? cp[0] : a)) return 'ลูกค้าใหม่';
          if (c.c <= 0 && c.p > 0) return 'หยุดซื้อ';
          if (c.c <= 0 && c.p <= 0) return 'หยุดซื้อนานแล้ว';
          if (c.c > 0 && c.p <= 0) return 'กลับมาซื้อ';
          var d = c.c - c.p;
          if (c.p > 0 && Math.abs(d) >= 50000 && Math.abs(d / c.p) >= 0.1) return d > 0 ? 'เพิ่มขึ้น' : 'ลดลง';
          return 'คงที่';
        };
        var all = Array.from(C.values()).map(function (c) { c.status = status(c); return c; });
        var q = (SS.wsSearch || '').trim().toLowerCase();
        var shown = all.filter(function (c) { return (!SS.wsStatus || c.status === SS.wsStatus) && (!q || c.name.toLowerCase().indexOf(q) >= 0 || Array.from(c.codes).join(' ').toLowerCase().indexOf(q) >= 0); });
        var shownSet = new Set(shown.map(function (c) { return c.name; }));
        var sumF = function (f) { return shown.reduce(function (s, c) { return s + f(c); }, 0); };
        var tc = sumF(function (c) { return c.c; }), tp = cp ? sumF(function (c) { return c.p; }) : null, kg = sumF(function (c) { return c.kg; }), kgp = sumF(function (c) { return c.kgp; });
        var ppk = kg ? tc / kg : null, ppkp = kgp ? tp / kgp : null;
        var nCust = shown.filter(function (c) { return c.c > 0; }).length, nCustP = shown.filter(function (c) { return c.p > 0; }).length, nYear = shown.length;
        /* ผู้ที่หยุดซื้อ: เฉลี่ย 3 เดือนก่อนเดือนที่ซื้อครั้งสุดท้าย */
        var lostAll = shown.filter(function (c) { return c.status === 'หยุดซื้อ' || c.status === 'หยุดซื้อนานแล้ว'; }).map(function (c) {
          var lm = S.mIdx(c.last), m0 = S.mIdx(0), xs = [lm - 3, lm - 2, lm - 1].filter(function (m) { return m >= m0; }).map(function (m) { return c.byM[m] || 0; });
          c.avg = xs.length ? xs.reduce(function (s, v) { return s + v; }, 0) / xs.length : (c.byM[lm] || 0); return c;
        }).sort(function (x, y) { return y.avg - x.avg; });
        var newN = shown.filter(function (c) { return c.status === 'ลูกค้าใหม่'; }).length;
        var label = S.rangeLabel(a, bb), cmpLabel = cp ? S.rangeLabel(cp[0], cp[1]) : 'ไม่มี';
        var k = {
          aD: S.diffTxt(tc, tp), aSt: "font-family: 'Outfit', sans-serif; font-size: 14px; font-weight: 500; color: " + (tc >= (tp || 0) ? '#9FE0A8' : '#FFB4A8'),
          bD: cp ? (kg >= kgp ? '▲ +' : '▼ −') + S.fmt(Math.abs(kg - kgp)) + ' กก.' + (kgp ? ' (' + S.pct(kg, kgp) + ')' : '') : '', bSt: NUM + 'font-weight: 500; color: ' + dcol(kg - kgp),
          bP: '· ' + (ppk == null ? '–' : S.fmt(ppk, 2)) + ' บาท/กก.' + (ppkp != null ? ' (เดิม ' + S.fmt(ppkp, 2) + ')' : ''),
          cNote: 'ช่วงเทียบ ' + nCustP + ' ราย · ตั้งแต่ ' + S.thDate(0) + ' รวม ' + nYear + ' ราย', lostN: lostAll.length, newN: newN,
          lostAvg: lostAll.length ? 'เคยซื้อเฉลี่ยรวม ~' + S.mb(lostAll.reduce(function (s, c) { return s + c.avg; }, 0)) + ' บาท/เดือน' : 'ไม่มีลูกค้าหยุดซื้อในตัวกรอง'
        };
        /* รายเดือน */
        var win = S.mWin(), nM = win.length, MM = [];
        for (var m = 0; m < nM; m++) MM.push({ kgv: 0, amt: 0, cust: new Set() });
        ws.forEach(function (l) { if (!shownSet.has(nameOf(l))) return; var mm = MM[S.mIdx(l[0])]; if (!mm) return; mm.kgv += kgOf(l); mm.amt += l[7]; if (l[7] > 0) mm.cust.add(nameOf(l)); });
        var mxKg = Math.max.apply(null, MM.map(function (x) { return x.kgv; }).concat([1]));
        var e = Math.pow(10, Math.floor(Math.log10(mxKg / 4))), step = [1, 2, 2.5, 5, 10].map(function (x) { return x * e; }).find(function (s) { return s * 4 >= mxKg; }), topKg = step * 4;
        var A0 = S.mIdx(a), B0 = S.mIdx(bb);
        var months = MM.map(function (x, i) {
          var none = x.kgv <= 0, sel = i >= A0 && i <= B0, pp = x.kgv ? x.amt / x.kgv : null;
          return { lbl: win[i].label, kgv: x.kgv, amt: x.amt, ppkv: pp, nc: x.cust.size, price: pp == null ? '–' : S.fmt(pp, 2), cust: none ? 'ยังไม่มี' : x.cust.size + ' ราย', kg: none ? '' : S.fmt(x.kgv / 1000),
            tip: win[i].full + ' · ' + (none ? 'ไม่มีรายการ' : S.fmt(x.kgv) + ' กก. · ' + S.fmt(pp, 2) + ' บาท/กก. · ' + x.cust.size + ' ราย'),
            colStyle: 'flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; padding: 0 3px; ' + (sel ? 'background: var(--tint)' : ''),
            barStyle: none ? 'height: 6px; width: 6px; border-radius: 50%; background: #E07A2E; align-self: center' : 'height: ' + (x.kgv / topKg * 100).toFixed(1) + '%; background: ' + (sel ? 'var(--hero)' : '#C49A76') + '; border-radius: 3px 3px 0 0',
            lblStyle: 'font-size: 12px; ' + (sel ? 'color: var(--brand); font-weight: 600' : 'color: var(--muted)') };
        });
        var mAxis = [4, 3, 2, 1, 0].map(function (i) { return { v: S.fmt(step * i / 1000) }; });
        var noneM = months.filter(function (x) { return !x.kgv; }).map(function (x) { return x.lbl; });
        /* ผลต่าง = ปริมาณ + ราคา */
        var pvq = { title: 'ไม่มีช่วงเปรียบเทียบ', v: '–', p: '–', vSt: '', pSt: '', vBar: 'flex: 1; background: var(--tint); border-radius: 999px', pBar: 'display: none', note: '' };
        if (cp && kg && kgp) {
          var vol = (kg - kgp) * ppkp, prc = (ppk - ppkp) * kg;
          pvq = { title: 'ผลต่าง ' + S.sgn(tc - tp) + S.fmt(Math.abs(tc - tp)) + ' บาท มาจาก', v: S.sgn(vol) + S.fmt(Math.abs(vol)), p: S.sgn(prc) + S.fmt(Math.abs(prc)),
            vSt: "font-family: 'Outfit', sans-serif; font-weight: 500; color: " + dcol(vol), pSt: "font-family: 'Outfit', sans-serif; font-weight: 500; color: " + dcol(prc),
            vBar: 'flex: ' + Math.max(1, Math.abs(vol)).toFixed(0) + '; background: ' + dcol(vol) + '; border-radius: 999px', pBar: 'flex: ' + Math.max(1, Math.abs(prc)).toFixed(0) + '; background: ' + (prc >= 0 ? '#9FD9B2' : '#F0A79E') + '; border-radius: 999px',
            note: Math.abs(vol) >= Math.abs(prc) ? 'ผลต่างส่วนใหญ่มาจากปริมาณ ไม่ใช่ราคา' : 'ผลต่างส่วนใหญ่มาจากราคา ไม่ใช่ปริมาณ' };
        }
        var lost = lostAll.slice(0, 6).map(function (c) { return { name: c.name, last: S.thDate(c.last), avg: S.mb(c.avg) }; });
        var dn = shown.filter(function (c) { return c.status === 'ลดลง'; }).sort(function (x, y) { return (x.c - x.p) - (y.c - y.p); });
        var upc = shown.filter(function (c) { return c.status === 'เพิ่มขึ้น'; }).sort(function (x, y) { return (y.c - y.p) - (x.c - x.p); });
        var moves = dn.slice(0, 5).concat(upc.slice(0, 3)).map(function (c) { return { name: c.name, val: S.diffTxt(c.c, c.p), style: NUM + 'font-size: 13px; font-weight: 500; white-space: nowrap; color: ' + dcol(c.c - c.p) }; });
        var mn = S.TH_M;
        var order = { 'เพิ่มขึ้น': 1, 'ลดลง': 2, 'คงที่': 3, 'กลับมาซื้อ': 0.5, 'ลูกค้าใหม่': 0, 'หยุดซื้อ': 4, 'หยุดซื้อนานแล้ว': 5 };
        var customers = shown.slice().sort(function (x, y) { return (order[x.status] - order[y.status]) || (y.c - x.c) || (y.last - x.last); }).map(function (c) {
          var st = WS_ST[c.status], strip = [];
          for (var m = 0; m < nM; m++) strip.push('width: 12px; height: 14px; border-radius: 2px; background: ' + (c.months.has(m) ? (m >= A0 && m <= B0 ? 'var(--hero)' : '#C49A76') : 'var(--tint)'));
          var ms = Array.from(c.months).sort(function (x, y) { return x - y; });
          return { name: c.name, code: Array.from(c.codes).join(', '), status: c.status, c: c.c, p: c.p, kgv: c.kg, ppkv: c.kg ? c.c / c.kg : null, lastIso: S.iso(c.last),
            cur: c.c ? S.mb(c.c) : '–', prev: cp ? (c.p ? S.mb(c.p) : '–') : '–', diff: cp ? S.diffTxt(c.c, c.p) : '–', kg: c.kg ? S.fmt(c.kg) : '–', ppk: c.kg ? S.fmt(c.c / c.kg, 2) : '–',
            stStyle: 'font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; white-space: nowrap; background: ' + st[0] + '; color: ' + st[1],
            diffStyle: NUM + 'font-weight: 500; white-space: nowrap; color: ' + (c.c === c.p ? '#8C7B80' : dcol(c.c - c.p)), strip: strip,
            span: ms.length + ' เดือน · ล่าสุด ' + S.thMonth(S.dayDate(c.last).getUTCFullYear(), S.dayDate(c.last).getUTCMonth()) };
        });
        return { tc: tc, kg: kg, nCust: nCust, k: k, months: months, mAxis: mAxis, mNote: 'พันกิโลกรัม · ตัวเลขใต้แท่ง = บาท/กก. · ' + win[0].full + '–' + win[nM - 1].full + ' (ไม่ขึ้นกับช่วงเวลา)',
          mNote2: 'แถวล่างสุด = จำนวนลูกค้าที่ซื้อในเดือน' + (noneM.length ? ' · ' + noneM.join(', ') + ' ยังไม่มีรายการค้าส่ง (จุดส้ม — ไม่ใช่ยอดศูนย์ที่ยืนยันแล้ว)' : ''),
          pv: pvq, lost: lost, lostTitle: 'ลูกค้าหยุดซื้อ ' + lostAll.length + ' ราย' + (lostAll.length > lost.length ? ' (แสดง ' + lost.length + ' รายที่เคยซื้อมากสุด)' : ''),
          moves: moves, movesTitle: 'ซื้อลดลง ' + dn.length + ' ราย · เพิ่มขึ้น ' + upc.length + ' ราย', newNote: newN ? 'ลูกค้าใหม่ในช่วงนี้ ' + newN + ' ราย' : 'ไม่มีลูกค้าใหม่ในช่วงนี้',
          customers: customers, custNote: 'แถบ = เดือนที่มีการซื้อจริง · สีเข้ม = เดือนในช่วงที่เลือก · แสดง ' + shown.length + ' จาก ' + all.length + ' รายที่เคยซื้อตั้งแต่ ' + S.thDate(0),
          stripHead: 'เดือนที่ซื้อ ' + win[0].full + '–' + win[nM - 1].full, label: label, cmpLabel: cmpLabel };
      }
    };
  };

  /* ================= 2 · กำไรรายสถานี — data/station_pl.json จากงบกำไรขาดทุนแยกแผนกของ TRCloud (scripts/build_station_pl.py) =================
     กำไรขั้นต้น = รายได้ − COGS · กำไรส่วนเกิน = กำไรขั้นต้น − ค่าใช้จ่ายขายและบริหารของแผนกนั้น (ก่อนค่าเสื่อม ดอกเบี้ย ภาษี)
     ผลรวมทุกแผนก = EBITDA ในหน้าการเงินทุกบริษัททุกเดือน (สคริปต์หยุดถ้าไม่ตรง) */
  var KIND = { oil: 'น้ำมัน · บาท/ลิตร', lpg: 'LPG ค้าปลีก · บาท/ลิตร', ws: 'LPG ค้าส่ง · บาท/กก.', ngv: 'NGV · ค่าบริหารสถานี', nonoil: 'Non-Oil', none: 'ไม่ได้ดำเนินการเอง · ให้เช่าต่อ/ปิด', hq: 'ส่วนกลาง' };
  var KIND_F = { oil: 'สถานีน้ำมัน', lpg: 'สถานี LPG ค้าปลีก', ws: 'LPG ค้าส่ง', ngv: 'สถานี NGV', nonoil: 'Café Amazon / 7-Eleven', none: 'สาขาที่ไม่ได้ดำเนินการเอง', hq: 'ส่วนกลาง / ไม่ระบุสถานี' };
  var plRows = function () { return ((S.data.station_pl || {}).rows || []); };
  var mLabel = function (ym) { var a = ym.split('-'); return S.TH_M[+a[1] - 1] + ' ' + (+a[0] + 543); };
  var Profit = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, D = S.data.station_pl || { months: [], flags: {} }, months = D.months.slice().reverse();
        return { rows: [[
          { label: 'เดือน', options: function () { return months.map(function (m, i) { return [m, mLabel(m) + (i === 0 ? ' (ล่าสุด)' : '') + (D.flags[m] ? ' · เบื้องต้น' : '')]; }); }, get: function () { return SS.plMonth || months[0]; }, set: function (v) { SS.plMonth = v; } },
          { label: 'บริษัท', options: function () { return [['', 'STG + STP + TWP'], ['STG', 'STG'], ['STP', 'STP'], ['TWP', 'TWP']]; }, get: function () { return SS.plCo; }, set: function (v) { SS.plCo = v; } },
          { label: 'ประเภทหน่วย', options: function () { return [['', 'ทุกประเภท']].concat(Object.keys(KIND_F).map(function (k) { return [k, KIND_F[k]]; })); }, get: function () { return SS.plKind; }, set: function (v) { SS.plKind = v; } }]],
          reset: function () { SS.plMonth = ''; SS.plCo = ''; SS.plKind = ''; },
          note: function () { var m = SS.plMonth || months[0]; return 'จากบัญชีแยกประเภทใน TRCloud แยกตามแผนก · ผลรวมทุกหน่วยเท่ากับ EBITDA ในหน้าการเงิน · เทียบกับเดือนก่อนหน้า' + (D.flags[m] ? ' · ⚠ ' + mLabel(m) + ' เป็นผลเบื้องต้น: ' + D.flags[m].join(' · ') : ''); } };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, SS = S.S, D = S.data.station_pl || { months: [], flags: {} }, all = plRows(), months = D.months;
        var mo = SS.plMonth && months.indexOf(SS.plMonth) >= 0 ? SS.plMonth : months[months.length - 1], mp = months[months.indexOf(mo) - 1] || null;
        var keep = function (r) { return (!SS.plCo || r.co === SS.plCo) && (!SS.plKind || r.kind === SS.plKind); };
        var cur = all.filter(function (r) { return r.month === mo && keep(r); }), prev = all.filter(function (r) { return r.month === mp && keep(r); });
        var key = function (r) { return r.co + '|' + r.dept; }, P0 = new Map(prev.map(function (r) { return [key(r), r]; }));
        var sum = function (rows, f) { return rows.reduce(function (s, r) { return s + (f(r) || 0); }, 0); }, fld = function (k) { return function (r) { return r[k]; }; };
        var st = function (rows) { return rows.filter(function (r) { return r.kind !== 'hq'; }); }, hq = function (rows) { return rows.filter(function (r) { return r.kind === 'hq'; }); };
        var gp = sum(st(cur), fld('gp')), gpP = mp ? sum(st(prev), fld('gp')) : null;
        var con = sum(st(cur), fld('contrib')), conP = mp ? sum(st(prev), fld('contrib')) : null;
        var central = -sum(hq(cur), fld('contrib')), hqCogs = sum(hq(cur), fld('cogs')), hqInc = sum(hq(cur), fld('rev')), total = sum(cur, fld('contrib')), totalP = mp ? sum(prev, fld('contrib')) : null;
        var neg = function (v) { return (v < 0 ? '−' : '') + S.mb(Math.abs(v)); };
        var big = function (v) { return Math.abs(v) >= 1e6; }, val = function (v) { return (v < 0 ? '−' : '') + (big(v) ? S.fmt(Math.abs(v) / 1e6 * p, 2) : S.fmt(Math.abs(v) * p)); }, un = function (v) { return big(v) ? 'ล้านบาท' : 'บาท'; };
        var dTxt = function (a, b) { return (a >= b ? '▲ +' : '▼ −') + S.mb(Math.abs(a - b)); };
        var kp = [
          { label: 'กำไรขั้นต้นของสถานี', v: gp, sub: mp ? dTxt(gp, gpP) + ' · ' + mLabel(mp) + ' ' + neg(gpP) : '', hero: true, up: gp >= (gpP || 0) },
          { label: 'กำไรส่วนเกินของสถานี', v: con, sub: mp ? dTxt(con, conP) + ' · ' + mLabel(mp) + ' ' + neg(conP) : '', up: con >= (conP || 0) },
          { label: 'ส่วนกลางสุทธิ (ค่าใช้จ่าย − รายได้)', v: central, sub: hq(cur).length ? 'สำนักงานใหญ่และรายการที่ไม่ระบุสถานี' + (hqInc > 1e6 ? ' · มีรายได้ส่วนกลาง ' + S.mb(hqInc) : '') + (Math.abs(hqCogs) > 1000 ? ' · รวมต้นทุนขายที่ไม่ระบุสถานี ' + neg(hqCogs) : '') : 'ไม่อยู่ในตัวกรอง', up: null },
          { label: SS.plKind ? 'ผลรวมตามตัวกรอง' : 'ผลรวม = EBITDA (ตรงกับหน้าการเงิน)', v: total, sub: mp ? dTxt(total, totalP) + ' · ' + mLabel(mp) + ' ' + neg(totalP) : '', up: null, warn: total < 0 }
        ];
        var kpis = kp.map(function (k) { return { label: k.label, value: val(k.v), unit: un(k.v), sub: k.sub,
          style: 'flex: 1 1 240px; border-radius: 4px; padding: 20px 22px; display: flex; flex-direction: column; gap: 6px; ' + (k.hero ? 'background: var(--hero); color: #FFFFFF' : 'background: var(--card); border: 1px solid var(--line); border-top: 3px solid ' + (k.warn ? 'var(--down)' : 'var(--sand)') + '; color: var(--brand)'),
          labelStyle: 'font-size: 14px; color: ' + (k.hero ? 'var(--herotx)' : 'var(--muted)'), subStyle: 'font-size: 13px; color: ' + (k.hero ? (k.up ? '#9FE0A8' : '#FFB4A8') : (k.up === true ? 'var(--up)' : k.up === false ? 'var(--down)' : 'var(--muted)')) }; });
        /* สะพานกำไร: ทุกแท่งเริ่มจากยอดสะสมก่อนหน้า · แกนรองรับค่าติดลบ · ผลรวมสุดท้ายต้องเท่ากับ total */
        var sc = st(cur), rents = sum(sc, fld('rent')), sals = sum(sc, fld('salary')), opx = sum(sc, fld('opex')), sell = sum(sc, fld('sell'));
        var steps = [['กำไรขั้นต้นของสถานี', gp, 'pos'], ['เงินเดือนพนักงานสถานี', sals, 'neg'], ['ค่าเช่า', rents, 'neg'], ['ส่งเสริมการขายและขนส่ง', sell, 'neg'], ['ค่าไฟ ซ่อม ภาษี ประกัน และอื่น ๆ', opx, 'neg'], ['ส่วนกลางสุทธิ', central, 'neg'], ['ผลรวม', total, 'tot']];
        var run = 0, bars = steps.map(function (b) { var a0, a1; if (b[2] === 'pos') { a0 = 0; a1 = b[1]; run = b[1]; } else if (b[2] === 'neg') { a0 = run; run -= b[1]; a1 = run; } else { a0 = 0; a1 = b[1]; } return [Math.min(a0, a1), Math.max(a0, a1)]; });
        var lo = Math.min.apply(null, bars.map(function (b) { return b[0]; }).concat([0])), hi = Math.max.apply(null, bars.map(function (b) { return b[1]; }).concat([1])), span = hi - lo;
        var bridge = steps.map(function (b, i) {
          var minus = b[2] === 'neg' ? b[1] > 0 : b[1] < 0;
          var color = b[2] === 'pos' ? 'var(--brand)' : b[2] === 'neg' ? (b[1] >= 0 ? 'var(--sand)' : 'var(--up)') : (b[1] >= 0 ? 'var(--up)' : 'var(--down)');
          return { label: b[0], val: (minus ? '−' : b[2] === 'neg' && b[1] < 0 ? '+' : '') + S.fmt(Math.abs(b[1]) / 1e6, 2),
            labelStyle: 'font-size: 14px; ' + (b[2] === 'neg' ? 'color: var(--muted)' : 'font-weight: 600'),
            barStyle: 'position: absolute; top: 0; bottom: 0; left: ' + ((bars[i][0] - lo) / span * 100).toFixed(2) + '%; width: ' + Math.max(0.6, (bars[i][1] - bars[i][0]) / span * 100).toFixed(2) + '%; background: ' + color + '; border-radius: 3px; animation-delay: ' + (0.15 + i * 0.12) + 's',
            valStyle: NUM + 'font-size: 15px; font-weight: 500; text-align: right; color: ' + (minus ? 'var(--down)' : 'var(--ink)') };
        });
        /* กำไรขั้นต้นต่อลิตร สถานีน้ำมัน */
        var oils = cur.filter(function (r) { return r.kind === 'oil' && r.m != null; }).sort(function (a, b) { return a.co === b.co ? b.rev - a.rev : a.co < b.co ? 1 : -1; });
        var omMax = Math.max.apply(null, oils.map(function (r) { var q = P0.get(key(r)); return Math.max(r.m, q && q.m || 0); }).concat([0.1])) * 1.1;
        var oilMargins = oils.map(function (r) {
          var q = P0.get(key(r)), pm = q && q.m != null ? q.m : null, d = pm == null ? 0 : r.m - pm;
          return { co: r.co, name: r.unit, chip: chip(r.co), sep: pm == null ? '–' : pm.toFixed(2), oct: r.m.toFixed(2),
            valStyle: NUM + 'font-size: 14px; font-weight: 500; color: ' + (d < -0.05 ? 'var(--down)' : d > 0.05 ? 'var(--up)' : 'var(--ink)'),
            sepBar: 'height: 100%; width: ' + Math.max(0, (pm || 0) / omMax * 100).toFixed(1) + '%; background: var(--bar2); border-radius: 999px',
            octBar: 'height: 100%; width: ' + Math.max(0, r.m / omMax * 100).toFixed(1) + '%; background: ' + (d < -0.05 ? 'var(--down)' : 'var(--brand)') + '; border-radius: 999px' };
        });
        var worst = oilMargins.map(function (o) { return { o: o, d: o.sep === '–' ? 0 : +o.oct - +o.sep }; }).sort(function (a, b) { return a.d - b.d; })[0];
        var omNote = !oilMargins.length ? 'ไม่มีสถานีน้ำมันในตัวกรอง' : (worst && worst.d < -0.05 ? 'ลดลงมากที่สุด: ' + worst.o.co + ' ' + worst.o.name + ' ' + worst.o.sep + ' → ' + worst.o.oct + ' บาท/ลิตร' : 'ไม่มีสถานีที่ลดลงจากเดือนก่อน') + ' · คำนวณจาก (บัญชีขาย − ต้นทุนสินค้า) ÷ ลิตรในใบขาย · การปรับต้นทุนหรือสต็อกข้ามเดือนทำให้ค่ารายเดือนแกว่ง';
        /* ค่าปกติของแต่ละหน่วย (มัธยฐานของเดือนอื่น) ใช้ติดธงเดือนที่ต้นทุนน่าสงสัย */
        var usual = function (r) { var v = all.filter(function (x) { return key(x) === key(r) && x.m != null && x.month !== r.month; }).map(function (x) { return x.m; }).sort(function (a, b) { return a - b; }); return v.length >= 3 ? v[Math.floor(v.length / 2)] : null; };
        /* ตารางรายสถานี */
        var fmtI = function (v) { return Math.abs(v) >= 0.5 ? (v < 0 ? '−' : '') + S.fmt(Math.abs(v)) : '–'; };
        var cmax = Math.max.apply(null, cur.map(function (r) { return Math.abs(r.contrib); }).concat([1]));
        var noSal = [], odd = [];
        var rows = cur.slice().sort(function (a, b) { return b.contrib - a.contrib; }).map(function (r) {
          var q = P0.get(key(r)), pm = q && q.m != null ? q.m : null, dl = r.m != null && pm != null ? r.m - pm : 0, c = r.contrib, us = r.m == null ? null : usual(r), od = us && Math.abs(r.m / us - 1) > 0.4;
          var need = r.kind === 'lpg' || r.kind === 'oil';
          if (need && !(r.co === 'TWP') && Math.abs(r.salary) < 1) noSal.push(r.unit);
          if (od) odd.push(r.unit + ' ' + r.m.toFixed(2) + ' (ปกติ ' + us.toFixed(2) + ')');
          var w = (Math.abs(c) / cmax * 100).toFixed(1) + '%';
          return { r: r, co: r.co, chip: chip(r.co), name: r.unit, kindLabel: KIND[r.kind], rev: fmtI(r.rev), gp: fmtI(r.gp), cpV: q ? q.contrib : null,
            m: r.m == null ? '–' : r.m.toFixed(2) + (pm == null ? '' : dl >= 0 ? ' ▲' : ' ▼') + (od ? ' ⚠' : ''),
            mStyle: 'color: ' + (r.m == null ? 'var(--muted)' : od ? '#B54708; font-weight: 600' : dl < -0.05 ? 'var(--down)' : dl > 0.05 ? 'var(--up)' : 'var(--ink)'),
            sal: need && noSal.indexOf(r.unit) >= 0 ? 'ยังไม่บันทึก' : fmtI(r.salary), salStyle: need && noSal.indexOf(r.unit) >= 0 ? 'color: var(--down); font-size: 12px' : '',
            rent: fmtI(r.rent), sell: fmtI(r.sell), opex: fmtI(r.opex),
            posBar: c > 0 ? 'height: 100%; width: ' + w + '; background: var(--up); border-radius: 0 999px 999px 0' : 'display: none',
            negBar: c < 0 ? 'height: 100%; width: ' + w + '; background: var(--down); border-radius: 999px 0 0 999px' : 'display: none',
            c: (c < 0 ? '−' : '') + S.fmt(Math.abs(c)), cStyle: NUM + 'font-weight: 500; text-align: right; color: ' + (c < 0 ? 'var(--down)' : 'var(--ink)'),
            cSep: q ? (q.contrib < 0 ? '−' : '') + S.fmt(Math.abs(q.contrib)) : '–' };
        });
        var exportStations = function () { S.csv('STAR_กำไรรายสถานี_' + mo + '.csv', ['บริษัท', 'แผนก', 'สถานี/หน่วย', 'ประเภท', 'รายได้', 'ต้นทุนขาย', 'กำไรขั้นต้น', 'ปริมาณ', 'กำไรขั้นต้น/หน่วย', 'เงินเดือน', 'ค่าเช่า', 'ส่งเสริมการขายและขนส่ง', 'ค่าใช้จ่ายอื่น', 'กำไรส่วนเกิน', 'กำไรส่วนเกินเดือนก่อน', 'ค่าเสื่อม/ตัดจำหน่าย'],
          rows.map(function (x) { var r = x.r; return [r.co, r.dept, r.unit, KIND[r.kind], r.rev.toFixed(2), r.cogs.toFixed(2), r.gp.toFixed(2), r.qty ? r.qty.toFixed(2) : '', r.m == null ? '' : r.m.toFixed(4), r.salary.toFixed(2), r.rent.toFixed(2), r.sell.toFixed(2), r.opex.toFixed(2), r.contrib.toFixed(2), x.cpV == null ? '' : x.cpV.toFixed(2), r.dep.toFixed(2)]; })); };
        return Object.assign({}, th, { kpis: kpis, bridge: bridge, oilMargins: oilMargins, rows: rows, decisions: (S.data.strat || {}).decisions || [], exportStations: exportStations, str: strat('Profit'),
          bridgeSub: (SS.plCo || 'STG + STP + TWP') + ' · ล้านบาท' + (gp > 0 ? ' · ค่าใช้จ่ายสถานีใช้ไป ' + S.fmt((gp - con) / gp * 100, 0) + '% ของกำไรขั้นต้น' : ''),
          hdr: mLabel(mo) + (mp ? ' เทียบ ' + mLabel(mp) : '') + ' · ' + (SS.plCo || 'STG STP และ TWP') + (SS.plKind ? ' · ' + KIND_F[SS.plKind] : '') + ' · ก่อนค่าเสื่อมราคา ดอกเบี้ย และภาษี' + (D.flags[mo] ? ' · ⚠ ผลเบื้องต้น' : ''),
          mLbl: mLabel(mo), omHint: 'บาท/ลิตร · แถบบาง = ' + (mp ? mLabel(mp) : '–') + ' · แถบหนา = ' + mLabel(mo), omNote: omNote, prevTh: mp ? S.TH_M[+mp.split('-')[1] - 1] : 'เดือนก่อน',
          salNote: (odd.length ? ' · ⚠ กำไรขั้นต้นต่อหน่วยผิดจากปกติเกิน 40% (ดูสาเหตุใน "เรื่องที่ควรตรวจสอบ" ด้านล่าง): ' + odd.join(', ') : '') + (noSal.length ? ' · เงินเดือน ' + mLabel(mo) + ' ของ ' + noSal.join(', ') + ' ไม่มีในแผนกนี้ (อาจลงไว้แผนกอื่น)' : ''),
          pt: { stamp: 'ข้อมูลจาก TRCloud (งบกำไรขาดทุนแยกแผนก) · ' + (months.length ? mLabel(months[0]) + '–' + mLabel(months[months.length - 1]) : '') } });
      }
    };
  };

  /* ================= 3 · เงินทุนหมุนเวียน (ลูกหนี้/เจ้าหนี้รายเอกสาร data/wc.json) ================= */
  var BUCKETS = ['ยังไม่ครบกำหนด', '1–30 วัน', '31–60 วัน', '61–90 วัน', 'เกิน 90 วัน'];
  var B_COLOR = ['var(--bar2)', '#C49A76', '#D9822B', '#C2410C', 'var(--down)'];
  var bucketOf = function (od) { return od <= 0 ? 0 : od <= 30 ? 1 : od <= 60 ? 2 : od <= 90 ? 3 : 4; };
  var POS_AR = /เงินสด|บัตร|Promotion|คูปอง|Corpo?rate|Amazon|ลูกค้าทั่วไป|LINE MAN|QR|โอน|Prepaid|เครดิต|Wallet/i;
  /* ยอดขายหน้าสถานีที่บันทึกเป็นลูกหนี้รายวัน (ลูกค้าเงินสด/บัตร/แพลตฟอร์ม/โปรโมชัน) — ไม่ใช่ลูกหนี้การค้า ควรตัดรับภายในไม่กี่วัน */
  var isPos = function (d) { return d[1] === 'AR' && !/ค้าส่ง/.test(d[4]) && POS_AR.test(d[3]); };
  var Cash = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, docs = (S.data.wc || {}).docs || [];
        var types = Array.from(new Set(docs.map(function (d) { return d[4]; }).filter(Boolean))).sort();
        return { rows: [[
          { label: 'บริษัท', options: function () { return [['', 'STG + STP + TWP'], ['STG', 'STG'], ['STP', 'STP'], ['TWP', 'TWP']]; }, get: function () { return SS.cashCo; }, set: function (v) { SS.cashCo = v; } },
          { label: 'ฝั่ง', options: function () { return [['', 'ลูกหนี้ + เจ้าหนี้'], ['AR', 'ลูกหนี้ค้างรับ'], ['AP', 'เจ้าหนี้ค้างจ่าย']]; }, get: function () { return SS.cashSide; }, set: function (v) { SS.cashSide = v; } },
          { label: 'ประเภทลูกหนี้', options: function () { return [['', 'ทั้งหมด'], ['trade', 'ลูกหนี้การค้า (ไม่รวมยอดหน้าสถานี)'], ['pos', 'ยอดขายหน้าสถานีรอตัดรับเงิน']]; }, get: function () { return SS.cashKind || ''; }, set: function (v) { SS.cashKind = v; } },
          { label: 'อายุหนี้', options: function () { return [['', 'ทุกช่วงอายุ']].concat(BUCKETS.map(function (b, i) { return [String(i), b]; })).concat([['od', 'เกินกำหนดทั้งหมด']]); }, get: function () { return SS.cashBucket; }, set: function (v) { SS.cashBucket = v; } },
          { label: 'ประเภทคู่ค้า', options: function () { return [['', 'ทุกประเภท']].concat(types.map(function (t) { return [t, t]; })); }, get: function () { return SS.cashType; }, set: function (v) { SS.cashType = v; } },
          { type: 'text', label: 'ค้นหาคู่ค้า', placeholder: 'ชื่อหรือรหัส', get: function () { return SS.cashSearch; }, set: function (v) { SS.cashSearch = v; } }]],
          reset: function () { SS.cashCo = SS.cashSide = SS.cashBucket = SS.cashType = SS.cashSearch = SS.cashKind = ''; },
          note: function () { return 'ยอดคงค้าง ณ ' + S.thDate(S.dayOf((S.data.wc || {}).asof || S.iso(S.MAXDAY))) + ' (หลังหัก ณ ที่จ่าย) · อายุนับจากวันครบกำหนด · ตัวกรองไม่มีช่วงเวลา เพราะเป็นยอดคงค้าง ณ วันที่ดึง'; } };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, SS = S.S, W = S.data.wc || { docs: [] };
        var q = (SS.cashSearch || '').trim().toLowerCase();
        var docs = W.docs.filter(function (d) {
          if (SS.cashCo && d[0] !== SS.cashCo) return false;
          if (SS.cashType && d[4] !== SS.cashType) return false;
          if (SS.cashBucket === 'od' && d[7] <= 0) return false;
          if (SS.cashBucket !== '' && SS.cashBucket !== 'od' && bucketOf(d[7]) !== +SS.cashBucket) return false;
          if (q && (d[3] + ' ' + d[2]).toLowerCase().indexOf(q) < 0) return false;
          if (SS.cashKind && d[1] === 'AR' && (SS.cashKind === 'pos') !== isPos(d)) return false;
          return true;
        });
        var ar = docs.filter(function (d) { return d[1] === 'AR'; }), ap = docs.filter(function (d) { return d[1] === 'AP'; });
        var showAR = SS.cashSide !== 'AP', showAP = SS.cashSide !== 'AR';
        var sum = function (rows) { return rows.reduce(function (s, d) { return s + d[6]; }, 0); };
        var cos = SS.cashCo ? [SS.cashCo] : ['STG', 'STP', 'TWP'];
        var byCo = function (rows) { return cos.map(function (c) { return c + ' ' + S.fmt(sum(rows.filter(function (d) { return d[0] === c; })) / 1e6, 2); }).join(' · ') + ' ล้าน'; };
        var pos = ar.filter(isPos), trade = ar.filter(function (d) { return !isPos(d); }), wsAr = ar.filter(function (d) { return /ค้าส่ง/.test(d[4]); });
        var apOld = ap.filter(function (d) { return d[7] > 60; });
        var kp = [];
        var asofD = S.dayOf(W.asof || S.iso(S.MAXDAY)), ageOf = function (d) { return Math.max(0, asofD - S.dayOf(d[9] || d[5])); };
        var posAvg = sum(pos) ? pos.reduce(function (t, d) { return t + d[6] * ageOf(d); }, 0) / sum(pos) : 0, pos7 = pos.filter(function (d) { return ageOf(d) > 7; });
        if (showAR && SS.cashKind !== 'pos') kp.push({ label: 'ลูกหนี้การค้า (ไม่รวมยอดหน้าสถานี)', v: sum(trade), sub: byCo(trade) + ' · เกินกำหนด ' + S.mb(sum(trade.filter(function (d) { return d[7] > 0; }))), hero: true });
        if (showAR && SS.cashKind !== 'trade') kp.push({ label: 'ยอดขายหน้าสถานีรอตัดรับเงิน', v: sum(pos), sub: 'บัญชีลูกค้าเงินสด/บัตร/แพลตฟอร์ม · ค้างเฉลี่ย ' + S.fmt(posAvg, 1) + ' วันนับจากวันขาย · ค้างเกิน 7 วัน ' + S.mb(sum(pos7)), warn: posAvg > 3, hero: SS.cashKind === 'pos' });
        if (showAR) kp.push({ label: 'ลูกหนี้ค้าส่ง LPG', v: sum(wsAr), sub: 'เกินกำหนด ' + S.mb(sum(wsAr.filter(function (d) { return d[7] > 0; }))) + ' · เกิน 90 วัน ' + S.mb(sum(wsAr.filter(function (d) { return d[7] > 90; }))) });
        if (showAP) kp.push({ label: 'เจ้าหนี้ค้างจ่าย', v: sum(ap), sub: 'เกินกำหนด 60 วันขึ้นไป ' + S.mb(sum(apOld)), warn: sum(apOld) > 0, hero: !showAR });
        var kpis = kp.map(function (k) { return { label: k.label, value: S.fmt(k.v * p / 1e6, 2), sub: k.sub,
          style: 'flex: 1 1 240px; border-radius: 4px; padding: 20px 22px; display: flex; flex-direction: column; gap: 6px; ' + (k.hero ? 'background: var(--hero); color: #FFFFFF' : 'background: var(--card); border: 1px solid var(--line); border-top: 3px solid ' + (k.warn ? 'var(--down)' : 'var(--sand)') + '; color: var(--brand)'),
          labelStyle: 'font-size: 14px; color: ' + (k.hero ? 'var(--herotx)' : 'var(--muted)'), subStyle: 'font-size: 13px; color: ' + (k.hero ? 'var(--herotx)' : 'var(--muted)') }; });
        /* อายุหนี้ */
        var legend = BUCKETS.map(function (n, i) { return { label: n, dot: 'width: 12px; height: 12px; border-radius: 2px; background: ' + B_COLOR[i] }; });
        var ag = [];
        [['AR', 'ลูกหนี้การค้า', showAR, false], ['AR', 'หน้าสถานีรอตัดรับ', showAR, true], ['AP', 'เจ้าหนี้', showAP, null]].forEach(function (x) {
          if (!x[2]) return;
          cos.forEach(function (c) {
            var rows = docs.filter(function (d) { return d[1] === x[0] && d[0] === c && (x[3] == null || isPos(d) === x[3]); }); if (!rows.length) return;
            var b = [0, 0, 0, 0, 0]; rows.forEach(function (d) { b[bucketOf(d[7])] += d[6]; });
            var top = new Map(); rows.forEach(function (d) { top.set(d[3], (top.get(d[3]) || 0) + d[6]); });
            var t1 = Array.from(top).sort(function (a, b) { return b[1] - a[1]; })[0];
            ag.push({ label: x[1] + ' ' + c, b: b, tot: sum(rows), note: rows.length + ' เอกสาร · มากสุด ' + (t1 ? t1[0] + ' ' + S.mb(t1[1]) : '–') });
          });
        });
        var agMax = Math.max.apply(null, ag.map(function (a) { return Math.abs(a.tot); }).concat([1]));
        var aging = ag.map(function (a, i) { return { label: a.label, note: a.note, total: S.fmt(a.tot / 1e6, 2),
          trackStyle: 'display: flex; height: 28px; border-radius: 3px; overflow: hidden; width: ' + Math.max(1, Math.abs(a.tot) / agMax * 100).toFixed(1) + '%; animation-delay: ' + (0.2 + i * 0.12) + 's',
          segs: a.b.map(function (v, j) { return { tip: BUCKETS[j] + ' ' + S.fmt(v) + ' บาท', style: 'height: 100%; flex: ' + Math.max(v, 0) + ' 0 0; background: ' + B_COLOR[j] }; }) }; });
        /* ลูกหนี้ค้าส่ง × แนวโน้มการซื้อ (เดือนล่าสุดที่ครบเทียบเดือนก่อน) */
        var r1 = S.lastFullMonth(), y = S.dayDate(r1[0]).getUTCFullYear(), m = S.dayDate(r1[0]).getUTCMonth(), r0 = S.monthRange(y, m - 1);
        var buy = new Map(); S.L.forEach(function (l) { if (l[14] !== 1 || !S.P[l[3]].include) return; var code = S.K[l[10]][0], b = buy.get(code) || [0, 0, -1];
          if (l[0] >= r1[0] && l[0] <= r1[1]) b[0] += l[7]; if (l[0] >= r0[0] && l[0] <= r0[1]) b[1] += l[7]; b[2] = Math.max(b[2], l[0]); buy.set(code, b); });
        var wsC = new Map(); wsAr.forEach(function (d) { var c = wsC.get(d[2]) || { code: d[2], name: d[3], tot: 0, nd: 0, od: 0, old: 0, mx: 0, n: 0 }; c.tot += d[6]; c.n++; c.mx = Math.max(c.mx, d[7]);
          if (d[7] <= 0) c.nd += d[6]; else if (d[7] <= 90) c.od += d[6]; else c.old += d[6]; wsC.set(d[2], c); });
        var trColor = { d: ['var(--downbg)', 'var(--down)'], u: ['var(--upbg)', 'var(--up)'], n: ['var(--tint)', 'var(--muted)'], x: ['var(--down)', '#FFFFFF'] };
        var ws = Array.from(wsC.values()).sort(function (a, b) { return b.tot - a.tot; }).map(function (c) {
          var b = buy.get(c.code), t;
          if (!b) t = ['ไม่มีการซื้อตั้งแต่ ' + S.thDate(0), 'x'];
          else if (b[0] <= 0 && b[2] > r1[1]) t = ['กลับมาซื้อ ' + S.TH_M[S.dayDate(b[2]).getUTCMonth()], 'u'];          // เดือนเต็มล่าสุดไม่ซื้อ แต่เดือนนี้ซื้อแล้ว
          else if (b[0] <= 0) t = ['ซื้อล่าสุด ' + S.thMonth(S.dayDate(b[2]).getUTCFullYear(), S.dayDate(b[2]).getUTCMonth()), 'x'];
          else if (b[1] <= 0) t = ['กลับมาซื้อ/ลูกค้าใหม่', 'u']; else { var ch = (b[0] - b[1]) / b[1] * 100; t = Math.abs(ch) < 10 ? ['คงที่', 'n'] : ch > 0 ? ['ซื้อเพิ่ม +' + S.fmt(ch, 1) + '%', 'u'] : ['ซื้อลดลง −' + S.fmt(-ch, 1) + '%', 'd']; }
          return { code: c.code, name: c.name, docs: c.n, trend: t[0], totV: c.tot, odV: c.od + c.old, mxV: c.mx,
            trStyle: 'font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; white-space: nowrap; background: ' + trColor[t[1]][0] + '; color: ' + trColor[t[1]][1],
            total: S.fmt(c.tot), nd: c.nd ? S.fmt(c.nd) : '–', od: c.od + c.old ? S.fmt(c.od + c.old) : '–', odStyle: c.od + c.old ? 'color: var(--down); font-weight: 500' : 'color: var(--muted)',
            mx: c.mx > 0 ? c.mx + ' วัน' : '–', mxStyle: c.mx > 90 ? 'color: var(--down); font-weight: 600' : 'color: var(--muted)',
            ndBar: 'height: 100%; flex: ' + Math.max(0, c.nd) + ' 0 0; background: var(--bar2)', odBar: 'height: 100%; flex: ' + Math.max(0, c.od) + ' 0 0; background: #D9822B', oldBar: 'height: 100%; flex: ' + Math.max(0, c.old) + ' 0 0; background: var(--down)' };
        });
        /* เจ้าหนี้รายสำคัญ */
        var tagStyle = { 'การค้า': ['var(--tint)', 'var(--muted)'], 'บริษัทที่เกี่ยวข้อง': ['#FDF1D3', '#7A5300'], 'ต้องกระทบยอด': ['var(--downbg)', 'var(--down)'], 'ภาษี / ประกันสังคม': ['var(--downbg)', 'var(--down)'], 'อื่น ๆ': ['var(--tint)', 'var(--muted)'] };
        var apC = new Map(); (showAP ? ap : []).forEach(function (d) { var k = d[0] + '|' + d[2]; var c = apC.get(k) || { co: d[0], code: d[2], name: d[3], ctype: d[4], tot: 0, od: 0, mx: 0 }; c.tot += d[6]; if (d[7] > 0) c.od += d[6]; c.mx = Math.max(c.mx, d[7]); apC.set(k, c); });
        var apRows = Array.from(apC.values()).sort(function (a, b) { return Math.abs(b.tot) - Math.abs(a.tot); }).slice(0, 15).map(function (c) {
          var tag = /สรรพากร|ประกันสังคม/.test(c.name) ? 'ภาษี / ประกันสังคม' : /เกี่ยวข้อง/.test(c.ctype) ? 'บริษัทที่เกี่ยวข้อง' : c.mx > 180 ? 'ต้องกระทบยอด' : /การค้า/.test(c.ctype) ? 'การค้า' : 'อื่น ๆ';
          var ts = tagStyle[tag];
          return { co: c.co, chip: chip(c.co), name: c.name + ' (' + c.code + ')', tag: tag, totV: c.tot, odV: c.od, mxV: c.mx, total: S.fmt(c.tot), od: c.od ? S.fmt(c.od) : '–', mx: c.mx > 0 ? c.mx + ' วัน' : '–',
            tagStyle: 'font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; white-space: nowrap; background: ' + ts[0] + '; color: ' + ts[1], odStyle: c.od ? 'color: var(--down); font-weight: 500' : 'color: var(--muted)' };
        });
        var pc = new Map(); pos.forEach(function (d) { var k = d[0] + '|' + d[3]; var c = pc.get(k) || { co: d[0], name: d[3], tot: 0, n: 0, first: 1e9, w: 0, old: 0 }; c.tot += d[6]; c.n++; var a = ageOf(d); c.w += d[6] * a; c.first = Math.min(c.first, asofD - a); if (a > 7) c.old += d[6]; pc.set(k, c); });
        var posRows = Array.from(pc.values()).sort(function (a, b) { return b.tot - a.tot; }).map(function (c) { var avg = c.tot ? c.w / c.tot : 0;
          return { co: c.co, chip: chip(c.co), name: c.name, totV: c.tot, avgV: avg, oldV: c.old, total: S.fmt(c.tot), docs: c.n, oldest: S.thDate(c.first), age: S.fmt(avg, 1),
            ageStyle: avg > 7 ? 'color: var(--down); font-weight: 600' : avg > 3 ? 'color: #B45309; font-weight: 500' : 'color: var(--muted)', old: c.old ? S.fmt(c.old) : '–', oldStyle: c.old ? 'color: var(--down); font-weight: 500' : 'color: var(--muted)' }; });
        var asofTh = S.thDate(S.dayOf(W.asof || S.iso(S.MAXDAY)));
        var sumAll = function (side, posK) { return sum(W.docs.filter(function (d) { return d[1] === side && (posK == null || isPos(d) === posK); })); };
        var exp = {
          aging: function () { S.csv('STAR_อายุลูกหนี้เจ้าหนี้.csv', ['บริษัท', 'ฝั่ง', 'รหัส', 'คู่ค้า', 'ประเภทคู่ค้า', 'เลขเอกสาร', 'วันที่เอกสาร', 'ครบกำหนด', 'เกินกำหนด (วัน)', 'ช่วงอายุ', 'ยอดคงค้าง'], docs.filter(function (d) { return (d[1] === 'AR' && showAR) || (d[1] === 'AP' && showAP); }).map(function (d) { return [d[0], d[1] === 'AR' ? 'ลูกหนี้' : 'เจ้าหนี้', d[2], d[3], d[4], d[8], d[9], d[5], d[7], BUCKETS[bucketOf(d[7])], d[6].toFixed(2)]; })); },
          ws: function () { S.csv('STAR_ลูกหนี้ค้าส่ง.csv', ['รหัส', 'ลูกค้า', 'เอกสาร', 'แนวโน้มการซื้อ', 'ยอดค้างรวม', 'เกินกำหนด', 'เกินนานสุด (วัน)'], ws.map(function (w) { return [w.code, w.name, w.docs, w.trend, w.totV.toFixed(2), w.odV.toFixed(2), w.mxV]; })); },
          pos: function () { S.csv('STAR_ยอดหน้าสถานีรอตัดรับ.csv', ['บริษัท', 'บัญชีลูกหนี้', 'ยอดรอตัดรับ', 'เอกสาร', 'วันขายเก่าสุด', 'ค้างเฉลี่ย (วัน)', 'ค้างเกิน 7 วัน'], posRows.map(function (r) { return [r.co, r.name, r.totV.toFixed(2), r.docs, r.oldest, r.avgV.toFixed(1), r.oldV.toFixed(2)]; })); },
          ap: function () { S.csv('STAR_เจ้าหนี้รายสำคัญ.csv', ['บริษัท', 'เจ้าหนี้', 'กลุ่ม', 'ยอดค้าง', 'เกินกำหนด', 'เกินนานสุด (วัน)'], apRows.map(function (r) { return [r.co, r.name, r.tag, r.totV.toFixed(2), r.odV.toFixed(2), r.mxV]; })); }
        };
        return Object.assign({}, th, { kpis: kpis, legend: legend, aging: aging, ws: ws, ap: apRows, exp: exp, pos: posRows, showPos: showAR && SS.cashKind !== 'trade' && posRows.length > 0,
          posNote: 'ยอดขายรายวันที่บันทึกเป็นลูกหนี้ในชื่อลูกค้าเงินสด/บัตร/แพลตฟอร์ม ยังไม่มีใบรับเงินมาตัด · ปกติควรตัดภายใน 1–3 วัน · อายุนับจากวันที่เอกสารถึง ' + S.thDate(asofD), decisions: [],
          hdr: 'ลูกหนี้ค้างรับและเจ้าหนี้ค้างจ่าย ณ ' + asofTh + ' · ' + (SS.cashCo || 'STG STP และ TWP'),
          wsNote: 'STG · ' + S.mb(sum(wsAr)) + ' บาท · แนวโน้มการซื้อ = ' + S.TH_M[m < 0 ? 11 : m] + ' เทียบ ' + S.TH_M[m - 1 < 0 ? 11 : m - 1] + ' · ลูกค้าที่ซื้อลดลงแต่ยังมียอดค้าง ควรติดตามก่อน',
          asofTh: asofTh, str: strat('Cash', [strRow('ลูกหนี้การค้าคงค้าง (ล้านบาท)', S.fmt(sumAll('AR', false) / 1e6, 2), 'ณ ' + asofTh), strRow('หน้าสถานีรอตัดรับเงิน (ล้านบาท)', S.fmt(sumAll('AR', true) / 1e6, 2), 'ณ ' + asofTh), strRow('เจ้าหนี้คงค้าง (ล้านบาท)', S.fmt(sumAll('AP', null) / 1e6, 2), 'ณ ' + asofTh)]), pt: { stamp: 'ข้อมูลจริงจาก TRCloud · ยอดคงค้าง ณ ' + asofTh } });
      }
    };
  };

  /* ================= 7 · Operation (เป้าจากไฟล์ Operation) — กรองบริษัท/ธุรกิจ/สถานะเทียบเป้า ================= */
  /* แถวสาขาในดีไซน์: [AM, สาขา, บริษัท, ธุรกิจ, หน่วย, เป้า, MTD, วัน, pace, ...] — ตรรกะคำนวณอยู่ในไฟล์ดีไซน์ ส่วนนี้คัดแถวตามตัวกรอง */
  window.STAR_OPS_KEEP = function (r) {
    var SS = S.S; if (!SS) return true;
    if (SS.opsCo && r[2] !== SS.opsCo) return false;
    if (SS.opsKind && r[3] !== SS.opsKind) return false;
    if (SS.opsStatus === 'risk' && !(r[8] < 0.9)) return false;
    if (SS.opsStatus === 'watch' && !(r[8] >= 0.9 && r[8] < 1)) return false;
    if (SS.opsStatus === 'ok' && !(r[8] >= 1)) return false;
    return true;
  };
  /* หน้า Operation: ช่วงวันที่ในเดือนที่ไฟล์ Operation ครอบคลุม
     คิดยอดใหม่จาก daily รายวันของแต่ละสาขา และเฉลี่ยเป้าเดือนตามจำนวนวันที่เลือก (วิธีเดียวกับคอลัมน์ "คาดว่าถึงวันนี้" เดิม)
     MoM/YoY เป็นฐานทั้งเดือน จึงตัดออกเมื่อเลือกช่วงบางส่วน ไม่ใช่แสดงเป็น 0% */
  function opsMonth() {
    var o = S.data.ops || {}, asof = o.asof || null;
    if (!asof) return null;
    var y = +asof.slice(0, 4), m = +asof.slice(5, 7) - 1;
    var first = S.dayOf(asof.slice(0, 8) + '01'), dim = o.dim || new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var last = 1; (o.branches || []).forEach(function (b) { last = Math.max(last, (b.daily || []).length); });
    return { first: first, dim: dim, last: last, lastDay: first + last - 1, label: S.TH_M[m] + ' ' + (y + 543) };
  }
  function opsRange() {
    var M = opsMonth(); if (!M) return null;
    var SS = S.S, a = SS.opsFrom, b = SS.opsTo;
    if (typeof a !== 'number' || a < M.first || a > M.lastDay) a = M.first;
    if (typeof b !== 'number' || b < a || b > M.lastDay) b = M.lastDay;
    return { M: M, a: a, b: b, d1: a - M.first + 1, d2: b - M.first + 1, full: a === M.first && b === M.lastDay };
  }
  /* แถวสาขา ค้าส่ง และข้อสังเกต มาจาก data/ops.json (scripts/build_monthly.py) แทนข้อความในไฟล์ดีไซน์ */
  window.STAR_OPS_DAYS = function (D) {
    var O = S.data.ops || {};
    if (O.rows) D = Object.assign({}, D, { rows: O.rows, ams: O.ams, ins: O.ins, act: O.act, ws: O.ws });
    var R = opsRange();
    window.STAR_OPS_PARTIAL = !!(R && !R.full);
    window.STAR_OPS_DROPPED = 0;
    if (!R || R.full) return D;
    var n = R.d2 - R.d1 + 1, dim = R.M.dim, dropped = 0;
    var rows = D.rows.filter(function (r) {
      /* สาขาที่ไม่มียอดรายวัน (ยอดสะสมจาก Excel) แยกยอดตามช่วงวันไม่ได้ จึงไม่นำมารวมในช่วงบางส่วน
         แทนที่จะเดาว่ายอดกระจายเท่ากันทุกวัน — จำนวนที่ตัดออกแจ้งไว้ใต้ตัวกรอง */
      if ((r[16] || []).length) return true;
      dropped++; return false;
    }).map(function (r) {
      var q = r.slice(), daily = r[16], sum = 0, i;
      for (i = R.d1 - 1; i <= R.d2 - 1 && i < daily.length; i++) sum += daily[i] || 0;
      var exp = r[5] * n / dim;                       // เป้าเดือน × จำนวนวันที่เลือก ÷ จำนวนวันในเดือน (วิธีเดียวกับคอลัมน์ "คาดว่าถึงวันนี้" เดิม)
      q[6] = sum; q[7] = n; q[8] = exp ? sum / exp : 0;
      q[9] = n ? sum / n * dim : 0; q[10] = n ? sum / n : 0;
      q[11] = Math.max(0, (r[5] - sum) / Math.max(1, dim - R.d2));
      q[16] = daily.slice(R.d1 - 1, R.d2);
      q[12] = null; q[13] = null;                     // MoM/YoY ใช้ฐานทั้งเดือน — ไม่เทียบกับช่วงบางส่วน
      return q;
    });
    window.STAR_OPS_DROPPED = dropped;
    return Object.assign({}, D, { rows: rows });
  };
  var Ops = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, M = opsMonth();
        var dayField = function (key, label) {
          return { type: 'date', label: label, min: M.first, max: M.lastDay,
            get: function () { var r = opsRange(); return r ? (key === 'opsFrom' ? r.a : r.b) : M.first; },
            set: function (v) {
              v = Math.max(M.first, Math.min(M.lastDay, v)); SS[key] = v;
              if (key === 'opsFrom' && SS.opsTo < v) SS.opsTo = v;
              if (key === 'opsTo' && SS.opsFrom > v) SS.opsFrom = v;
            } };
        };
        return { rows: [(M ? [dayField('opsFrom', 'ตั้งแต่'), dayField('opsTo', 'ถึง')] : []).concat([
          { label: 'บริษัท', options: function () { return [['', 'ทุกบริษัท'], ['STG', 'STG'], ['STP', 'STP'], ['TWP', 'TWP']]; }, get: function () { return SS.opsCo; }, set: function (v) { SS.opsCo = v; } },
          { label: 'ธุรกิจ', options: function () { return [['', 'ทุกธุรกิจ'], ['LPG', 'LPG'], ['น้ำมัน', 'น้ำมัน'], ['NGV', 'NGV'], ['Café Amazon', 'Café Amazon'], ['7-Eleven', '7-Eleven']]; }, get: function () { return SS.opsKind; }, set: function (v) { SS.opsKind = v; } },
          { label: 'สถานะเทียบเป้า', options: function () { return [['', 'ทุกสถานะ'], ['risk', 'ต่ำกว่า 90% ของเป้า'], ['watch', '90–99% ของเป้า'], ['ok', 'ถึงเป้าแล้ว (≥100%)']]; }, get: function () { return SS.opsStatus; }, set: function (v) { SS.opsStatus = v; } }])],
          reset: function () { SS.opsCo = SS.opsKind = SS.opsStatus = ''; if (M) { SS.opsFrom = M.first; SS.opsTo = M.lastDay; } },
          note: function () {
            var r = opsRange(), base = 'ใช้ร่วมกับปุ่มเลือกผู้จัดการเขตด้านล่าง · เป้าและ AM จากไฟล์ Operation · ยอดจริงจาก TRCloud ทั้งเดือน' + ((S.data.ops || {}).nodata || []).map(function (n, i) { return (i ? ', ' : ' · ไม่รวม (ไม่มียอดจริงใน TRCloud): ') + n; }).join('') + ' · ถ้าไม่พบสาขาตามตัวกรอง จะแสดงทุกสาขาของผู้จัดการเขตนั้น';
            if (!r) return base;
            var span = 'ช่วงวันที่เลือกได้เฉพาะใน ' + r.M.label + ' (' + S.thDate(r.M.first) + ' – ' + S.thDate(r.M.lastDay) + ') เท่าที่ไฟล์ Operation มียอดรายวัน';
            if (r.full) return span + ' · ' + base;
            var drop = window.STAR_OPS_DROPPED || 0;
            return span + ' · เลือก ' + (r.d2 - r.d1 + 1) + ' วัน: ยอดคิดใหม่จากยอดรายวัน และเป้าเดือนเฉลี่ยตามจำนวนวันที่เลือก'
              + (drop ? ' · ไม่รวม ' + drop + ' สาขาที่มีแต่ยอดสะสมจาก Excel (แยกตามวันไม่ได้)' : '')
              + ' · MoM/YoY และการ์ดข้อสังเกต/คำแนะนำใช้ฐานทั้งเดือน จึงไม่เปลี่ยนตามช่วงวัน · ' + base;
          } };
      }
      renderVals() {
        var v = super.renderVals(), O = S.data.ops || {}, W = O.ws || [], n = W.length, r = opsRange(), mx = Math.max.apply(null, W.map(function (w) { return w[1]; }).concat([1]));
        var lab = function (ym) { return S.TH_M[+ym.slice(5, 7) - 1]; }, a = W[n - 1], b = W[n - 2];
        v.wsBars = W.map(function (w, i) { return { m: lab(w[0]), v: w[1] > 0 ? S.fmt(w[1] / 1000) + 'k' : '0', style: 'width: 100%; max-width: 44px; border-radius: 3px 3px 0 0; height: ' + Math.max(2, w[1] / mx * 130).toFixed(1) + 'px; background: ' + (i === n - 1 ? 'var(--hero)' : 'var(--sand)') }; });
        v.ops = { title: 'Operation · ผลงานเทียบเป้า ' + (r ? r.M.label : ''), closed: O.closed ? 'ปิดเดือนแล้ว' : 'คาดการณ์',
          boardNote: '% ยอดจริงเทียบเป้า ถ่วงตามยอดเงินเป้า · เส้นตั้ง = 100% · กดชื่อเพื่อดูรายสาขา',
          rowNote: 'แถบ = % ยอดจริงเทียบเป้า (เส้นตั้ง = 100%) · MoM = ' + O.label + ' เทียบ ' + O.prevLabel + ' ทั้งเดือน · YoY = เทียบ ' + O.lyLabel + ' · กราฟเล็ก = ยอดรายวัน เส้นประ = เป้าต่อวัน',
          wsNote: 'ปริมาณขายรายเดือน (กก.)' + (b ? ' · ' + lab(a[0]) + ' เทียบ ' + lab(b[0]) + ' (MoM) ' + S.pct(a[1], b[1]) : '') + ' · ยังไม่มีฐานปีก่อน',
          wsBox: a ? 'เดือน ' + O.label + ' ขาย ' + S.fmt(a[1]) + ' กก. ให้ลูกค้า ' + a[3] + ' ราย' + (b ? ' (เดือนก่อน ' + S.fmt(b[1]) + ' กก. · ' + b[3] + ' ราย)' : '') + ' · ' + lab(W[0][0]) + ' ขาย ' + S.fmt(W[0][1]) + ' กก. ' + W[0][3] + ' ราย' : '',
          foot: 'เป้าและการแบ่งเขต AM จากไฟล์ Operation (ชีตเป้าเดือน ' + O.label + ') · ยอดจริงจาก TRCloud ทั้งเดือน: น้ำมันและ LPG เป็นลิตร, Café Amazon เป็นบาทรวม VAT · YoY ใช้ฐานปี 2568 จากไฟล์ Operation (LPG ทุกสาขา และน้ำมัน STP)' + ((O.nodata || []).length ? ' · ไม่รวม ' + O.nodata.join(', ') + ' เพราะ TRCloud ไม่มียอดขายจริงของหน่วยเหล่านี้' : ''),
          stamp: 'ข้อมูลจริงจาก TRCloud ถึง ' + S.thDate(S.dayOf(O.asof || S.iso(S.MAXDAY))) + ' · เป้าจากไฟล์ Operation', fixed: 'คำนวณจากยอดทั้งเดือน ' + O.label + ' ตามผู้จัดการเขตที่เลือก' };
        if (v.kpis && r && r.full && O.closed) { v.kpis[0].label = 'ยอดจริงเทียบเป้า'; v.kpis[0].sub = v.kpis[0].sub.replace('คาดว่าถึงเป้า', 'ถึงเป้าแล้ว'); v.kpis[1].label = 'ยอดขายจริง / เป้า (ล้านบาท ถ่วงตามเป้า)'; }
        return v;
      }
    };
  };

  /* ================= กลยุทธ์ · B20 และ E20 =================
     ยอดขายและกำไรขั้นต้นมาจากใบขาย TRCloud (ต้นทุนในใบขาย) · นโยบายและราคาหน้าปั๊มมาจาก config/policy_biofuel.json (มีลิงก์ข่าว)
     ใช้เดือนที่จบแล้ว ไม่ตามตัวกรองช่วงเวลา · ก่อน = 2 เดือนเต็มก่อนเดือนแรกที่ขาย B20 · หลัง = 3 เดือนเต็มล่าสุด */
  var BIO_COL = { b20: '#E08E45', b7: '#3B8FD9', e20: '#2F9E62' };
  var bioStrat = function (self) {
    var st = self.state || {}, B = S.data.biofuel, F = {}, ms = [], sm = function (l, f) { return l.reduce(function (z, x) { return z + f(x); }, 0); };
    if (!B) return { on: false };
    var KD = [[/HSD_B20/, 'b20'], [/HSD_B7$/, 'b7'], [/Gasohol_E20/, 'e20'], [/Gasohol_95$/, 'g95'], [/Gasohol_91$/, 'g91']], kind = S.P.map(function (p) { for (var i = 0; i < KD.length; i++) if (KD[i][0].test(p.id)) return KD[i][1]; return null; });
    S.L.forEach(function (l) { var k = kind[l[3]]; if (!k) return; var m = S.dayDate(l[0]).toISOString().slice(0, 7), u = F[l[2]] = F[l[2]] || {}, o = u[m] = u[m] || {}, a = o[k] = o[k] || [0, 0, 0]; if (ms.indexOf(m) < 0) ms.push(m); a[0] += l[5]; a[1] += l[7]; a[2] += l[8] || 0; });
    ms.sort(); var nd = function (m) { return new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(); }, last = S.dayDate(S.MAXDAY).toISOString().slice(0, 10);
    ms = ms.filter(function (m) { return m + '-' + nd(m) <= last; }); if (!ms.length) return { on: false };
    var cm = ms[ms.length - 1], mL = function (m, y) { return S.TH_M[+m.slice(5) - 1] + (y === false ? '' : ' ' + String(+m.slice(0, 4) + 543).slice(2)); };
    var us = Object.keys(F).map(Number), g = function (u, m, k, j) { var o = (F[u][m] || {})[k]; return o ? o[j || 0] : 0; }, nm = function (u) { return S.U[u].station_name + (S.U[u].company === 'TWP' ? ' (TWP)' : ''); };
    var die = function (u, m) { return g(u, m, 'b7') + g(u, m, 'b20'); }, gas = function (u, m) { return g(u, m, 'e20') + g(u, m, 'g95') + g(u, m, 'g91'); };
    us = us.filter(function (u) { return die(u, cm) + gas(u, cm) > 0; }).sort(function (x, y) { return die(y, cm) - die(x, cm); });
    var has = function (k) { return us.filter(function (u) { return g(u, cm, k) > 0; }); }, U20 = has('b20'), UE = has('e20'), U91 = has('g91'), no20 = us.filter(function (u) { return U20.indexOf(u) < 0 && die(u, cm) > 0; });
    var tot = function (l, k, m) { return sm(l, function (u) { return g(u, m, k); }); }, m3 = ms.slice(-3), pc = function (v) { return S.fmt(v, 1) + '%'; };
    var gpl = function (l, k) { var q = 0, v = 0; l.forEach(function (u) { m3.forEach(function (m) { q += g(u, m, k); v += g(u, m, k, 1) - g(u, m, k, 2); }); }); return q ? v / q : null; }, m3L = mL(m3[0], false) + '–' + mL(m3[m3.length - 1]);
    /* วันที่และสถานะนโยบาย ใช้วันที่ของเครื่องผู้ดู */
    var now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), dd = function (s) { return Math.round((Date.parse(s + 'T00:00:00Z') - t0) / 864e5); }, dL = function (s) { return +s.slice(8) + ' ' + mL(s.slice(0, 7)); };
    var left = dd(B.tax.to), pr = B.prices, d20 = pr.b7 - pr.b20, dE = pr.g95 - pr.e20, bt = function (v) { return S.fmt(v, 2); };
    var items = B.items.map(function (x) {
      var s = x.draft ? ['ร่าง', PILL_NA] : x.to && dd(x.to) < 0 ? ['สิ้นสุดแล้ว', PILL_NA] : dd(x.from) > 0 ? ['เริ่มใน ' + dd(x.from) + ' วัน', PILL_WAIT] : x.to ? [dd(x.to) === 0 ? 'วันสุดท้าย' : 'มีผล · เหลือ ' + dd(x.to) + ' วัน', PILL_OK] : ['ถึงกำหนดเริ่มแล้ว', PILL_OK];
      return { when: x.when || dL(x.from) + (x.to ? ' – ' + dL(x.to) : ' เป็นต้นไป'), name: x.name, text: x.text, effect: x.effect, src: x.src + ' ↗', url: x.url, st: s[0], stSt: s[1] };
    });
    var q20 = tot(us, 'b20', cm), qE = tot(us, 'e20', cm), pm = ms[ms.length - 2], g20 = gpl(U20, 'b20'), g7 = gpl(U20, 'b7'), gE = gpl(UE, 'e20'), g95 = gpl(UE, 'g95');
    var sh20 = q20 / sm(us, function (u) { return die(u, cm); }) * 100, shE = qE / sm(us, function (u) { return gas(u, cm); }) * 100, chg = function (a, b) { return b ? { v: (a >= b ? '▲ ' : '▼ ') + S.pct(a, b), st: NUM + 'font-weight: 600; color: ' + (a >= b ? UP : DOWN) } : { v: '', st: '' }; };
    var c20 = pm ? chg(q20, tot(us, 'b20', pm)) : chg(0, 0), cE = pm ? chg(qE, tot(us, 'e20', pm)) : chg(0, 0);
    var kpis = [
      { label: 'B20 · ' + mL(cm), value: S.fmt(q20), unit: 'ลิตร', d: c20.v, dSt: c20.st, note: 'จากเดือนก่อน · ขาย ' + U20.length + ' จาก ' + us.length + ' สาขา · เป็น ' + pc(sh20) + ' ของดีเซลทุกสาขาเรา (ทั่วประเทศ ' + pc(B.nation.b20_pct) + ')', bar: BIO_COL.b20 },
      { label: 'E20 · ' + mL(cm), value: S.fmt(qE), unit: 'ลิตร', d: cE.v, dSt: cE.st, note: 'จากเดือนก่อน · ขาย ' + UE.length + ' จาก ' + us.length + ' สาขา · เป็น ' + pc(shE) + ' ของแก๊สโซฮอล์ทุกสาขาเรา (ทั่วประเทศ ' + pc(B.nation.e20_pct) + ' ของกลุ่มเบนซิน)', bar: BIO_COL.e20 },
      { label: 'ถูกกว่าที่หน้าปั๊ม', value: bt(d20), unit: 'บาท/ลิตร', d: '', dSt: '', note: 'B20 เทียบ B7 · ส่วน E20 ถูกกว่าแก๊สโซฮอล์ 95 อยู่ ' + bt(dE) + ' บาท · ' + pr.note + ' ' + dL(pr.date), bar: '#8B6BC7' },
      { label: 'กำไรขั้นต้น B20 ต่อลิตร', value: bt(g20), unit: 'บาท', d: '', dSt: '', note: 'B7 สาขาเดียวกัน ' + bt(g7) + ' · E20 ' + bt(gE) + ' เทียบแก๊สโซฮอล์ 95 ' + bt(g95) + ' · ' + m3L + ' ต้นทุนในใบขาย', bar: BIO_COL.b7 }];
    /* กราฟรายเดือน */
    var MET = { b20: ['B20 ลิตร/วัน', 'B20 ขายเฉลี่ยต่อวัน (ลิตร)', U20, function (u, m) { return g(u, m, 'b20') / nd(m); }, 0], b20p: ['B20 %', 'B20 คิดเป็นกี่ % ของดีเซล (B7 + B20)', U20, function (u, m) { return die(u, m) ? g(u, m, 'b20') / die(u, m) * 100 : 0; }, 0], e20: ['E20 ลิตร/วัน', 'E20 ขายเฉลี่ยต่อวัน (ลิตร)', UE, function (u, m) { return g(u, m, 'e20') / nd(m); }, 0], e20p: ['E20 %', 'E20 คิดเป็นกี่ % ของแก๊สโซฮอล์ (91 + 95 + E20)', UE, function (u, m) { return gas(u, m) ? g(u, m, 'e20') / gas(u, m) * 100 : 0; }, 0] };
    var mk = st.bioM || 'b20', T = MET[mk], C2 = [mk[0] === 'b' ? '#E08E45' : '#2F9E62', '#3B8FD9', '#8B6BC7'], pill = function (on) { return 'min-height: 34px; padding: 0 14px; border-radius: 999px; font: inherit; font-size: 13px; cursor: pointer; border: 1px solid ' + (on ? 'var(--brand); background: var(--brand); color: var(--card)' : 'var(--line2); background: transparent; color: var(--ink)'); };
    var show = T[2].slice(0, 3), lm = ms.filter(function (m) { return mk[0] === 'e' || U20.some(function (u) { return g(u, m, 'b20') > 0; }); }), pcU = /p$/.test(mk) ? '%' : '';
    var ln = pbLine(lm.length, show.map(function (u, j) { return { name: nm(u), color: C2[j], width: 3, dots: true, labels: true, fmt: function (v) { return S.fmt(v) + pcU; }, pts: lm.map(function (m, i) { return [i, T[3](u, m), nm(u) + ' ' + mL(m) + ': ' + S.fmt(T[3](u, m), 1) + (pcU || ' ลิตร/วัน')]; }) }; }), lm.map(function (m, i) { return [i, mL(m, false)]; }), { split: true, yfmt: function (v) { return S.fmt(v) + pcU; } });
    /* ก่อน–หลังมี B20: สาขาในบริษัทเดียวกัน แยกกลุ่มที่ขายและไม่ขาย */
    var m0 = ms.filter(function (m) { return U20.some(function (u) { return g(u, m, 'b20') > 0; }); })[0], bf = ms.slice(Math.max(0, ms.indexOf(m0) - 2), ms.indexOf(m0)), co = U20.length ? S.U[U20[0]].company : '', peer = no20.filter(function (u) { return S.U[u].company === co; });
    var pd = function (l, k, mm) { return sm(l, function (u) { return sm(mm, function (m) { return g(u, m, k); }); }) / sm(mm, nd); }, cmp = null;
    if (U20.length && peer.length && bf.length === 2 && m3.every(function (m) { return m > m0; })) {
      var A = { b7a: pd(U20, 'b7', bf), b7b: pd(U20, 'b7', m3), b20: pd(U20, 'b20', m3), pa: pd(peer, 'b7', bf), pb: pd(peer, 'b7', m3) }, mx = Math.max(A.b7a, A.b7b + A.b20, A.pa, A.pb), bfL = mL(bf[0], false) + '–' + mL(bf[1]);
      var W = function (v, c) { return 'width: ' + (v / mx * 100).toFixed(1) + '%; background: ' + c; }, row = function (l, a, b) { return { l: l, t: S.fmt(a + b), s1: W(a, BIO_COL.b7), s2: W(b, BIO_COL.b20), tip: l + ': B7 ' + S.fmt(a) + ' + B20 ' + S.fmt(b) + ' ลิตร/วัน' }; }, d1 = (A.b7b + A.b20) / A.b7a - 1, d2 = A.pb / A.pa - 1;
      var pct = function (v) { return (v >= 0 ? '+' : '−') + S.fmt(Math.abs(v) * 100, 1) + '%'; }, dS = function (v) { return NUM + 'font-size: 22px; font-weight: 600; color: ' + (v >= 0 ? UP : DOWN); };
      cmp = { A: A, d1: d1, d2: d2, pct: pct, sub: 'ลิตรต่อวันรวมทั้งกลุ่ม · ก่อนมี B20 (' + bfL + ') เทียบ 3 เดือนล่าสุด (' + m3L + ')', groups: [{ n: 'สาขาที่ขาย B20', w: U20.map(nm).join(' · '), d: pct(d1), dSt: dS(d1), rows: [row('ก่อน', A.b7a, 0), row('ล่าสุด', A.b7b, A.b20)] }, { n: 'สาขา ' + co + ' ที่ยังไม่ขาย', w: peer.map(nm).join(' · '), d: pct(d2), dSt: dS(d2), rows: [row('ก่อน', A.pa, 0), row('ล่าสุด', A.pb, 0)] }],
        read: 'ในสาขาที่ขาย B20 ลูกค้าเติม B7 ' + (A.b7b < A.b7a ? 'น้อยลง ' : 'เพิ่มขึ้น ') + S.fmt(Math.abs(A.b7b - A.b7a)) + ' ลิตรต่อวัน แต่ได้ B20 เพิ่ม ' + S.fmt(A.b20) + ' ลิตรต่อวัน ดีเซลรวมจึง' + (d1 >= 0 ? 'เพิ่ม ' : 'ลด ') + S.fmt(Math.abs(A.b7b + A.b20 - A.b7a)) + ' ลิตรต่อวัน', cav: 'เป็นการเทียบสาขาต่างทำเล จึงบอกแนวโน้มได้ แต่ยังยืนยันไม่ได้ว่า B20 เป็นสาเหตุเดียว' };
    }
    /* ตารางรายสาขา */
    var tdC = 'padding: 10px; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; ' + NUM, rk = 0, no = PILL_NA;
    var rows = us.map(function (u) {
      var d = die(u, cm), a = gas(u, cm), b = g(u, cm, 'b20'), e = g(u, cm, 'e20'), n9 = g(u, cm, 'g91'), act = [];
      if (b) act.push('หาลูกค้ารถขนส่งประจำ'); else if (d) act.push('เปิด B20 ลำดับ ' + (++rk) + (n9 ? ' โดยดูถัง 91 ก่อน' : ''));
      if (n9 && e) act.push('ย้ายลูกค้า 91 ไป E20'); else if (a && !e) act.push('ถาม ' + (S.U[u].company === 'STP' ? 'PTG' : 'OR') + ' เรื่อง E20');
      return { name: S.U[u].station_name, co: S.U[u].company + ' · ' + (S.U[u].brand || S.U[u].unit_name.replace('น้ำมัน ', '')), d: d ? S.fmt(d / nd(cm)) : '–', b: b ? pc(b / d * 100) : 'ยังไม่ขาย', bSt: b ? NUM + 'font-size: 15px; font-weight: 600; color: var(--num)' : no, a: a ? S.fmt(a / nd(cm)) : '–', e: e ? pc(e / a * 100) : a ? 'ยังไม่ขาย' : '–', eSt: e ? NUM + 'font-size: 15px; font-weight: 600; color: var(--num)' : a ? no : 'color: var(--muted)', n: n9 ? S.fmt(n9 / nd(cm)) : '–', act: act.join(' · '), td: tdC };
    });
    /* เรื่องที่ควรทำ */
    var fg = function (c) { return NUM + 'font-size: 20px; font-weight: 600; color: ' + c; }, N1 = peer.length ? peer : no20, q91 = tot(U91, 'g91', cm), d91 = pr.g91 - pr.e20, ins = [];
    ins.push(left >= 0 ? { bar: '#E4572E', title: 'วางแผนราคาหลังหมดมาตรการลดภาษี', fig: 'เหลือ ' + left + ' วัน', figSt: fg(DOWN), fact: 'มาตรการสิ้นสุด ' + dL(B.tax.to) + ' ภาษีที่ลดอยู่ B20 ' + bt(B.tax.b20) + ' และ E20 ' + bt(B.tax.e20) + ' บาท/ลิตร เทียบกับส่วนต่างหน้าปั๊มตอนนี้ ' + bt(d20) + ' และ ' + bt(dE) + ' บาท', act: 'ติดตามมติ ครม. ช่วงกลาง ม.ค. คุมสต๊อกใกล้วันสิ้นสุด และรอผลก่อนลงทุนถังหรือหัวจ่ายใหม่' }
      : { bar: '#E4572E', title: 'มาตรการลดภาษีครบกำหนดแล้ว', fig: dL(B.tax.to), figSt: fg(DOWN), fact: 'ข้อมูลนโยบายในหน้านี้ตรวจล่าสุด ' + dL(B.checked), act: 'ตรวจว่า ครม. ต่ออายุหรือไม่ และอัปเดตราคาหน้าปั๊มก่อนใช้ตัดสินใจ' });
    if (cmp && cmp.d1 > cmp.d2) ins.push({ bar: BIO_COL.b20, title: 'ขอเปิด B20 ในสาขา ' + co + ' ที่เหลือ', fig: cmp.pct(cmp.d1) + ' เทียบ ' + cmp.pct(cmp.d2), figSt: fg(UP), fact: 'ดีเซลรวมของสาขาที่ขาย B20 เทียบกับสาขาที่ไม่ขาย · ' + N1.map(nm).join(' ') + ' ขายดีเซลรวม ' + S.fmt(sm(N1, function (u) { return die(u, cm); }) / nd(cm)) + ' ลิตรต่อวัน และยังไม่มี B20', act: 'สอบถาม PTG เรื่องรอบขยาย B20 โดยเริ่มที่' + nm(N1[0]) + ' และตรวจว่ามีถังกับหัวจ่ายว่างหรือไม่' });
    var pf = dd(B.parts.from); ins.push({ bar: BIO_COL.b7, title: 'รับลูกค้าจากโครงการเปลี่ยนอุปกรณ์รถ', fig: pf > 0 ? 'เริ่มใน ' + pf + ' วัน' : 'เริ่ม ' + dL(B.parts.from), figSt: fg('var(--num)'), fact: 'รัฐช่วยประมาณ ' + S.fmt(B.parts.min) + '–' + S.fmt(B.parts.max) + ' บาทต่อราย ให้รถเดิมเติม E20 และ B20 ได้ เงื่อนไขยังไม่สรุป', act: 'ติดป้ายราคาและรุ่นรถที่เติมได้ที่' + U20.concat(UE).map(nm).join(' ') + ' และติดต่อศูนย์บริการใกล้สาขาเพื่อแนะนำลูกค้าให้กัน' });
    if (U91.length && UE.length) ins.push({ bar: BIO_COL.e20, title: 'ย้ายลูกค้าแก๊สโซฮอล์ 91 ไป E20', fig: S.fmt(q91) + ' ลิตร', figSt: fg('var(--num)'), fact: 'ยอด 91 เดือน ' + mL(cm) + ' จาก ' + U91.map(nm).join(' ') + ' · E20 ถูกกว่า 91 อยู่ ' + bt(d91) + ' บาท/ลิตร และร่างแผนรัฐให้เลิกขาย 91 ภายในปี 2570', act: 'ให้พนักงานช่วยเช็กรุ่นรถและแนะนำ E20 · ถามแบรนด์ว่าหลังเลิก 91 จะใช้ถังเดิมขาย B20 ได้หรือไม่' });
    ins.push({ bar: '#8B6BC7', title: Math.abs(g20 - g7) < 0.1 ? 'กำไรต่อลิตรใกล้เคียง B7 กำไรเพิ่มต้องมาจากจำนวนลิตร' : g20 > g7 ? 'B20 กำไรต่อลิตรสูงกว่า B7' : 'B20 กำไรต่อลิตรต่ำกว่า B7', fig: bt(g20) + ' เทียบ ' + bt(g7), figSt: fg('var(--num)'), fact: 'บาทต่อลิตร ' + m3L + ' ก่อนค่าใช้จ่าย · เดือน ' + mL(cm) + ' กำไรต่อลิตรของน้ำมันเกือบทุกชนิดต่ำกว่าเดือนก่อน', act: 'วัดผลด้วยลิตรดีเซลรวมต่อวันและยอดร้านค้าในสาขา ไม่ใช่ยอด B20 อย่างเดียว' });
    if (ms.length > 1) { var gm = function (m) { var q = 0, v = 0; us.forEach(function (u) { ['b7', 'b20', 'e20', 'g95', 'g91'].forEach(function (k) { q += g(u, m, k); v += g(u, m, k, 1) - g(u, m, k, 2); }); }); return v / q; }; ins[ins.length - 1].fact = 'บาทต่อลิตร ' + m3L + ' ก่อนค่าใช้จ่าย · น้ำมันทุกชนิดรวมกัน ' + mL(cm) + ' ได้ ' + bt(gm(cm)) + ' บาท จาก ' + bt(gm(pm)) + ' บาทใน ' + mL(pm, false); }
    /* ตารางข้อมูลและ CSV */
    var on = !!(st.pbTbl || {}).bio, thS = 'padding: 8px 10px; border-bottom: 2px solid var(--line2); font-size: 13px; color: var(--muted); font-weight: 600; white-space: nowrap; text-align: ', tdS = 'padding: 8px 10px; border-bottom: 1px solid var(--line); color: var(--ink); white-space: nowrap; ';
    var cols = ['เดือน', 'สาขา', 'B20 (ลิตร)', 'B7 (ลิตร)', 'B20 %', 'E20 (ลิตร)', '91 + 95 (ลิตร)', 'E20 %'], raw = []; ms.slice().reverse().forEach(function (m) { us.forEach(function (u) { var b = g(u, m, 'b20'), d = die(u, m), e = g(u, m, 'e20'), a = gas(u, m); if (d + a) raw.push([mL(m), nm(u), b, g(u, m, 'b7'), d ? b / d * 100 : 0, e, a - e, a ? e / a * 100 : 0]); }); });
    var tb = { on: on, pressed: String(on), lbl: on ? 'ซ่อนตาราง' : 'ตาราง', st: pill(on), toggle: function () { var t = Object.assign({}, st.pbTbl || {}); t.bio = !on; self.setState({ pbTbl: t }); }, csv: function () { S.csv('STAR_B20_E20.csv', cols, raw.map(function (r) { return r.map(function (v) { return typeof v === 'number' ? +v.toFixed(2) : v; }); })); },
      cols: cols.map(function (h, j) { return { h: h, st: thS + (j > 1 ? 'right' : 'left') }; }), rows: raw.map(function (r) { return { cells: r.map(function (v, j) { return { v: typeof v === 'number' ? (j === 4 || j === 7 ? pc(v) : S.fmt(v)) : v, st: tdS + (j > 1 ? 'text-align: right; ' + NUM : '') }; }) }; }) };
    var old = -dd(B.checked);
    return { on: true, items: items, kpis: kpis, ln: ln, lnSub: T[1] + ' · เริ่มแกนที่ 0', modes: Object.keys(MET).map(function (k) { var o = k === mk; return { label: MET[k][0], pressed: String(o), st: pill(o), pick: function () { self.setState({ bioM: k }); } }; }), cmp: cmp || { groups: [] }, hasCmp: !!cmp, rows: rows, rowSub: mL(cm) + ' · เรียงตามดีเซลที่ขายต่อวัน · ลำดับเปิด B20 ดูจากปริมาณดีเซลอย่างเดียว ยังไม่ได้ดูถัง หัวจ่าย และคู่แข่ง', ins: ins, tb: tb,
      sub: 'ยอดขายและกำไรจาก TRCloud ถึง ' + mL(cm) + ' · ไม่เปลี่ยนตามตัวกรอง · ตรวจนโยบายล่าสุด ' + dL(B.checked) + (old > 30 ? ' ⚠ เกิน 30 วันแล้ว ควรตรวจใหม่' : ''), srcP: 'ราคาหน้าปั๊ม: ' + pr.src + ' ↗', urlP: pr.url, srcN: 'สัดส่วนทั่วประเทศ: ' + B.nation.src + ' ' + B.nation.period + ' ↗', urlN: B.nation.url };
  };

  /* ================= กลยุทธ์ · ภาพรวมการเติบโต =================
     เทียบช่วงที่เลือกกับช่วงก่อนหน้าจากเอกสารขายจริง · same-store = หน่วยธุรกิจที่มียอดทั้งสองช่วง
     ไม่คำนวณ CLV และไม่สร้าง Market Segment เอง (ดูตาราง "สิ่งที่หน้านี้ยังไม่แสดง") */
  var TDR = 'padding: 10px; border-bottom: 1px solid var(--line); text-align: right; font-family: \'Outfit\', sans-serif';
  var Strategy = function (Base) {
    return class extends Base {
      __filters() { return salesFilters(); }
      renderVals() {
        var th = this.__theme(), self = this, p = th.p, c = S.ctx(), hasCmp = c.cp != null;
        var pct1 = function (v) { return v == null ? '–' : S.fmt(v, 1) + '%'; };
        var dSt = function (d) { return "font-family: 'Outfit', sans-serif; font-weight: 500; color: " + (d >= 0 ? UP : DOWN); };
        var cell = function (v, color) { return { v: v, st: TDR + (color ? '; color: ' + color : '') }; };

        /* --- ตารางเทียบตามมิติ --- */
        function table(title, sub, c0, keyf, order, note, file) {
          var m1 = S.groupBy(c.cur, keyf), m0 = hasCmp ? S.groupBy(c.cmp, keyf) : new Map();
          var keys = order || Array.from(new Set(Array.from(m1.keys()).concat(Array.from(m0.keys()))));
          var rows = keys.map(function (k) { return { k: k, cur: m1.get(k) || 0, prev: m0.get(k) || 0 }; })
            .filter(function (r) { return r.cur || r.prev; }).sort(function (x, y) { return y.cur - x.cur; });
          var tot = S.sum(c.cur);
          return {
            title: title, sub: sub, c0: c0, cols: ['ช่วงที่เลือก', 'ช่วงเทียบ', 'ผลต่าง', 'สัดส่วน'], note: note,
            rows: rows.map(function (r) {
              var d = hasCmp ? r.cur - r.prev : null;
              return { name: r.k, cells: [cell(S.mb(r.cur)), cell(hasCmp ? S.mb(r.prev) : 'N/A'),
                { v: hasCmp ? S.sgn(d) + S.mb(Math.abs(d)) + ' (' + S.pct(r.cur, r.prev) + ')' : 'N/A', st: TDR + (hasCmp ? '; color: ' + (d >= 0 ? UP : DOWN) : '; color: var(--muted)') },
                cell(tot ? pct1(r.cur / tot * 100) : '–')] };
            }),
            csv: function () { S.csv(file, [c0, 'ช่วงที่เลือก (บาท)', 'ช่วงเทียบ (บาท)', 'ผลต่าง (บาท)', 'สัดส่วน %'],
              rows.map(function (r) { return [r.k, r.cur.toFixed(2), hasCmp ? r.prev.toFixed(2) : '', hasCmp ? (r.cur - r.prev).toFixed(2) : '', tot ? (r.cur / tot * 100).toFixed(1) : '']; })); }
          };
        }
        var tables = [
          table('การเติบโตตามบริษัท', c.scope, 'บริษัท', function (l) { return S.co(l) + ' · ' + S.CO_TH[S.co(l)]; }, null,
            'ยอดขายก่อน VAT หักใบลดหนี้แล้ว · ยอดรวมสามบริษัทนี้ยังไม่ตัดรายการระหว่างกัน', 'STAR_growth_company.csv'),
          table('การเติบโตตามกลุ่มธุรกิจ', 'น้ำมัน · LPG · NGV · Non-Oil', 'กลุ่มธุรกิจ', S.grp, S.GROUPS,
            'ปริมาณแต่ละกลุ่มใช้หน่วยต่างกัน (ลิตร กก. ชิ้น) จึงเทียบได้เฉพาะมูลค่า', 'STAR_growth_group.csv'),
          table('การเติบโตตามช่องทาง', 'ค้าปลีกหน้าสถานี เทียบ ค้าส่ง', 'ช่องทาง', function (l) { return S.CH[l[14]]; }, S.CH,
            'ค้าส่งอ่านจากประเภทคู่ค้าและแผนกตามกฎใน config/channel_rules.csv', 'STAR_growth_channel.csv')
        ];

        /* --- same-store: เทียบเฉพาะหน่วยธุรกิจที่มียอดทั้งสองช่วง --- */
        var u1 = S.groupBy(c.cur, function (l) { return l[2]; }), u0 = S.groupBy(c.cmp, function (l) { return l[2]; });
        var both = [], onlyNew = [], onlyOld = [];
        Array.from(new Set(Array.from(u1.keys()).concat(Array.from(u0.keys())))).forEach(function (ui) {
          var a = u1.get(ui) || 0, b = u0.get(ui) || 0;
          if (a && b) both.push([ui, a, b]); else if (a) onlyNew.push([ui, a]); else onlyOld.push([ui, b]);
        });
        var ssCur = both.reduce(function (s, r) { return s + r[1]; }, 0), ssPrev = both.reduce(function (s, r) { return s + r[2]; }, 0);
        var nameOf = function (ui) { return S.unitLabel(S.U[ui]); };
        var ss = {
          sub: hasCmp ? 'นับจากหน่วยธุรกิจ (สถานี × ธุรกิจ) ที่มีเอกสารขายในช่วงนั้นจริง — ' + c.scope
                      : 'ยังไม่มีช่วงเปรียบเทียบ (ข้อมูลเริ่ม 1 ม.ค. 2569) จึงยังคำนวณ same-store ไม่ได้',
          caveat: 'หน่วยที่ไม่มีเอกสารในช่วงหนึ่งอาจเป็นสาขาที่ยังลงยอดไม่ครบ ไม่ใช่สาขาปิดเสมอไป — ตรวจความครบถ้วนรายสาขาที่หน้าสถานะข้อมูลก่อนสรุป',
          buckets: [
            { label: 'สาขาเดิม — มียอดทั้งสองช่วง', color: '#6DC24D', value: hasCmp ? both.length + ' หน่วย' : 'N/A',
              note: hasCmp ? 'ยอดช่วงนี้ ' + S.mb(ssCur) + ' · ' + S.diffTxt(ssCur, ssPrev) : 'ต้องมีช่วงเปรียบเทียบก่อน' },
            { label: 'มียอดเฉพาะช่วงที่เลือก', color: '#F5B82E', value: hasCmp ? onlyNew.length + ' หน่วย' : 'N/A',
              note: !hasCmp ? '–' : (onlyNew.length ? 'ยอดช่วงนี้ ' + S.mb(onlyNew.reduce(function (s, r) { return s + r[1]; }, 0)) + ' · ' + onlyNew.slice(0, 3).map(function (r) { return nameOf(r[0]); }).join(' · ') : 'ไม่มีหน่วยธุรกิจที่เพิ่งมียอดในช่วงนี้') },
            { label: 'ไม่มียอดในช่วงที่เลือก', color: '#B42318', value: hasCmp ? onlyOld.length + ' หน่วย' : 'N/A',
              note: !hasCmp ? '–' : (onlyOld.length ? 'ยอดช่วงเทียบ ' + S.mb(onlyOld.reduce(function (s, r) { return s + r[1]; }, 0)) + ' · ' + onlyOld.slice(0, 3).map(function (r) { return nameOf(r[0]); }).join(' · ') : 'ไม่มี') }
          ]
        };

        /* --- สินค้าที่เปลี่ยนแปลงมากที่สุด --- */
        var pk = function (l) { return l[3]; };
        var p1 = S.groupBy(c.cur, pk), p0 = S.groupBy(c.cmp, pk);
        var prod = Array.from(new Set(Array.from(p1.keys()).concat(Array.from(p0.keys())))).map(function (i) {
          return { i: i, cur: p1.get(i) || 0, prev: p0.get(i) || 0, d: (p1.get(i) || 0) - (p0.get(i) || 0) };
        }).filter(function (r) { return r.d; }).sort(function (x, y) { return y.d - x.d; });
        var moverRows = function (rs) {
          return rs.map(function (r) {
            var P = S.P[r.i];
            return { name: P.co + ' · ' + P.name, meta: P.group + (P.sub ? ' · ' + P.sub : ''),
              delta: S.sgn(r.d) + S.mb(Math.abs(r.d)), dStyle: dSt(r.d), cur: 'ช่วงนี้ ' + S.mb(r.cur) + ' · ก่อน ' + S.mb(r.prev) };
          });
        };
        var movers = hasCmp ? [
          { title: 'สินค้าที่ยอดเพิ่มมากที่สุด', rows: moverRows(prod.slice(0, 6)), note: 'เทียบ ' + c.cmpLabel + ' · เรียงตามผลต่างเป็นบาท' },
          { title: 'สินค้าที่ยอดลดมากที่สุด', rows: moverRows(prod.slice(-6).reverse()), note: 'ยอดลดอาจมาจากราคาหรือปริมาณ — ดูแยกราคา/ปริมาณที่หน้าธุรกิจและสินค้า' }
        ] : [{ title: 'สินค้าที่เปลี่ยนแปลงมากที่สุด', rows: [], note: 'ยังไม่มีช่วงเปรียบเทียบ (ข้อมูลเริ่ม 1 ม.ค. 2569)' }];

        /* --- KPI --- */
        var nonoil = S.sum(c.cur.filter(function (l) { return S.grp(l) === 'Non-Oil'; }));
        var nonoilP = hasCmp ? S.sum(c.cmp.filter(function (l) { return S.grp(l) === 'Non-Oil'; })) : null;
        var share = c.tc ? nonoil / c.tc * 100 : 0, shareP = c.tp ? nonoilP / c.tp * 100 : null;
        var ws = S.sum(c.cur.filter(function (l) { return l[14] === 1; })), wsP = hasCmp ? S.sum(c.cmp.filter(function (l) { return l[14] === 1; })) : null;
        var kpis = [
          { label: 'ยอดขายรวม (ก่อน VAT)', value: S.fmt(c.tc / 1e6 * p, 2), unit: 'ล้านบาท',
            delta: hasCmp ? S.diffTxt(c.tc, c.tp) : 'ไม่มีช่วงเปรียบเทียบ', dStyle: dSt(hasCmp ? c.tc - c.tp : 0), note: '· ' + c.label },
          { label: 'การเติบโตสาขาเดิม (same-store)', value: hasCmp && ssPrev ? S.fmt((ssCur - ssPrev) / ssPrev * 100 * p, 1) : '–', unit: hasCmp && ssPrev ? '%' : '',
            delta: hasCmp ? both.length + ' หน่วยธุรกิจที่มียอดทั้งสองช่วง' : 'N/A', dStyle: 'color: var(--muted)',
            note: hasCmp ? '· ' + S.mb(ssCur) + ' เทียบ ' + S.mb(ssPrev) : '· ต้องมีช่วงเปรียบเทียบ' },
          { label: 'สัดส่วน Non-Oil', value: S.fmt(share * p, 1), unit: '%',
            delta: shareP == null ? 'ไม่มีช่วงเปรียบเทียบ' : (share - shareP >= 0 ? '▲ +' : '▼ −') + S.fmt(Math.abs(share - shareP), 1) + ' จุด',
            dStyle: dSt(shareP == null ? 0 : share - shareP), note: '· ' + S.mb(nonoil) },
          { label: 'สัดส่วนค้าส่ง', value: S.fmt((c.tc ? ws / c.tc * 100 : 0) * p, 1), unit: '%',
            delta: hasCmp ? S.diffTxt(ws, wsP) : 'ไม่มีช่วงเปรียบเทียบ', dStyle: dSt(hasCmp ? ws - wsP : 0), note: '· ' + S.mb(ws) }
        ];
        /* ปริมาณ LPG เทียบเท่าลิตร — ค้าปลีกขายเป็นลิตร ค้าส่งขายเป็นกิโลกรัม จึงแปลงด้วย factor ที่ยืนยันแล้วเท่านั้น */
        var eq = S.lpgLitreEq(c.cur), eqP = hasCmp ? S.lpgLitreEq(c.cmp) : null, facs = Object.keys(eq.factors);
        if (eq.total || eq.missing) kpis.push({
          label: 'ปริมาณ LPG เทียบเท่าลิตร', value: S.fmt(eq.total * p, 0), unit: 'ลิตร',
          delta: hasCmp ? S.diffTxt(eq.total, eqP.total, 'ลิตร') : 'ไม่มีช่วงเปรียบเทียบ', dStyle: dSt(hasCmp ? eq.total - eqP.total : 0),
          note: '· ลิตรตามเอกสาร ' + S.fmt(eq.litre, 0) + ' + แปลงจาก ' + S.fmt(eq.kg - eq.missing, 0) + ' กก. ด้วย factor ' + (facs.length ? facs.join('/') : '–')
            + (eq.missing ? ' · ยังไม่แปลง ' + S.fmt(eq.missing, 0) + ' กก. (ไม่มีค่าแปลงที่ยืนยันสำหรับงวด/สาขานั้น)' : '')
        });

        var limits = [
          { kpi: 'Customer Lifetime Value (CLV)', status: 'ไม่คำนวณ', why: 'ต้องมีนิยามอายุลูกค้า ต้นทุนต่อลูกค้า และการรวมลูกค้าข้ามบริษัทที่ตรวจรับแล้ว · ยอดซื้อสะสมไม่ใช่ CLV' },
          { kpi: 'Market Segment', status: 'รอข้อมูล', why: 'ยังไม่มีทะเบียนกลุ่มลูกค้า/พื้นที่ที่ยืนยัน — ไม่สร้าง segment เองจากชื่อลูกค้า' },
          { kpi: 'YoY ทุกกลุ่มสินค้า', status: 'รอข้อมูล', why: 'ปี 2568 ใน TRCloud มีเฉพาะรายการยกยอดลูกหนี้ · YoY ที่ใช้ได้ตอนนี้มีเฉพาะ LPG หน้าร้านและน้ำมัน STP จากไฟล์ Excel (ดูหน้า Executive)' },
          { kpi: 'Pipeline · Win Rate · Sales Cycle', status: 'รอข้อมูล', why: 'ไม่พบเอกสาร lead ในระบบ และ SO อย่างเดียวไม่ใช่ pipeline — ต้องมี stage history, Won/Lost, วันที่ มูลค่า และผู้รับผิดชอบ' },
          { kpi: 'ผลจากเปิด/ปิดสาขา', status: 'รอยืนยัน', why: 'ทะเบียนสาขายังไม่มีวันเปิด–ปิดและวันเปลี่ยนบริษัท/ธุรกิจ · หน้านี้จึงแยกเป็น "มียอดเฉพาะช่วงใดช่วงหนึ่ง" แทนการสรุปว่าเปิดหรือปิด' }
        ];
        var bio = bioStrat(this);
        return Object.assign(th, { bio: bio, pb: { tb: { bio: bio.tb || {} } }, pt: stamp(), kpis: kpis, tables: tables, ss: ss, movers: movers, limits: limits });
      }
    };
  };

  /* ================= โครงการและการส่งมอบ — ClickUp (สถานะ/แผน) + TRCloud (เอกสารเงิน) ================= */
  /* ข้อมูล: data/projects.json จาก scripts/import_projects.py · ทะเบียน Project ID: config/project_registry.csv
     หน่วยนับ: "โครงการ" = รายการประเภทโครงการในทะเบียน · "งาน" = งาน ClickUp · "รายการ" = ทุกประเภทในทะเบียน */
  var PJ_KINDS = ['โครงการ', 'โอกาสธุรกิจ/สัญญา', 'งานศึกษา', 'งานกฎหมาย', 'แผนงานธุรกิจ', 'งานบริหารองค์กร'];
  var PJ_CO = { STG: 'STG', STP: 'STP', TWP: 'TWP', JOINT: 'โครงการร่วม', PENDING: 'รอยืนยันบริษัท' };
  var PJ_ST_ORDER = { 'กำลังดำเนินการ': 0, 'ยังไม่เริ่ม': 1, 'พักไว้': 2, 'เสร็จ': 3, 'ยกเลิก': 4 };
  var CU_ST = { 'complete': 'เสร็จ', 'in progress': 'กำลังทำ', 'not started': 'ยังไม่เริ่ม', 'on hold': 'พักไว้', 'cancelled': 'ยกเลิก' };
  function pjDays(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function pjDate(iso) { return iso ? S.thDate(S.dayOf(iso)) : '–'; }
  function pjInScope(p, SS) {
    var c = SS.pjCo || '';
    if (c === 'JOINT' || c === 'PENDING') { if (p.co !== c) return false; }
    else if (c) { if (!(p.co === c || (p.co === 'JOINT' && p.cos.indexOf(c) >= 0))) return false; }
    if (SS.pjStation && !p.stations.some(function (s) { return s.id === SS.pjStation; })) return false;
    if (SS.pjKind && p.kind !== SS.pjKind) return false;
    if (SS.pjReg && p.reg !== SS.pjReg) return false;
    if (SS.pjStatus === 'overdue') { if (!p.n_over) return false; }
    else if (SS.pjStatus && p.status !== SS.pjStatus) return false;
    return true;
  }
  function pjCoLabel(p) { return p.co === 'JOINT' ? 'โครงการร่วม (' + p.cos.join(' + ') + ')' : PJ_CO[p.co] || p.co; }
  var Project = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, D = S.data.projects || { projects: [] };
        if (SS.pjKind === undefined) SS.pjKind = 'โครงการ';
        var stations = new Map();
        D.projects.forEach(function (p) { p.stations.forEach(function (s) { stations.set(s.id, (s.co ? s.co + ' · ' : '') + s.name); }); });
        return { rows: [[
          { label: 'บริษัท', options: function () { return [['', 'ทั้งกลุ่ม'], ['STG', 'STG'], ['STP', 'STP'], ['TWP', 'TWP'], ['JOINT', 'โครงการร่วม'], ['PENDING', 'รอยืนยันบริษัท']]; },
            get: function () { return SS.pjCo || ''; }, set: function (v) { SS.pjCo = v; } },
          { label: 'สาขา', flex: '1 1 220px', options: function () { return [['', 'ทุกสาขา (รวมรายการที่ไม่ระบุสาขา)']].concat(Array.from(stations).sort(function (a, b) { return a[1].localeCompare(b[1]); })); },
            get: function () { return SS.pjStation || ''; }, set: function (v) { SS.pjStation = v; } },
          { label: 'ประเภท', options: function () { return [['', 'ทุกประเภท']].concat(PJ_KINDS.map(function (k) { return [k, k]; })); },
            get: function () { return SS.pjKind === undefined ? 'โครงการ' : SS.pjKind; }, set: function (v) { SS.pjKind = v; } },
          { label: 'สถานะ', options: function () { return [['', 'ทุกสถานะ'], ['overdue', 'มีงานเกินกำหนด'], ['กำลังดำเนินการ', 'กำลังดำเนินการ'], ['ยังไม่เริ่ม', 'ยังไม่เริ่ม'], ['พักไว้', 'พักไว้'], ['เสร็จ', 'เสร็จ'], ['ยกเลิก', 'ยกเลิก']]; },
            get: function () { return SS.pjStatus || ''; }, set: function (v) { SS.pjStatus = v; } },
          { label: 'ทะเบียน', options: function () { return [['', 'ยืนยันแล้ว + รอยืนยัน'], ['confirmed', 'ยืนยันแล้วเท่านั้น'], ['proposed', 'รอยืนยัน (คู่ที่เสนอ)']]; },
            get: function () { return SS.pjReg || ''; }, set: function (v) { SS.pjReg = v; } }]],
          reset: function () { SS.pjCo = ''; SS.pjStation = ''; SS.pjKind = 'โครงการ'; SS.pjStatus = ''; SS.pjReg = ''; },
          note: function () {
            var m = (S.data.projects || {}).meta || {};
            return 'วันอ้างอิง ' + pjDate(m.asof) + ' (เวลา Asia/Bangkok) · งานเกินกำหนด = ยังไม่เสร็จ/ไม่ยกเลิก และกำหนดส่งก่อนวันอ้างอิง'
              + ' · ตัวกรองชุดนี้ใช้กับ KPI ตาราง Insight ยอดเงิน และไฟล์ CSV ของหน้านี้ทั้งหมด · บริษัท "STG" รวมโครงการร่วมที่ STG มีส่วน'; } };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, SS = S.S, self = this, D = S.data.projects;
        if (!D) return Object.assign(th, { pt: stamp(), pj: { empty: true, emptyMsg: 'ยังไม่มีไฟล์ทะเบียนโครงการ — รัน python3 scripts/import_projects.py', kpis: [], rows: [], insights: [], fin: { cos: [], docs: [] }, cov: { rows: [], excl: [], checks: [] }, sel: null, hasSel: false } });
        if (SS.pjKind === undefined) SS.pjKind = 'โครงการ';
        var asof = D.meta.asof, st = this.state || {};
        var all = D.projects;
        var list = all.filter(function (x) { return pjInScope(x, SS); })
          .sort(function (a, b) { return (b.n_over - a.n_over) || (PJ_ST_ORDER[a.status] - PJ_ST_ORDER[b.status]) || a.pid.localeCompare(b.pid); });
        var ids = new Set(list.map(function (x) { return x.pid; }));
        var T = D.tasks.filter(function (t) { return ids.has(t.pid); });
        var proj = list.filter(function (x) { return x.kind === 'โครงการ'; });
        var cnt = function (f) { return S.fmt(Math.round(proj.filter(f).length * p), 0); };
        var nProp = list.filter(function (x) { return x.reg !== 'confirmed'; }).length;
        var regNote = function (f) { var a = proj.filter(f), u = a.filter(function (x) { return x.reg !== 'confirmed'; }).length; return u ? 'รวม ' + u + ' โครงการที่ยังรอยืนยันในทะเบียน' : 'ยืนยันในทะเบียนครบ'; };
        var over = T.filter(function (t) { return t.overdue; }), nodue = T.filter(function (t) { return t.nodue; });
        var kpis = [
          { label: 'โครงการยืนยันแล้ว', value: cnt(function (x) { return x.reg === 'confirmed'; }), unit: 'โครงการ', color: '#1E7A46',
            note: 'จาก ' + proj.length + ' โครงการในตัวกรอง · ยืนยันโดยเจ้าของโครงการใน config/project_registry.csv' },
          { label: 'กำลังดำเนินการ', value: cnt(function (x) { return x.status === 'กำลังดำเนินการ' || x.status === 'ยังไม่เริ่ม' || x.status === 'พักไว้'; }), unit: 'โครงการ', color: '#3E4A7C',
            note: 'รวมยังไม่เริ่ม/พักไว้ · ' + regNote(function (x) { return x.status !== 'เสร็จ' && x.status !== 'ยกเลิก'; }) },
          { label: 'เสร็จ', value: cnt(function (x) { return x.status === 'เสร็จ'; }), unit: 'โครงการ', color: '#6DC24D',
            note: 'งานหลักปิดครบ · ในนี้ยังมีงานย่อยค้าง ' + proj.filter(function (x) { return x.status === 'เสร็จ' && x.closed_with_open.length; }).length + ' โครงการ · ยกเลิก ' + proj.filter(function (x) { return x.status === 'ยกเลิก'; }).length + ' โครงการ (แยกจากเสร็จ)' },
          { label: 'งานเกินกำหนด', value: S.fmt(Math.round(over.length * p), 0), unit: 'งาน', color: over.length ? '#B42318' : '#6DC24D',
            note: 'ใน ' + list.filter(function (x) { return x.n_over; }).length + ' รายการ · นับทุกระดับงานย่อย' },
          { label: 'งานไม่มีกำหนดส่ง', value: S.fmt(Math.round(nodue.length * p), 0), unit: 'งาน', color: nodue.length ? '#F5B82E' : '#6DC24D',
            note: 'งานที่ยังเปิดอยู่แต่ไม่ได้ใส่ due date ใน ClickUp' },
          { label: 'รายการรอยืนยัน', value: S.fmt(Math.round(nProp * p), 0), unit: 'รายการ', color: nProp ? '#F5B82E' : '#6DC24D',
            note: 'ทุกประเภทในตัวกรอง · ในจำนวนนี้รอยืนยันบริษัท ' + list.filter(function (x) { return x.co === 'PENDING'; }).length + ' รายการ' }
        ];

        /* ---------- ตาราง ---------- */
        var stPill = function (s) { return s === 'เสร็จ' ? PILL_OK : s === 'ยกเลิก' || s === 'พักไว้' ? PILL_NA : s === 'ยังไม่เริ่ม' ? PILL_WAIT : PILL(['#E4E7F2', '#3E4A7C']); };
        var sel = st.pjSel && ids.has(st.pjSel) ? st.pjSel : (list[0] || {}).pid;
        var rows = list.map(function (x) {
          var dueLate = x.overdue_project ? pjDays(x.due, asof) : 0;
          var pct = x.sub_total ? x.sub_done / x.sub_total : 0;
          return { pid: x.pid, name: x.name, kind: x.kind, reg: x.reg === 'confirmed' ? 'ยืนยันแล้ว' : 'รอยืนยัน', regSt: x.reg === 'confirmed' ? PILL_OK : PILL_WAIT,
            co: pjCoLabel(x), stations: x.stations.length ? x.stations.map(function (s) { return s.name; }).join(', ') : 'ไม่ระบุสาขา',
            owner: x.owners.length ? x.owners.join(', ') : 'ไม่ระบุ', status: x.closed_with_open.length ? x.status + ' · งานย่อยค้าง ' + x.closed_with_open.reduce(function (a, c) { return a + c.open.length; }, 0) : x.status, stSt: x.closed_with_open.length ? PILL_WAIT : stPill(x.status),
            due: x.due ? pjDate(x.due) : 'ไม่มีกำหนด', dueNote: dueLate ? 'เกิน ' + dueLate + ' วัน' : (x.due ? '' : ''), dueSt: 'font-size: 13px; font-weight: 600; color: ' + DOWN,
            next: x.next ? x.next.name : (x.status === 'เสร็จ' ? 'ปิดครบแล้ว' : '–'), nextDue: x.next ? (x.next.due ? (x.next.overdue ? '⚠ ' : '') + pjDate(x.next.due) : 'ไม่มีกำหนด') : '',
            nextSt: 'font-size: 13px; color: ' + (x.next && x.next.overdue ? DOWN + '; font-weight: 600' : 'var(--muted)'),
            sub: x.sub_done + '/' + x.sub_total + ' ' + x.sub_basis, bar: 'height: 6px; border-radius: 3px; background: var(--brand); width: ' + (pct * 100 * p).toFixed(1) + '%',
            over: x.n_over ? x.n_over + ' งานเกินกำหนด' : '', updated: pjDate(x.updated), url: x.roots.length ? 'https://app.clickup.com/t/' + x.roots[0] : '',
            rowSt: 'border-bottom: 1px solid var(--line); background: ' + (x.pid === sel ? 'var(--tint)' : 'transparent'),
            pick: function () { self.setState({ pjSel: x.pid }); } };
        });

        /* ---------- รายละเอียดโครงการที่เลือก ---------- */
        var X = list.filter(function (x) { return x.pid === sel; })[0];
        var F = D.finance.filter(function (f) { return ids.has(f.pid) || (!f.pid && (!SS.pjCo || SS.pjCo === f.co)); });
        var money = function (v) { return S.fmt(v, 2); };
        var detail = null;
        if (X) {
          var xt = D.tasks.filter(function (t) { return t.pid === X.pid; });
          var kids = {}; xt.forEach(function (t) { if (t.parent) (kids[t.parent] = kids[t.parent] || []).push(t); });
          var inX = new Set(xt.map(function (t) { return t.id; })), byDue = function (a, b) { return (a.due || '9').localeCompare(b.due || '9'); };
          var ordered = [], walk = function (pid, lvl) { (kids[pid] || []).sort(byDue).forEach(function (t) { ordered.push([t, lvl]); walk(t.id, lvl + 1); }); };
          xt.filter(function (t) { return !inX.has(t.parent); }).sort(byDue).forEach(function (t) { ordered.push([t, 0]); walk(t.id, 1); });
          var xf = D.finance.filter(function (f) { return f.pid === X.pid; });
          var fc = X.fin.confirmed, fp = X.fin.proposed;
          detail = {
            pid: X.pid, name: X.name, kind: X.kind, deliverable: X.deliverable || '–', co: pjCoLabel(X), type: X.type,
            stations: X.stations.length ? X.stations.map(function (s) { return s.name + ' (' + s.id + ')'; }).join(', ') : 'ไม่ระบุสาขาใน ClickUp',
            reg: X.reg === 'confirmed' ? 'ยืนยันแล้ว โดย ' + X.confirmed_by + ' เมื่อ ' + X.confirmed_at : 'รอยืนยัน · เสนอโดย ' + X.proposed_by + ' เมื่อ ' + X.proposed_at,
            regSt: X.reg === 'confirmed' ? PILL_OK : PILL_WAIT, reason: X.reason, evidence: X.evidence, lists: X.lists.join(' · '),
            sub: X.sub_total ? S.fmt(X.sub_done / X.sub_total * 100, 0) + '% (' + X.sub_done + '/' + X.sub_total + ' ' + X.sub_basis + ' ไม่นับงานยกเลิก)' : 'ไม่มีงานย่อย',
            site: X.site.pct == null ? 'ยังไม่มีค่าที่เจ้าของโครงการยืนยัน' : S.fmt(X.site.pct, 0) + '% · ยืนยันโดย ' + X.site.by + ' (' + X.site.at + ')',
            util: 'ข้อมูลไม่พอ — ClickUp ไม่มีชั่วโมงใช้งานจริงและชั่วโมงที่พร้อมใช้งาน',
            money: [
              { label: 'งบอนุมัติ', c: 'ไม่มีในระบบ', p: 'ไม่มีในระบบ', note: 'ช่อง Budget ใน ClickUp ว่าง และเอกสาร TRCloud ไม่มีรหัสโครงการ' },
              { label: 'มูลค่า PO / ภาระผูกพัน (ก่อน VAT)', c: money(fc.po), p: money(fp.po), note: 'จาก PO ที่จับคู่' },
              { label: 'ยอดบันทึกบัญชี AP (ก่อน VAT)', c: money(fc.booked), p: money(fp.booked), note: 'AP ที่อ้างเลข PO — ไม่บวกซ้ำกับ PO' },
              { label: 'จ่ายแล้ว (รวม VAT ตาม AP)', c: money(fc.paid), p: money(fp.paid), note: 'ช่อง payment ของ AP' },
              { label: 'ภาระคงเหลือ = PO − AP', c: money(fc.open), p: money(fp.open), note: 'ยังไม่ตั้งหนี้' }],
            docs: xf.map(function (f) { return { doc: f.co + ' · ' + f.doc, date: pjDate(f.date), po: money(f.po), booked: money(f.booked), paid: money(f.paid),
              aps: f.aps.length ? f.aps.join(', ') : 'ยังไม่มี AP', status: f.status === 'confirmed' ? 'ยืนยันแล้ว' : 'คู่ที่เสนอ', stSt: f.status === 'confirmed' ? PILL_OK : PILL_WAIT, evidence: f.evidence, cls: f.cls }; }),
            hasDocs: xf.length > 0, noDocs: xf.length ? '' : 'ยังไม่พบเอกสาร PO/AP/EXP ใน TRCloud ที่จับคู่กับรายการนี้',
            tasks: ordered.map(function (o) { var t = o[0]; return { name: t.name, ind: 'padding: 8px 10px 8px ' + (10 + o[1] * 18) + 'px; border-bottom: 1px solid var(--line)' + (o[1] ? '' : '; font-weight: 600'),
              status: CU_ST[t.status] || t.status, stSt: t.status === 'complete' ? PILL_OK : t.status === 'cancelled' ? PILL_NA : t.overdue ? PILL_BAD : PILL_WAIT,
              due: t.due ? pjDate(t.due) + (t.overdue ? ' · เกิน ' + pjDays(t.due, asof) + ' วัน' : '') : (t.status === 'complete' || t.status === 'cancelled' ? '–' : 'ไม่มีกำหนด'),
              dueSt: 'padding: 8px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; ' + (t.overdue ? 'color: ' + DOWN + '; font-weight: 600' : 'color: var(--muted)'),
              owner: t.owners.join(', ') || '–', note: t.remark || t.note || '', url: t.url }; }),
            url: X.roots.length ? 'https://app.clickup.com/t/' + X.roots[0] : ''
          };
        }

        /* ---------- Insight (ตรวจสอบได้ พร้อมหลักฐาน) ---------- */
        var ins = [], link = function (t) { return { label: t.name, href: t.url }; };
        var od = list.filter(function (x) { return x.n_over; });
        if (od.length) ins.push({ title: 'Milestone เกินกำหนด', fig: od.reduce(function (s, x) { return s + x.n_over; }, 0) + ' งาน · ' + od.length + ' รายการ',
          body: od.slice(0, 4).map(function (x) { var t = T.filter(function (t) { return t.pid === x.pid && t.overdue; }).sort(function (a, b) { return a.due.localeCompare(b.due); })[0];
            return x.pid + ' ' + x.name + (x.stations.length ? ' (' + x.stations.map(function (s) { return s.name; }).join(', ') + ')' : '') + ': "' + t.name + '" กำหนด ' + pjDate(t.due) + ' เกิน ' + pjDays(t.due, asof) + ' วัน'; }).join(' · '),
          links: od.slice(0, 4).map(function (x) { return link(T.filter(function (t) { return t.pid === x.pid && t.overdue; }).sort(function (a, b) { return a.due.localeCompare(b.due); })[0]); }) });
        var cwo = list.filter(function (x) { return x.closed_with_open.length; });
        if (cwo.length) ins.push({ title: 'งานหลักปิดแล้ว แต่งานย่อยยังเปิดอยู่', fig: cwo.reduce(function (s, x) { return s + x.closed_with_open.reduce(function (a, c) { return a + c.open.length; }, 0); }, 0) + ' งานย่อย',
          body: cwo.map(function (x) { return x.closed_with_open.map(function (c) { return x.pid + ' "' + c.name + '" ปิดแล้ว แต่ยังเปิด: ' + c.open.join(', '); }).join(' · '); }).join(' · ') + ' — ควรให้เจ้าของงานปิดหรือย้ายงานย่อยให้สถานะตรงกับหน้างาน',
          links: cwo.map(function (x) { return { label: x.pid + ' ใน ClickUp', href: 'https://app.clickup.com/t/' + x.closed_with_open[0].id }; }) });
        var unl = F.filter(function (f) { return f.status === 'unlinked'; });
        if (unl.length) ins.push({ title: 'เอกสารลงทุน/ปรับปรุงที่ยังไม่ระบุโครงการ', fig: unl.length + ' PO · ' + S.mb(unl.reduce(function (s, f) { return s + f.po; }, 0)) + ' (ก่อน VAT)',
          body: 'PO ผู้รับเหมาปรับปรุงสถานีใน TRCloud ' + unl.map(function (f) { return f.doc; }).slice(0, 8).join(', ') + (unl.length > 8 ? ' และอีก ' + (unl.length - 8) + ' ฉบับ' : '') + ' ไม่มีรหัสโครงการและไม่มีงาน ClickUp ที่ตรงสาขา — ฝ่ายบัญชี/วิศวกรรมควรระบุโครงการหรือยืนยันว่าเป็นงานซ่อมบำรุง',
          links: [] });
        var prop = F.filter(function (f) { return f.status === 'proposed' && ids.has(f.pid); });
        if (prop.length) ins.push({ title: 'คู่เอกสาร–โครงการที่รอบัญชียืนยัน', fig: prop.length + ' PO · ' + S.mb(prop.reduce(function (s, f) { return s + f.po; }, 0)),
          body: prop.map(function (f) { return f.doc + ' → ' + f.pid + ' (' + f.evidence + ')'; }).join(' · ') + ' — ยังไม่รวมเข้ายอดโครงการจนกว่าจะยืนยัน', links: [] });
        var nd = list.filter(function (x) { return x.n_nodue && x.status !== 'เสร็จ'; });
        if (nd.length) ins.push({ title: 'งานที่ยังเปิดแต่ไม่มีกำหนดส่ง', fig: nd.reduce(function (s, x) { return s + x.n_nodue; }, 0) + ' งาน',
          body: nd.map(function (x) { return x.pid + ' ' + x.n_nodue + ' งาน'; }).join(' · ') + ' — ติดตามความล่าช้าไม่ได้จนกว่าจะใส่ due date', links: nd.slice(0, 3).map(function (x) { var t = T.filter(function (t) { return t.pid === x.pid && t.nodue; })[0]; return link(t); }) });
        var dup = list.filter(function (x) { return /ซ้ำ/.test(x.reason); });
        if (dup.length) ins.push({ title: 'รวมงานชื่อซ้ำแล้ว ไม่นับซ้ำ', fig: dup.length + ' รายการ', body: dup.map(function (x) { return x.pid + ': ' + x.reason; }).join(' · '), links: [] });
        var insights = ins.map(function (i, k) { i.n = k + 1; i.hasLinks = i.links.length > 0; return i; });

        /* ---------- เงินตามบริษัทที่ลงบัญชี ---------- */
        var cos = ['STG', 'STP', 'TWP'].map(function (co) {
          var r = F.filter(function (f) { return f.co === co; }), tr = (D.coverage.trcloud || {})[co] || {};
          var sm = function (k, s) { return r.filter(function (f) { return f.status === s; }).reduce(function (a, f) { return a + f[k]; }, 0); };
          return { co: co, chip: chip(co), status: tr.status === 'ok' ? 'โหลดสำเร็จ' : 'โหลดไม่สำเร็จ', stSt: tr.status === 'ok' ? PILL_OK : PILL_BAD,
            fetched: tr.fetched_at ? tr.fetched_at.slice(0, 16).replace('T', ' ') : '–',
            conf: money(sm('po', 'confirmed')), prop: money(sm('po', 'proposed')), unl: money(sm('po', 'unlinked')), booked: money(sm('booked', 'proposed') + sm('booked', 'confirmed') + sm('booked', 'unlinked')),
            n: r.length ? r.length + ' เอกสาร' : 'ไม่พบเอกสารที่เกี่ยวกับโครงการ' };
        });
        var STL = { confirmed: 'ยืนยันแล้ว', proposed: 'คู่ที่เสนอ', unlinked: 'ยังไม่เชื่อม', not_relevant: 'ไม่เกี่ยวข้อง' };
        var docs = F.map(function (f) { return { co: f.co, doc: f.doc, date: pjDate(f.date), note: f.note, pid: f.pid || '–', status: STL[f.status], cls: f.cls,
          stSt: f.status === 'confirmed' ? PILL_OK : f.status === 'proposed' ? PILL_WAIT : f.status === 'unlinked' ? PILL_BAD : PILL_NA,
          po: money(f.po), booked: money(f.booked), paid: money(f.paid), open: money(f.open) }; });

        /* ---------- ความครอบคลุมของข้อมูล ---------- */
        var cv = D.coverage, cu = cv.clickup;
        var covRows = [{ src: 'ClickUp · Space ' + cu.space, at: cu.fetched_at.slice(0, 16).replace('T', ' '), st: 'โหลดสำเร็จ', stSt: PILL_OK,
          note: cu.raw + ' รายการ (ตัดซ้ำ ' + cu.dups + ') · ในขอบเขต ' + cu.in_scope + ' · นอกขอบเขต ' + cu.excluded + ' · ยังไม่ผูก Project ID ' + cu.unmapped + ' · ' + cu.note }]
          .concat(['STG', 'STP', 'TWP'].map(function (co) { var t = cv.trcloud[co] || {}; return { src: 'TRCloud ' + co, at: t.fetched_at ? t.fetched_at.slice(0, 16).replace('T', ' ') : '–',
            st: t.status === 'ok' ? 'โหลดสำเร็จ' : 'โหลดไม่สำเร็จ', stSt: t.status === 'ok' ? PILL_OK : PILL_BAD, note: 'PO ' + (t.po || 0) + ' · AP ' + (t.ap || 0) + ' · ' + (t.queries || []).join(' · ') }; }));
        var byCo = Object.keys(cu.by_company).map(function (k) { return (PJ_CO[k] || k) + ' ' + cu.by_company[k]; }).join(' · ');

        var csvProj = function () { S.csv('STAR_ทะเบียนโครงการ.csv', ['Project ID', 'ประเภท', 'ชื่อ', 'บริษัท', 'สาขา', 'เจ้าของ', 'สถานะ', 'กำหนดส่ง', 'milestone ถัดไป', 'กำหนด milestone', 'งานย่อยเสร็จ', 'งานย่อยทั้งหมด', 'งานเกินกำหนด', 'งานไม่มีกำหนด', 'อัปเดตล่าสุด', 'ทะเบียน', 'ผู้ยืนยัน', 'วันที่ยืนยัน', 'เหตุผล', 'หลักฐาน', 'PO คู่ที่เสนอ', 'PO ยืนยันแล้ว', 'ลิงก์ ClickUp', 'วันอ้างอิง'],
          list.map(function (x) { return [x.pid, x.kind, x.name, pjCoLabel(x), x.stations.map(function (s) { return s.name; }).join(' / '), x.owners.join(' / '), x.status, x.due || '', x.next ? x.next.name : '', x.next && x.next.due || '',
            x.sub_done, x.sub_total, x.n_over, x.n_nodue, x.updated || '', x.reg, x.confirmed_by || '', x.confirmed_at || '', x.reason, x.evidence, x.fin.proposed.po.toFixed(2), x.fin.confirmed.po.toFixed(2),
            x.roots.length ? 'https://app.clickup.com/t/' + x.roots[0] : '', asof]; })); };
        var csvTasks = function () { S.csv('STAR_งานโครงการ.csv', ['Project ID', 'Task ID', 'งาน', 'List', 'งานแม่', 'สถานะ', 'กำหนดส่ง', 'เกินกำหนด', 'ไม่มีกำหนด', 'ผู้รับผิดชอบ', 'อัปเดตล่าสุด', 'ลิงก์', 'วันอ้างอิง'],
          T.map(function (t) { return [t.pid, t.id, t.name, t.list, t.parent || '', CU_ST[t.status] || t.status, t.due || '', t.overdue ? 'ใช่' : '', t.nodue ? 'ใช่' : '', t.owners.join(' / '), t.updated || '', t.url, asof]; })); };
        var csvDocs = function () { S.csv('STAR_เอกสารเงินโครงการ.csv', ['บริษัทที่ลงบัญชี', 'ประเภท', 'เลขที่', 'Line', 'วันที่', 'รายละเอียด', 'Project ID', 'สัดส่วน %', 'สถานะการจับคู่', 'ประเภทต้นทุน', 'PO ก่อน VAT', 'AP ก่อน VAT', 'จ่ายแล้ว (รวม VAT)', 'ภาระคงเหลือ', 'AP ที่อ้าง PO', 'หลักฐาน', 'ผู้ยืนยัน', 'วันที่ยืนยัน'],
          F.map(function (f) { return [f.co, f.type, f.doc, f.line, f.date, f.note, f.pid || '', f.pct, STL[f.status], f.cls, f.po.toFixed(2), f.booked.toFixed(2), f.paid.toFixed(2), f.open.toFixed(2), f.aps.join(' / '), f.evidence, f.cby || '', f.cat || '']; })); };

        return Object.assign(th, { pt: { stamp: 'ClickUp ดึง ' + pjDate(cu.fetched_at.slice(0, 10)) + ' ' + cu.fetched_at.slice(11, 16) + ' · TRCloud (เอกสารจัดซื้อ) ' + ['STG', 'STP', 'TWP'].map(function (c) { var t = cv.trcloud[c] || {}; return c + ' ' + (t.fetched_at ? pjDate(t.fetched_at.slice(0, 10)) + ' ' + t.fetched_at.slice(11, 16) : 'ไม่มีข้อมูล'); }).join(' · ') + ' · เวลาไทย' }, pj: {
          empty: false, asof: pjDate(asof), kpis: kpis, rows: rows, hasRows: rows.length > 0, noRows: rows.length ? '' : 'ไม่มีรายการตามตัวกรอง',
          tableSub: list.length + ' รายการ · เรียงตามจำนวนงานเกินกำหนด แล้วตามสถานะ · กดแถวเพื่อดูรายละเอียดและยอดเงิน',
          banner: nProp ? 'ทะเบียนนี้ยังเป็นฉบับเสนอ: ' + nProp + ' จาก ' + list.length + ' รายการในตัวกรองรอเจ้าของโครงการยืนยัน — KPI "ยืนยันแล้ว" นับเฉพาะรายการที่มีผู้ยืนยันและวันที่ยืนยันในทะเบียน' : '',
          hasBanner: nProp > 0, sel: detail, hasSel: !!detail,
          insights: insights, hasInsights: insights.length > 0,
          fin: { cos: cos, docs: docs, hasDocs: docs.length > 0, note: 'ยอดกลุ่มเป็นผลรวมตามเอกสารของแต่ละบริษัท ยังไม่ผ่านการตัดรายการระหว่างบริษัท · ประเภทต้นทุน (สินทรัพย์/งานระหว่างก่อสร้าง/ค่าใช้จ่าย) รอฝ่ายบัญชีระบุ · รวมเข้ายอดโครงการเฉพาะคู่ที่ยืนยันแล้ว' },
          cov: { rows: covRows, byCo: 'บริษัทเจ้าของจากทะเบียน (ทุกประเภท): ' + byCo, finding: cv.trcloud_finding,
            excl: D.excluded.map(function (e) { return { name: e.name, n: e.n + ' งาน', reason: e.reason, by: e.by + ' · ' + e.at }; }),
            checks: D.checks.length ? D.checks : ['ผ่าน: ไม่มี Task ID ซ้ำ · ทุกงานในขอบเขตผูก Project ID แล้ว · จัดสรรเอกสารไม่เกิน 100% · AP ไม่เกินมูลค่า PO'] },
          csvProj: csvProj, csvTasks: csvTasks, csvDocs: csvDocs } });
      }
    };
  };

  /* ================= สถานะข้อมูล: ความครบถ้วนรายหน่วย + ความพร้อม KPI ================= */
  var PILL = function (c) { return 'font-size: 12px; font-weight: 600; padding: 2px 9px; border-radius: 999px; white-space: nowrap; background: ' + c[0] + '; color: ' + c[1]; };
  var PILL_OK = PILL(['#E3F2E8', '#1E7A46']), PILL_WAIT = PILL(['#FDF1D3', '#7A5300']), PILL_BAD = PILL(['#FCE4E1', '#B42318']), PILL_NA = PILL(['var(--tint)', 'var(--muted)']);
  var Issues = function (Base) {
    return class extends Base {
      renderVals() {
        var th = this.__theme(), base = super.renderVals() || {};
        var end = S.MAXDAY, start = Math.max(0, end - 29);
        var rows = S.U.map(function (u, i) {
          var last = S.unitLast[i], days = S.unitDaysIn(i, start, end), miss = S.unitGaps(i, start, end).filter(function (d) { return d <= last; }).length;
          var st, sty;
          if (last < 0) { st = 'ไม่พบรายการ'; sty = PILL_NA; }
          else if (last >= end - 1) { st = miss ? 'ขาด ' + miss + ' วัน' : 'เป็นปัจจุบัน'; sty = miss ? PILL_BAD : PILL_OK; }
          else if (last >= end - 4) { st = 'ช้า ' + (end - last) + ' วัน'; sty = PILL_WAIT; }
          else { st = 'ค้าง ' + (end - last) + ' วัน'; sty = PILL_BAD; }
          return { co: u.company, unit: S.unitLabel(u), src: u.expected_source || 'ไม่ระบุ',
            last: last < 0 ? '–' : S.thDate(last), days: last < 0 ? '–' : days + ' / 30', status: st, stStyle: sty,
            _lag: last < 0 ? 999 : end - last, _miss: miss, _days: days };
        }).sort(function (a, b) { return b._lag - a._lag || b._miss - a._miss || a.co.localeCompare(b.co); });
        var nOk = rows.filter(function (r) { return r._lag <= 1 && !r._miss; }).length;
        var nLate = rows.filter(function (r) { return r._lag < 900 && (r._lag > 1 || r._miss); }).length;
        var nNone = rows.filter(function (r) { return r._lag >= 900; }).length;
        var cov = {
          sub: 'นับจากเอกสารขายจริงในชุดข้อมูล · เอกสารล่าสุดของทั้งกลุ่ม ' + S.thDate(end) + ' · หน้าต่างที่ใช้ตรวจ ' + S.thDate(start) + '–' + S.thDate(end),
          caveat: 'ไม่มีเอกสารไม่เท่ากับยอดขายเป็นศูนย์ และข้อมูลยังไม่ครบไม่เท่ากับยอดขายลดจริง — สาขาที่ขึ้นว่า "ค้าง" ให้ตรวจการลงยอดก่อนนำไปเทียบเป้าหรือเทียบเดือน',
          sum: [{ label: 'หน่วยที่เป็นปัจจุบัน', value: nOk + ' / ' + rows.length, color: '#6DC24D', note: 'มีเอกสารภายใน 1 วันล่าสุดและไม่ขาดวัน' },
                { label: 'หน่วยที่ลงยอดช้า', value: String(nLate), color: '#F5B82E', note: 'มีเอกสารแล้วแต่ไม่ถึงวันล่าสุด' },
                { label: 'หน่วยที่ไม่พบรายการ', value: String(nNone), color: '#C49A76', note: 'อยู่ในทะเบียนสาขาแต่ยังไม่มีเอกสารในชุดนี้' }],
          rows: rows,
          csv: function () { S.csv('STAR_ความครบถ้วนรายหน่วย.csv', ['บริษัท', 'สาขา · ธุรกิจ', 'แหล่งที่คาด', 'เอกสารล่าสุด', 'วันที่มีเอกสารใน 30 วันล่าสุด', 'สถานะ'],
            rows.map(function (r) { return [r.co, r.unit, r.src, r.last, r._days, r.status]; })); }
        };
        var R = function (g, k, s, w) { return { group: g, kpi: k, status: s, why: w,
          stStyle: s === 'ใช้ได้แล้ว' ? PILL_OK : s === 'รอยืนยัน' ? PILL_WAIT : s === 'ไม่เหมาะกับบริบท' ? PILL_NA : PILL_BAD }; };
        var ready = [
          R('Executive', 'Revenue (ยอดขายก่อน VAT หักใบลดหนี้)', 'ใช้ได้แล้ว', 'IV3 + CN3 รายบรรทัดของทั้งสามบริษัท · กันเอกสารซ้ำด้วย บริษัท+รายงาน+item_id'),
          R('Executive', 'Profit (EBITDA / กำไรสุทธิ)', 'ใช้ได้แล้ว', 'หน้าการเงินใช้งบทดลอง TRCloud รายเดือนทั้งสามบริษัท · เดือนที่บัญชียังไม่ปิดงวดติดป้าย "เบื้องต้น"'),
          R('Executive', 'Cash / Cash Flow', 'รอข้อมูล', 'รายงาน Bank Statement ไม่คืนรายการในช่วงที่ตรวจ · ยอดขายเงินสดไม่ใช่เงินสดคงเหลือ และยอดทะเบียนธนาคารไม่ใช่เงินพร้อมใช้'),
          R('Executive', 'Pipeline', 'รอข้อมูล', 'ไม่พบเอกสาร lead ใน connection ที่ตรวจ · SO อย่างเดียวไม่ใช่ pipeline'),
          R('Executive', 'New Customers', 'รอยืนยัน', 'ต้องตกลงนิยามก่อน — บัญชีเงินสดรวมไม่ใช่ลูกค้าหนึ่งราย และลูกค้าที่เพิ่งปรากฏในชุดข้อมูลอาจไม่ใช่ลูกค้าใหม่จริง'),
          R('Sales', 'ยอดขาย ปริมาณ ราคาเฉลี่ย และ mix', 'ใช้ได้แล้ว', 'แยกน้ำมัน LPG NGV Non-Oil และค้าปลีก/ค้าส่ง · ปริมาณรวมเฉพาะบรรทัดที่หน่วยตรงกับกฎสินค้า'),
          R('Sales', 'MoM', 'ใช้ได้แล้ว', 'เทียบช่วงยาวเท่ากันก่อนหน้า และเตือนเมื่อช่วงที่เลือกยังไม่จบเดือน'),
          R('Sales', 'YoY', 'รอข้อมูล', 'ปี 2568 ใน TRCloud มีเฉพาะรายการยกยอดลูกหนี้ · ที่ใช้ได้ตอนนี้คือปริมาณ LPG หน้าร้านและน้ำมัน STP จากไฟล์ Operation และงบการเงิน TWP จาก Express'),
          R('Sales', 'Win Rate · Sales Cycle', 'รอข้อมูล', 'ต้องมี stage history, Won/Lost, วันที่เริ่ม–ปิด มูลค่า และผู้รับผิดชอบ'),
          R('Finance', 'Gross Profit / กำไรส่วนเกินรายสถานี', 'ใช้ได้แล้ว', 'งบกำไรขาดทุนแยกแผนกจาก TRCloud ทุกเดือน ทั้งสามบริษัท · ผลรวมกระทบยอดกับหน้าการเงินแล้ว · ต้นทุนที่ลงโดยไม่ระบุสถานีแสดงแยกไว้'),
          R('Finance', 'ลูกหนี้ค้าส่งและอายุหนี้', 'ใช้ได้แล้ว', 'get_receivable_due รายเอกสาร · แยกลูกหนี้ค้าส่งออกจากยอดรอ settlement'),
          R('Finance', 'เจ้าหนี้และกำหนดจ่าย', 'ใช้ได้แล้ว', 'get_payable_due รายเอกสาร'),
          R('Finance', 'Cash Flow ตามฐานรับจ่ายจริง', 'รอข้อมูล', 'ต้องมี statement ธนาคารและการแยกโอนภายในกลุ่มออกก่อน'),
          R('Project', 'สถานะโครงการ · งานล่าช้า · Resource Utilization', 'รอข้อมูล', 'ไม่มีทะเบียนโครงการ milestone หรือชั่วโมงทำงานในแหล่งที่เข้าถึงได้ (ดูหน้าโครงการ)'),
          R('Strategic', 'Growth ตามบริษัท ธุรกิจ สินค้า ช่องทาง', 'ใช้ได้แล้ว', 'คำนวณจากเอกสารขายตามตัวกรองเดียวกับทุกหน้า'),
          R('Strategic', 'Same-store growth', 'ใช้ได้แล้ว', 'เทียบเฉพาะหน่วยธุรกิจที่มีเอกสารทั้งสองช่วง · ยังไม่รวมวันเปิด–ปิดสาขาเพราะทะเบียนยังไม่มีวันที่'),
          R('Strategic', 'Market Segment', 'รอข้อมูล', 'ยังไม่มีทะเบียนกลุ่มลูกค้า/พื้นที่ที่ยืนยัน'),
          R('Strategic', 'Customer Lifetime Value', 'ไม่เหมาะกับบริบท', 'ยังไม่มีนิยามอายุลูกค้าและต้นทุนต่อลูกค้า · ยอดซื้อสะสมไม่ใช่ CLV'),
          R('ผลงานเทียบเป้า', 'เป้า ผลจริง Achievement รายสาขา/AM', 'ใช้ได้แล้ว', 'เป้าและการแบ่งเขตจากไฟล์ Operation (มีถึงเดือน ' + ((S.data.ops || {}).label || '–') + ') · ยอดจริงจาก TRCloud'),
          R('ผลงานเทียบเป้า', 'คะแนนความเสี่ยงรวม', 'ไม่เหมาะกับบริบท', 'ซ้ำกับงานฝ่ายความเสี่ยง — ใช้สถานะเทียบเป้าและความครบถ้วนของข้อมูลแทน')
        ];
        /* กฎแปลงหน่วย LPG และฐาน VAT — จาก config/lpg_factor.csv (data/lpg.json) */
        var L = S.lpg, ex = L && L.rows.length ? L.rows[0].factor : null;
        var lpg = !L ? { applies: 'ยังไม่มีไฟล์ค่าแปลงหน่วย (data/lpg.json) — รัน python3 scripts/build_lpg.py', formulas: [], rows: [], vat: '', example: '' } : {
          applies: L.applies, formulas: L.formulas, vat: L.vat_rule,
          example: ex ? ('ตัวอย่างทวนสูตร: ต้นทุน 24.64 บาท/กก. รวม VAT 7% · ก่อน VAT ต่อลิตร = 24.64 ÷ 1.07 ÷ ' + ex + ' ≈ ' + (24.64 / 1.07 / ex).toFixed(2) + ' บาท/ลิตร (เป็นตัวอย่างวิธีคิด ไม่ใช่ราคาหรืออัตราภาษีที่ตรึงไว้)') : '',
          rows: L.rows.map(function (r) {
            var sc = [r.co === '*' ? 'ทุกบริษัท' : r.co, r.station === '*' ? 'ทุกสาขา' : r.station, r.product === '*' ? 'ทุกสินค้า' : r.product].join(' · ');
            return { scope: sc, period: r.from + ' – ' + (r.to || 'ปัจจุบัน'), factor: S.fmt(r.factor, 2), source: r.source, by: r.by + (r.at ? ' (' + r.at + ')' : '') };
          })
        };
        /* ประเด็นข้อมูล ลูกค้าที่ระบุตัวได้ และยอดเอกสาร — จาก data/strat.json (คำนวณใหม่ทุกครั้งที่อัปเดต) */
        var D = S.data.strat || { issues: [], customers: [] }, ST = [['ไม่มีข้อมูล', PILL_NA], ['รอตรวจสอบ', PILL_WAIT], ['เรียบร้อย', PILL_OK]];
        var issues = D.issues.map(function (r, i) { return { n: i + 1, title: r[0], status: ST[r[1]][0], stStyle: ST[r[1]][1], body: r[2], action: r[3], hasAction: !!r[3] && r[1] !== 2, owner: r[4] }; });
        var own = function (re) { return D.issues.filter(function (r) { return r[1] !== 2 && re.test(r[4]); }).length; };
        var customers = D.customers.map(function (r) { return { name: r[0], code: r[1], cur: S.mb(r[2]), prev: r[3] ? S.mb(r[3]) : '–', diff: r[3] ? S.diffTxt(r[2], r[3]) : 'ไม่มียอดเดือนก่อน', c: r[2], p: r[3], style: NUM + 'font-weight: 500; color: ' + dcol(r[2] - r[3]) }; });
        var iss = {
          sum: 'รอตรวจสอบ ' + D.issues.filter(function (r) { return r[1] === 1; }).length + ' · ไม่มีข้อมูล ' + D.issues.filter(function (r) { return r[1] === 0; }).length + ' · เรียบร้อย ' + D.issues.filter(function (r) { return r[1] === 2; }).length,
          cust: D.label + ' เทียบ ' + D.prevLabel + ' · ไม่รวมลูกค้าเงินสด บัตร แพลตฟอร์ม และโปรโมชัน · ครอบคลุม ' + S.fmt(D.custShare, 1) + '% ของยอด ' + D.label + ' · 30 อันดับแรก',
          docHead: 'ทั้งกลุ่ม · ' + D.label, docN: S.fmt(D.nlines), docB: S.fmt(D.ndocs), docV: S.fmt(D.total, 2) };
        var cnt = { a: D.issues.filter(function (r) { return r[1] !== 2; }).length, b: own(/บัญชี/), c: own(/ไอที/), d: own(/ผู้บริหาร|Operation/) };
        var exp = {
          issues: function () { S.csv('STAR_ประเด็นข้อมูล.csv', ['ข้อ', 'ประเด็น', 'สถานะ', 'รายละเอียด', 'ควรทำ', 'ผู้รับผิดชอบ'], issues.map(function (i) { return [i.n, i.title, i.status, i.body, i.action, i.owner]; })); },
          customers: function () { S.csv('STAR_ลูกค้าที่ระบุตัวได้.csv', ['รหัส', 'ลูกค้า', D.label + ' (บาท)', D.prevLabel + ' (บาท)', 'ผลต่าง'], customers.map(function (c) { return [c.code, c.name, c.c.toFixed(2), c.p.toFixed(2), (c.c - c.p).toFixed(2)]; })); }
        };
        return Object.assign(base, th, { cov: cov, ready: ready, lpg: lpg, issues: issues, customers: customers, iss: iss, cnt: cnt, exp: exp });
      }
    };
  };

  /* ================= ปฏิบัติการ › ซ่อมบำรุงสถานี (Factorium) =================
     ข้อมูลจากไฟล์ส่งออกของระบบซ่อมบำรุง ไม่ใช่เอกสารบัญชี · ช่วงวันที่ของไฟล์ต่างจากข้อมูลขาย
     จึงมีตัวเลือกช่วงเวลาของตัวเอง แต่ใช้ตัวกรองบริษัท/สาขาร่วมกับหน้าอื่น */
  /* ช่วงวันที่ของหน้าซ่อมบำรุง: ช่วงสำเร็จรูป (30/90/365/ทั้งหมด) หรือกำหนดเอง — ทั้งสองแบบคิดเป็นช่วงวันเดียวกัน
     ขอบเขตมาจากช่วงวันที่ในไฟล์ Factorium เท่านั้น ไม่ขยายเกินข้อมูลที่มี */
  function maintWin() {
    var D = S.data.maint || {}, SS = S.S;
    var lo = D.from ? S.dayOf(D.from) : 0, hi = D.to ? S.dayOf(D.to) : lo;
    var a = lo, b = hi;
    if (SS.mtPeriod === 'custom') {
      a = typeof SS.mtFrom === 'number' ? SS.mtFrom : lo;
      b = typeof SS.mtTo === 'number' ? SS.mtTo : hi;
    } else if (SS.mtPeriod) a = Math.max(lo, hi - (+SS.mtPeriod) + 1);
    a = Math.max(lo, Math.min(hi, a)); b = Math.max(a, Math.min(hi, b));
    return { lo: lo, hi: hi, a: a, b: b, custom: SS.mtPeriod === 'custom' };
  }
  var Maint = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, D = S.data.maint || { rows: [] };
        var kinds = Array.from(new Set(D.rows.map(function (r) { return r.kind; }).filter(Boolean))).sort();
        var W = maintWin();
        /* ตั้งแต่/ถึง = วันที่แจ้งซ่อม · เลือกได้เฉพาะในช่วงที่ไฟล์ Factorium ครอบคลุม · แก้วันเองแล้วช่วงสำเร็จรูปจะเปลี่ยนเป็น "กำหนดเอง" */
        var dayField = function (key, label) {
          return { type: 'date', label: label, min: W.lo, max: W.hi,
            get: function () { var w = maintWin(); return key === 'mtFrom' ? w.a : w.b; },
            set: function (v) {
              v = Math.max(W.lo, Math.min(W.hi, v));
              var w = maintWin(); SS.mtPeriod = 'custom'; SS.mtFrom = w.a; SS.mtTo = w.b; SS[key] = v;
              if (key === 'mtFrom' && SS.mtTo < v) SS.mtTo = v;
              if (key === 'mtTo' && SS.mtFrom > v) SS.mtFrom = v;
            } };
        };
        return { rows: [[
          { label: 'ช่วงเวลา (วันที่แจ้งซ่อม)', flex: '1 1 220px', options: function () { return [['30', '30 วันล่าสุด'], ['90', '90 วันล่าสุด'], ['365', '12 เดือนล่าสุด'], ['', 'ทั้งหมดในไฟล์'], ['custom', 'กำหนดเอง']]; },
            get: function () { return SS.mtPeriod; }, set: function (v) { SS.mtPeriod = v; if (v === 'custom') { var w = maintWin(); SS.mtFrom = w.a; SS.mtTo = w.b; } } },
          dayField('mtFrom', 'ตั้งแต่'), dayField('mtTo', 'ถึง'),
          S.F.cos(), S.F.station(),
          { label: 'สถานะใบงาน', options: function () { return [['', 'ทุกสถานะ'], ['open', 'ยังไม่ปิด'], ['overdue', 'ค้างเกิน SLA'], ['closed', 'ปิดงานแล้ว'], ['rejected', 'ถูกปฏิเสธ']]; },
            get: function () { return SS.mtStatus; }, set: function (v) { SS.mtStatus = v; } },
          { label: 'ประเภทงาน', flex: '1 1 220px', options: function () { return [['', 'ทุกประเภท']].concat(kinds.map(function (k) { return [k, k]; })); },
            get: function () { return SS.mtKind; }, set: function (v) { SS.mtKind = v; } }]],
          reset: function () { SS.mtPeriod = '90'; SS.mtFrom = SS.mtTo = null; SS.mtStatus = ''; SS.mtKind = ''; SS.station = ''; var d = S.defaults(); SS.cos = d.cos; },
          note: function () {
            var w = maintWin();
            return 'ใบงานจากระบบ Factorium · ไฟล์ล่าสุดนำเข้าเมื่อ ' + ((S.data.maint || {}).imported_at || '–').slice(0, 16).replace('T', ' ')
              + ' · ช่วงที่คิด: ' + S.thDate(w.a) + ' – ' + S.thDate(w.b) + ' (ไฟล์มีข้อมูล ' + S.thDate(w.lo) + ' – ' + S.thDate(w.hi) + ')'
              + ' · ตัวกรองบริษัทและสาขาใช้ร่วมกับหน้าอื่น ส่วนช่วงวันใช้ของหน้านี้เพราะไฟล์ซ่อมบำรุงมีช่วงวันที่ต่างจากข้อมูลขาย'
              + ' · ใบงานค้างและค้างเกิน SLA นับ ณ ' + S.thDate(w.hi) + ' ทุกใบที่ยังไม่ปิด ไม่จำกัดตามช่วงวันที่เลือก'; } };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, SS = S.S, D = S.data.maint;
        if (!D || !D.rows.length) return Object.assign(th, { pt: stamp(), mt: { range: 'ยังไม่มีไฟล์ใบงานซ่อมบำรุง', kpis: [], stations: [], breaks: [], open: [], bySub: '', openSub: '', caveat: 'รัน python3 scripts/import_maintenance.py raw/<ไฟล์ Factorium>.xlsx', csvStation: function () {}, csvOpen: function () {} } });
        var day = function (iso) { return iso ? Math.round((Date.parse(iso.slice(0, 10) + 'T00:00:00Z') - Date.parse(D.to + 'T00:00:00Z')) / 864e5) : null; };
        var asof = D.to, W = maintWin();
        var inWin = function (iso) { var d = iso ? S.dayOf(iso.slice(0, 10)) : null; return d != null && d >= W.a && d <= W.b; };
        var age = function (r) { return r.reported ? -day(r.reported) : null; };
        var overdue = function (r) { return !r.closed && !r.rejected && r.sla != null && age(r) > r.sla; };
        var stName = function (id) { var u = S.U.filter(function (u) { return u.station_id === id; })[0]; return u ? u.station_name : (id || 'ไม่ระบุ'); };
        var inCo = function (r) { return !r.co || SS.cos.indexOf(r.co) >= 0; };
        var inSt = function (r) { return !SS.station || SS.station.slice(0, 2) === 'u:' || r.station === SS.station; };
        var inKind = function (r) { return !SS.mtKind || r.kind === SS.mtKind; };
        var inStatus = function (r) { return !SS.mtStatus || (SS.mtStatus === 'open' ? !r.closed && !r.rejected : SS.mtStatus === 'closed' ? r.closed : SS.mtStatus === 'rejected' ? r.rejected : overdue(r)); };
        var base = D.rows.filter(function (r) { return inCo(r) && inSt(r) && inKind(r) && inStatus(r); });
        var inPeriod = function (r) { return inWin(r.reported); };
        var rep = base.filter(inPeriod);                                   // แจ้งในช่วงวันที่เลือก
        var closedIn = base.filter(function (r) { return inWin(r.done); });
        var open = base.filter(function (r) { return !r.closed && !r.rejected; });
        var over = open.filter(overdue);
        var safety = open.filter(function (r) { return /^เกี่ยวข้องกับความปลอดภัย/.test(r.safety); });
        var stopUsed = new Set(D.rows.map(function (r) { return r.stopped; })).size > 1;   // ช่อง "เครื่องจักรหยุด" ถูกใช้จริงหรือไม่
        var mins = closedIn.map(function (r) { return r.min_close; }).filter(function (v) { return v != null && v > 0; });
        var avgDays = mins.length ? mins.reduce(function (a, b) { return a + b; }, 0) / mins.length / 1440 : null;
        var perLabel = W.custom ? S.thDate(W.a) + ' – ' + S.thDate(W.b)
          : (SS.mtPeriod ? SS.mtPeriod + ' วันล่าสุด' : 'ทั้งหมดในไฟล์');

        var kpis = [
          { label: 'ใบงานค้างอยู่', value: S.fmt(Math.round(open.length * p), 0), unit: 'ใบงาน', color: open.length ? '#F5B82E' : '#6DC24D',
            note: 'ณ ' + S.thDate(S.dayOf(asof)) + ' · ยังไม่ปิดและไม่ถูกปฏิเสธ' },
          { label: 'ค้างเกิน SLA', value: S.fmt(Math.round(over.length * p), 0), unit: 'ใบงาน', color: over.length ? '#B42318' : '#6DC24D',
            note: over.length ? 'SLA อ่านจากระดับความด่วนในใบงาน · ค้างนานสุด ' + S.fmt(Math.max.apply(null, over.map(age)), 0) + ' วัน' : 'ไม่มีใบงานเกิน SLA' },
          { label: 'งานด้านความปลอดภัยที่ยังค้าง', value: S.fmt(Math.round(safety.length * p), 0), unit: 'ใบงาน', color: safety.length ? '#B42318' : '#6DC24D',
            note: 'ใบงานที่ติดธง "เกี่ยวข้องกับความปลอดภัย" และยังไม่ปิด' },
          { label: 'แจ้งใหม่ (' + perLabel + ')', value: S.fmt(Math.round(rep.length * p), 0), unit: 'ใบงาน', color: '#3E4A7C', note: 'ตามวันที่แจ้งซ่อม' },
          { label: 'ปิดงาน (' + perLabel + ')', value: S.fmt(Math.round(closedIn.length * p), 0), unit: 'ใบงาน', color: '#6DC24D',
            note: avgDays == null ? 'ยังไม่มีเวลาปิดงานในช่วงนี้' : 'เฉลี่ยแจ้ง→ปิด ' + S.fmt(avgDays, 1) + ' วัน (' + mins.length + ' ใบงานที่มีเวลาครบ)' }
        ];

        var TD = 'padding: 10px; border-bottom: 1px solid var(--line); text-align: right; font-family: \'Outfit\', sans-serif';
        var cell = function (v, warn) { return { v: v || '–', st: TD + (warn && v ? '; color: ' + DOWN + '; font-weight: 600' : '') }; };
        var byStation = {};
        base.forEach(function (r) {
          var k = (r.co || '?') + '|' + (r.station || '?');
          var x = byStation[k] = byStation[k] || { co: r.co || '–', name: stName(r.station) + (r.station ? '' : ' (' + r.dept + ')'), rep: 0, closed: 0, open: 0, over: 0, oldest: 0 };
          if (inPeriod(r)) x.rep++;
          if (inWin(r.done)) x.closed++;
          if (!r.closed && !r.rejected) { x.open++; if (overdue(r)) x.over++; x.oldest = Math.max(x.oldest, age(r) || 0); }
        });
        var stations = Object.keys(byStation).map(function (k) { return byStation[k]; })
          .sort(function (a, b) { return b.over - a.over || b.open - a.open || b.rep - a.rep; })
          .map(function (x) { return { co: x.co, name: x.name, cells: [cell(x.rep), cell(x.closed), cell(x.open), cell(x.over, true), cell(x.oldest)] }; });

        var group = function (title, sub, keyf, n) {
          var m = {};
          base.forEach(function (r) { var k = keyf(r) || 'ไม่ระบุ'; var x = m[k] = m[k] || { all: 0, open: 0 }; x.all++; if (!r.closed && !r.rejected) x.open++; });
          return { title: title, sub: sub, rows: Object.keys(m).map(function (k) { return { name: k, all: m[k].all, open: m[k].open }; })
            .sort(function (a, b) { return b.all - a.all; }).slice(0, n)
            .map(function (r) { return { name: r.name, all: r.all + ' ใบงาน', open: r.open ? 'ค้าง ' + r.open : 'ปิดครบ',
              openSt: "font-family: 'Outfit', sans-serif; font-weight: 600; color: " + (r.open ? DOWN : UP) }; }) };
        };
        var breaks = [
          group('ตามประเภทงาน', 'ทุกสถานะตามตัวกรอง · ตัวเลขขวาสุดคือที่ยังค้าง', function (r) { return r.kind; }, 8),
          group('ตามประเภทเครื่องจักร', 'ช่วยดูว่าอุปกรณ์กลุ่มใดเรียกช่างบ่อย', function (r) { return r.mtype; }, 8),
          group('ตามผู้รับผิดชอบ', 'ชื่อตามที่บันทึกในใบงาน', function (r) { return r.owner; }, 8)
        ];

        var openSorted = open.slice().sort(function (a, b) { return (age(b) || 0) - (age(a) || 0); });
        var stPill = function (r) { return overdue(r) ? PILL_BAD : /กำลังซ่อม|รับงาน/.test(r.status) ? PILL_WAIT : PILL_NA; };
        var openRows = openSorted.slice(0, 12).map(function (r) {
          return { wo: r.wo, station: stName(r.station), machine: r.machine || '–', symptom: r.symptom || '–',
            status: r.status, urgency: r.urgency || 'ไม่ระบุ SLA', owner: r.owner || 'ยังไม่มอบหมาย', stStyle: stPill(r),
            age: S.fmt(age(r), 0), ageSt: TD + (overdue(r) ? '; color: ' + DOWN + '; font-weight: 600' : '') };
        });

        var mt = {
          range: 'ใบงาน ' + S.fmt(D.rows.length, 0) + ' ใบ · ' + D.from + ' ถึง ' + D.to + (Object.keys(D.outside_group || {}).length ? ' · แยกใบงานนอกกลุ่มออก ' + Object.keys(D.outside_group).map(function (k) { return k + ' ' + D.outside_group[k]; }).join(', ') : ''),
          kpis: kpis, stations: stations, breaks: breaks, open: openRows,
          bySub: 'เรียงตามจำนวนที่เกิน SLA แล้วตามงานค้าง · ' + stations.length + ' สาขา/หน่วยงาน',
          openSub: 'แสดง ' + openRows.length + ' จาก ' + open.length + ' ใบงานที่ยังไม่ปิด · เรียงจากค้างนานสุด',
          caveat: 'ช่อง "วันที่คาดว่าจะเสร็จ" ถูกกรอกเพียง ' + D.rows.filter(function (r) { return r.due; }).length + ' จาก ' + D.rows.length
            + ' ใบงาน จึงยังวัดการส่งมอบตามกำหนดไม่ได้ · ใบงานไม่ได้ผูกกับเลขที่ PO ในระบบบัญชี จึงยังไม่แสดงค่าใช้จ่ายต่อใบงาน'
            + (stopUsed ? '' : ' · ช่อง "สถานะเครื่องจักรหยุด" ถูกบันทึกเป็น "ยังใช้งานได้" ทุกใบงาน จึงยังวัดเวลาที่อุปกรณ์หยุดใช้งานไม่ได้')
            + ' · ไม่คำนวณ Resource Utilization จากจำนวนใบงานหรือระยะเวลาเปิด–ปิด',
          csvStation: function () { S.csv('STAR_ซ่อมบำรุงรายสาขา.csv', ['บริษัท', 'สาขา', 'แจ้งในช่วง', 'ปิดในช่วง', 'ค้างอยู่', 'เกิน SLA', 'ค้างนานสุด (วัน)'],
            Object.keys(byStation).map(function (k) { var x = byStation[k]; return [x.co, x.name, x.rep, x.closed, x.open, x.over, x.oldest]; })); },
          csvOpen: function () { S.csv('STAR_ใบงานค้าง.csv', ['ใบงาน', 'บริษัท', 'สาขา', 'สถานะ', 'ระดับความด่วน', 'SLA (วัน)', 'ค้าง (วัน)', 'เครื่องจักร', 'อาการเสีย', 'ผู้แจ้ง', 'ผู้รับผิดชอบ', 'วันที่แจ้ง'],
            openSorted.map(function (r) { return [r.wo, r.co, stName(r.station), r.status, r.urgency, r.sla == null ? '' : r.sla, age(r), r.machine, r.symptom, r.reporter, r.owner, (r.reported || '').slice(0, 10)]; })); }
        };
        return Object.assign(th, { pt: stamp(' · ใบงานซ่อมบำรุงจาก Factorium'), mt: mt });
      }
    };
  };


  /* ================= PT Business Intelligence — ยอดขายหน้าสถานี PT จาก Power BI (POS) ================= */
  /* ข้อมูล: data/ptbi.json จาก scripts/import_ptbi.py (ดึงผ่าน Fabric IQ MCP แบบอ่านอย่างเดียว) — แยกจากยอด TRCloud ห้ามนำมาบวกกัน
     กติกา: รวมยอดแบบถ่วงน้ำหนัก (ΣA/ΣB) ไม่เฉลี่ย % ข้ามสาขา · ไม่บวกปริมาณต่างประเภทเชื้อเพลิง · ค่าว่าง = ไม่มีข้อมูล (ไม่ใช่ 0)
     · บัตรสมาชิก Active นับไม่ซ้ำภายในสาขาเท่านั้น ไม่รวมข้ามสาขา · ยอดเป้าเทียบกับยอดก่อนส่วนลดตามรายงาน Power BI เดิม */
  var PB_TYPE = { LPG: 'LPG', OIL: 'น้ำมัน' };
  var PB_TH = { on: 100, monitor: 95, warning: 85, vol_drop: -10, tx_drop: -10, mem_drop: -15, disc_x: 2, stale: 2 };
  var PB_SEV = { Normal: ['#E3F2E8', '#1E7A46'], Monitor: ['#FDF1D3', '#7A5300'], Warning: ['#FDE3CF', '#9A3412'], Critical: ['#FCE4E1', '#B42318'], 'Data Unavailable': ['var(--tint)', 'var(--muted)'] };
  var PB_SEV_TH = { Normal: 'ปกติ', Monitor: 'เฝ้าระวัง', Warning: 'เตือน', Critical: 'วิกฤต', 'Data Unavailable': 'ไม่มีข้อมูล' };
  var PB_DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  var pbDim = function (ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  var pbPrevYm = function (ym, k) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - (k || 1); while (m < 1) { m += 12; y -= 1; } return y + '-' + (m < 10 ? '0' : '') + m; };
  var pbYmLabel = function (ym) { return S.thMonth(+ym.slice(0, 4), +ym.slice(5, 7) - 1); };
  var pbDate = function (iso) { return iso ? S.thDate(S.dayOf(iso)) : '–'; };
  var PB_CO = ['STG', 'STP'];
  var pbCos = function () { var c = S.S.pbCos; c = Array.isArray(c) ? c.filter(function (x) { return PB_CO.indexOf(x) >= 0; }) : []; return c.length ? c : PB_CO.slice(); };
  var pbInCo = function (b) { return pbCos().indexOf(b.company) >= 0; };
  var pbMonths = function (D) { return Array.from(new Set([].concat.apply([], D.branches.filter(function (b) { return b.ok; }).map(function (b) { return b.monthly.filter(function (r) { return r[1] != null; }).map(function (r) { return r[0]; }); })))).sort(); };
  var pbFull = function (D) { var a = D.meta.asof || ''; return !!a && +a.slice(8, 10) === pbDim(a.slice(0, 7)); };
  /* เดือนที่เลือก: last = เดือนล่าสุดที่ครบเดือน · mtd = เดือนปัจจุบันถึงวันข้อมูลครบ · YYYY-MM = เดือนนั้น */
  var pbYmOf = function (D) {
    var months = pbMonths(D), cym = (D.meta.asof || '').slice(0, 7), p = S.S.pbP || 'last';
    if (!months.length) return '';
    if (months.indexOf(p) >= 0) return p;
    if (p === 'mtd' && months.indexOf(cym) >= 0) return cym;
    var done = months.filter(function (m) { return m < cym || (m === cym && pbFull(D)); });
    return done.length ? done[done.length - 1] : months[months.length - 1];
  };
  var pbNextYm = function (ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) + 1; if (m > 12) { m = 1; y += 1; } return y + '-' + (m < 10 ? '0' : '') + m; };
  var pbLastDone = function (D) { var ms = pbMonths(D), cym = (D.meta.asof || '').slice(0, 7); var done = ms.filter(function (m) { return m < cym || (m === cym && pbFull(D)); }); return done.length ? done[done.length - 1] : ms[ms.length - 1]; };
  var PB_PRESET = [['all', 'ทั้งหมดที่มีข้อมูล'], ['last', 'เดือนล่าสุดที่ครบเดือน'], ['mtd', 'เดือนนี้ถึงวันข้อมูลล่าสุด (MTD)'], ['ytd', 'ตั้งแต่ต้นปีนี้ (YTD)'], ['l3', '3 เดือนล่าสุด'], ['l6', '6 เดือนล่าสุด'], ['l12', '12 เดือนล่าสุด'], ['custom', 'กำหนดเอง (เลือกเดือนเริ่ม–สิ้นสุด)']];
  /* ช่วงเดือนที่เลือก (เหมือนตัวกรองช่วงเดือนใน Power BI) — ค่าเริ่มต้น = ทุกเดือนที่มีข้อมูล */
  var pbSpan = function (D) {
    var ms = pbMonths(D), cym = (D.meta.asof || '').slice(0, 7), p = S.S.pbP || 'all';
    if (!ms.length) return { a: '', b: '', months: [], single: true, key: '' };
    var end = ms[ms.length - 1], a = ms[0], b = end;
    if (/^\d{4}-\d\d$/.test(p)) a = b = p;
    else if (p === 'last') a = b = pbLastDone(D);
    else if (p === 'mtd') a = b = cym;
    else if (p === 'ytd') a = end.slice(0, 4) + '-01';
    else if (/^l\d+$/.test(p)) a = pbPrevYm(end, +p.slice(1) - 1);
    else if (p === 'custom') { a = S.S.pbA || ms[0]; b = S.S.pbB || end; if (a > b) { var t = a; a = b; b = t; } }
    if (a < ms[0]) a = ms[0]; if (b > end) b = end; if (a > b) a = b;
    var list = []; for (var m = a; m <= b; m = pbNextYm(m)) list.push(m);
    return { a: a, b: b, months: list, single: list.length === 1, key: a === b ? a : a + '_' + b };
  };
  var pbSpanLbl = function (list) { return !list.length ? '–' : list.length === 1 ? pbYmLabel(list[0]) : pbYmLabel(list[0]) + ' – ' + pbYmLabel(list[list.length - 1]); };
  var pbRange = function (D, ym) { if (!ym) return [0, 0]; var cym = (D.meta.asof || '').slice(0, 7); return [S.dayOf(ym + '-01'), ym === cym ? S.dayOf(D.meta.asof) : S.dayOf(ym + '-' + pbDim(ym))]; };
  var pbPct = function (v, dp) { return v == null || !isFinite(v) ? 'N/A' : S.fmt(v, dp == null ? 1 : dp) + '%'; };
  var pbChg = function (v) { return v == null || !isFinite(v) ? 'N/A' : (v >= 0 ? '+' : '−') + S.fmt(Math.abs(v), 1) + '%'; };
  var pbSevSt = function (s) { var c = PB_SEV[s] || PB_SEV['Data Unavailable']; return 'font-size: 12px; font-weight: 600; padding: 2px 9px; border-radius: 999px; white-space: nowrap; background: ' + c[0] + '; color: ' + c[1]; };
  var pbDiv = function (a, b) { return a != null && b ? a / b : null; };

  /* ยอดของสาขาหนึ่งในเดือนหนึ่ง — เดือนที่ยังไม่จบใช้ข้อมูลรายวันถึงวันที่ครบวันเท่านั้น (ตัดวันที่ refresh ระหว่างวัน) */
  function pbMonth(b, ym) {
    var row = (b.monthly || []).filter(function (r) { return r[0] === ym; })[0];
    if (!b.ok || !row || row[1] == null) return null;
    var dim = pbDim(ym), cym = b.complete.slice(0, 7), o;
    if (ym === cym) {
      var ds = b.daily.filter(function (r) { return r[0].slice(0, 7) === ym && r[0] <= b.complete; });
      var g = 0, d = 0, q = 0, bl = 0, mt = 0, n = 0, mtNull = 0;
      ds.forEach(function (r) { g += r[1] || 0; d += r[2] || 0; q += r[3] || 0; bl += r[4] || 0; if (r[5] == null) mtNull++; else mt += r[5]; if (r[1]) n++; });
      o = { g: g, d: d, v: (g - d) * 7 / 107, q: q, b: bl, n: n, mt: mt, mc: row[8], mcPartial: !!b.partial_day && b.partial_day.slice(0, 7) === ym, tg: row[9], el: +b.complete.slice(8, 10), mtd: true, mtNull: mtNull };
    } else if (ym > cym) return null;
    else o = { g: row[1], d: row[2] || 0, v: row[3], q: row[4], b: row[5], n: row[6], mt: row[7], mc: row[8], tg: row[9], el: dim, mtd: false };
    o.dim = dim; o.ym = ym; o.tgG = o.tg ? o.g : 0; o.nm = 1;
    var first = (b.monthly.filter(function (r) { return r[1] != null; })[0] || [])[0];
    o.startPartial = ym === first && o.n < o.el;           // เดือนแรกที่มีข้อมูลในระบบ (เปิดใช้ POS กลางเดือน)
    o.gap = !o.startPartial && o.n < o.el;                  // มีวันที่ไม่มียอดขายในช่วง → ข้อมูลอาจไม่ครบ
    o.ttd = o.tg ? o.tg * o.el / dim : null;                // เป้าสะสมถึงวันที่ข้อมูลครบ
    o.fc = o.mtd ? o.g / o.el * dim : o.g;                  // ประมาณการสิ้นเดือน = ค่าเฉลี่ยต่อวัน × จำนวนวันของเดือน (ตาม Forecast_CurrentMonth)
    o.fcT = o.tg ? o.fc : 0;                                // ประมาณการเฉพาะเดือนที่มีเป้า — ใช้หารเป้าเท่านั้น
    return o;
  }
  /* ยอดช่วงวันที่ 1..k ของเดือน จากข้อมูลรายวัน (ใช้เทียบช่วงวันเดียวกันของเดือนก่อน) */
  function pbDays(b, ym, k) {
    var ds = b.daily.filter(function (r) { return r[0].slice(0, 7) === ym && +r[0].slice(8, 10) <= k && r[0] <= b.complete; });
    if (!ds.length || +ds[ds.length - 1][0].slice(8, 10) < k) return null;
    var o = { g: 0, d: 0, q: 0, b: 0, mt: 0 };
    ds.forEach(function (r) { o.g += r[1] || 0; o.d += r[2] || 0; o.q += r[3] || 0; o.b += r[4] || 0; o.mt += r[5] || 0; });
    return o;
  }
  function pbSum(list, k) { var t = 0, n = 0; list.forEach(function (x) { if (x && x[k] != null) { t += x[k]; n++; } }); return n ? t : null; }
  /* รวมหลายเดือนของสาขาหนึ่ง — รูปแบบเดียวกับ pbMonth · เป้าเทียบเฉพาะยอดของเดือนที่มีเป้า (tgG) */
  function pbAgg(b, list) {
    if (list.length === 1) return pbMonth(b, list[0]);
    var xs = list.map(function (m) { return pbMonth(b, m); }).filter(Boolean);
    if (!xs.length) return null;
    var o = { g: 0, d: 0, v: 0, q: null, b: 0, n: 0, mt: null, mtNull: 0, tg: 0, tgG: 0, ttd: 0, el: 0, dim: 0, fc: 0, fcT: 0, mc: null, mtd: false, startPartial: false, gap: false,
      ym: list[0] + '..' + list[list.length - 1], nm: xs.length };
    xs.forEach(function (x) {
      o.g += x.g; o.d += x.d || 0; o.v += x.v || 0; if (x.q != null) o.q = (o.q || 0) + x.q; o.b += x.b || 0; o.n += x.n || 0;
      if (x.mt != null) o.mt = (o.mt || 0) + x.mt; o.mtNull += x.mtNull || 0;
      if (x.tg) { o.tg += x.tg; o.tgG += x.g; o.ttd += x.ttd; o.fcT += x.fc; }
      o.el += x.el; o.dim += x.dim; o.fc += x.fc; if (x.mtd) o.mtd = true; if (x.gap) o.gap = true; if (x.startPartial) o.startPartial = true;
    });
    if (!o.tg) { o.tg = null; o.ttd = null; }
    return o;
  }
  /* ปรับช่วงเปรียบเทียบให้เป็นจำนวนวันเท่ากัน (ใช้เมื่อช่วงที่เลือกมีเดือนที่ยังไม่จบ) */
  function pbScale(o, k) { return Object.assign({}, o, { g: o.g * k, d: o.d * k, q: o.q != null ? o.q * k : null, b: o.b * k, mt: o.mt != null ? o.mt * k : null, scaled: k }); }

  /* ---------- กราฟเส้นแบบ Power BI (เส้น + จุด + ป้ายค่า + แกน) ---------- */
  var pbNice = function (v) { if (!(v > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), m = v / p; var st2 = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]; for (var i = 0; i < st2.length; i++) if (m <= st2[i]) return st2[i] * p; return 10 * p; };
  var pbK = function (v) { if (v == null || !isFinite(v)) return '–'; if (v === 0) return '0'; var a = Math.abs(v); return a >= 1e6 ? S.fmt(v / 1e6, a >= 1e7 ? 1 : 2) + 'M' : a >= 1e3 ? S.fmt(v / 1e3, a >= 1e4 ? 0 : 1) + 'K' : S.fmt(v, a < 10 ? 1 : 0); };
  /* n = จำนวนจุดบนแกน X · series: {name, color, pts:[[i, v, tip]], dash, width, dots, labels} · xl: [[i, ข้อความ]] */
  function pbLine(n, series, xl, opt) {
    opt = opt || {};
    var vmax = 0; series.forEach(function (s) { s.pts.forEach(function (p) { if (p[1] > vmax) vmax = p[1]; }); });
    vmax = opt.max || pbNice(vmax * 1.12);
    var X = function (i) { return (i + 0.5) / Math.max(n, 1) * 100; }, Y = function (v) { return Math.max(0, Math.min(100, v / vmax * 100)); };
    var o = { dots: [], labs: [], yt: [], xl: [], leg: [], bars: opt.bars || [], hasNote: !!opt.note, note: opt.note || '' };
    series.forEach(function (s, k) {
      o['l' + k] = { pts: s.pts.map(function (p) { return (X(p[0]) * 3).toFixed(2) + ',' + (120 - Y(p[1]) * 1.2).toFixed(2); }).join(' '),
        st: 'stroke: ' + s.color + '; stroke-width: ' + (s.width || 2.5) + '; stroke-linejoin: round; stroke-linecap: round' + (s.dash ? '; stroke-dasharray: ' + s.dash : '') };
      if (s.dots) s.pts.forEach(function (p) { o.dots.push({ st: 'left: ' + X(p[0]).toFixed(2) + '%; bottom: ' + Y(p[1]).toFixed(2) + '%; background: ' + s.color, tip: p[2] || '' }); });
      if (s.labels && s.pts.length) {
        var idx = s.pts.length <= 12 ? s.pts.map(function (p, i) { return i; }) : (function () { var lo = 0, hi = 0; s.pts.forEach(function (p, i) { if (p[1] < s.pts[lo][1]) lo = i; if (p[1] > s.pts[hi][1]) hi = i; }); return [lo, hi, s.pts.length - 1]; })();
        idx.forEach(function (i) { var p = s.pts[i], low = opt.split && series.some(function (z, j) { return j !== k && z.pts.some(function (q) { return q[0] === p[0] && (q[1] > p[1] || (q[1] === p[1] && j < k)); }); }); o.labs.push({ st: (low ? 'transform: translate(-50%, calc(100% + 8px)); ' : '') + 'left: ' + X(p[0]).toFixed(2) + '%; bottom: ' + Y(p[1]).toFixed(2) + '%; color: ' + s.color + '; font-weight: 700; text-shadow: 0 0 3px var(--c-halo), 0 0 3px var(--c-halo), 0 0 6px var(--c-halo)', v: (s.fmt || pbK)(p[1]) }); });
      }
      if (s.name) o.leg.push({ v: s.name, st: 'background: ' + s.color });
    });
    for (var k = series.length; k < 3; k++) o['l' + k] = { pts: '', st: 'stroke: transparent' };
    (opt.legExtra || []).forEach(function (g) { o.leg.push(g); });
    [0, 0.5, 1].forEach(function (f) { o.yt.push({ st: 'bottom: ' + (f * 100) + '%', v: (opt.yfmt || pbK)(vmax * f) }); });
    xl.forEach(function (x) { o.xl.push({ st: 'left: ' + X(x[0]).toFixed(2) + '%', v: x[1] }); });
    o.X = X; o.Y = Y; o.vmax = vmax;
    return o;
  }
  var PTBI = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, D = S.data.ptbi || { branches: [], meta: {} };
        var months = pbMonths(D), cym = (D.meta.asof || '').slice(0, 7);
        var mlab = function (m) { return pbYmLabel(m) + (m === cym && !pbFull(D) ? ' (ถึง ' + pbDate(D.meta.asof) + ')' : ''); };
        var sp = function () { return pbSpan(D); };
        return { rows: [[
          { label: 'ช่วงเวลา', flex: '1 1 230px', options: function () { return PB_PRESET; },
            get: function () { var p = SS.pbP || 'all'; return /^\d{4}-\d\d$/.test(p) ? 'custom' : p; },
            set: function (v) { if (v === 'custom') { var x = sp(); SS.pbA = x.a; SS.pbB = x.b; } SS.pbP = v; } },
          { label: 'ตั้งแต่เดือน', flex: '1 1 170px', options: function () { return months.map(function (m) { return [m, mlab(m)]; }); },
            get: function () { return sp().a; }, set: function (v) { var x = sp(); SS.pbP = 'custom'; SS.pbA = v; SS.pbB = x.b < v ? v : x.b; } },
          { label: 'ถึงเดือน', flex: '1 1 170px', options: function () { return months.map(function (m) { return [m, mlab(m)]; }); },
            get: function () { return sp().b; }, set: function (v) { var x = sp(); SS.pbP = 'custom'; SS.pbB = v; SS.pbA = x.a > v ? v : x.a; } },
          { type: 'chips', label: 'บริษัท', options: function () { return PB_CO.map(function (c) { return [c, c, S.CO_COLOR[c]]; }); }, isOn: function (c) { return pbCos().indexOf(c) >= 0; },
            toggle: function (c) { var l = pbCos().slice(), i = l.indexOf(c); if (i >= 0) { if (l.length > 1) l.splice(i, 1); } else l.push(c); SS.pbCos = PB_CO.filter(function (x) { return l.indexOf(x) >= 0; }); SS.pbBr = ''; } }],
          [{ label: 'ประเภทธุรกิจ', options: function () { return [['', 'ทุกประเภท'], ['LPG', 'LPG'], ['OIL', 'น้ำมัน']]; }, get: function () { return SS.pbType || ''; }, set: function (v) { SS.pbType = v; SS.pbBr = ''; } },
          { label: 'สาขา', flex: '1 1 260px', options: function () {
            return [['', 'ทุกสาขาที่มีข้อมูล']].concat(D.branches.filter(function (b) { return pbInCo(b) && (!SS.pbType || b.type === SS.pbType); })
              .map(function (b) { return [b.code, b.sid + ' · ' + b.name + (b.ok ? '' : ' (ไม่มีข้อมูล)')]; })); },
            get: function () { return SS.pbBr || ''; }, set: function (v) { SS.pbBr = v; } }]],
          reset: function () { SS.pbCos = PB_CO.slice(); SS.pbType = ''; SS.pbBr = ''; SS.pbP = 'all'; SS.pbA = ''; SS.pbB = ''; },
          note: function () {
            var x = sp(); if (!x.months.length) return 'ยังไม่มีข้อมูล';
            var N = x.months.length, mtd = x.b === cym && !pbFull(D);
            var pl = x.months.map(function (m) { return pbPrevYm(m, N); }), ll = x.months.map(function (m) { return pbPrevYm(m, 12); });
            return 'ช่วงที่เลือก ' + pbSpanLbl(x.months) + ' (' + N + ' เดือน' + (mtd ? ' · เดือนสุดท้ายถึง ' + pbDate(D.meta.asof) : '') + ') · เทียบช่วงก่อนหน้า ' + pbSpanLbl(pl) + ' และช่วงเดียวกันปีก่อน ' + pbSpanLbl(ll)
              + ' (เฉพาะสาขาที่มีข้อมูลครบทั้งสองช่วง' + (mtd ? ' · ปรับเป็นจำนวนวันเท่ากัน' : '') + ') · ข้อมูล Power BI (POS หน้าสถานี) แยกจากยอด TRCloud ในหน้าอื่น ห้ามนำมาบวกกัน'; } };
      }
      renderVals() {
        var th = this.__theme(), p = th.p, SS = S.S, self = this, st = this.state || {};
        var D = S.data.ptbi;
        if (!D || !D.branches) return Object.assign(th, { pt: stamp(), pb: { empty: true, emptyMsg: 'ยังไม่มีข้อมูล PT Business Intelligence — รัน python3 scripts/import_ptbi.py (ดู docs/PTBI-DATA-INTEGRATION.md)', kpis: [], kpis2: [], groups: [], tb: { daily: {}, cum: {}, monthly: {}, dow: {}, hours: {}, mem: {}, tcta: {} }, dl: {}, cl: {}, gg: {}, ss: {}, tc: {}, rank: [], risks: [], ins: [], status: [], daily: [], monthly: [], prods: [], dow: [], hours: [], drivers: [], mem: [], lpg: [], oil: [], na: [] } });
        var M = D.meta, TH = Object.assign({}, PB_TH, M.thresholds || {});
        var all = D.branches;
        var scope = all.filter(function (b) { return pbInCo(b) && (!SS.pbType || b.type === SS.pbType) && (!SS.pbBr || b.code === SS.pbBr); });
        var months = Array.from(new Set([].concat.apply([], all.filter(function (b) { return b.ok; }).map(function (b) { return b.monthly.filter(function (r) { return r[1] != null; }).map(function (r) { return r[0]; }); })))).sort();
        var sp = pbSpan(D), ML = sp.months, NM = ML.length, single = sp.single, ym = sp.b || months[months.length - 1];
        var pym = pbPrevYm(ym, 1), lym = pbPrevYm(ym, 12), dim = pbDim(ym);
        var PML = ML.map(function (m) { return pbPrevYm(m, NM); }), LML = ML.map(function (m) { return pbPrevYm(m, 12); });
        var cmpLbl = single ? 'เดือนก่อน' : 'ช่วงก่อนหน้า';
        var R = scope.map(function (b) {
          var c = pbAgg(b, ML), pm = null, ly = null;
          if (c && single) {
            if (c.mtd) { var x = pbDays(b, pym, Math.min(c.el, pbDim(pym))); pm = x; }
            else { var y = pbMonth(b, pym); pm = y && !y.startPartial ? y : null; }
            var z = pbMonth(b, lym); ly = z && !z.startPartial && !z.mtd ? z : null;
          } else if (c && c.nm === NM) {
            var y2 = pbAgg(b, PML); if (y2 && y2.nm === NM && !y2.startPartial) pm = c.mtd ? pbScale(y2, c.el / y2.el) : y2;
            var z2 = pbAgg(b, LML); if (z2 && z2.nm === NM && !z2.startPartial && !z2.mtd) ly = z2;
          }
          return { b: b, c: c, pm: pm, ly: ly };
        });
        var live = R.filter(function (r) { return r.c; });
        var mtd = live.some(function (r) { return r.c.mtd; });
        var el = live.length ? Math.max.apply(null, live.map(function (r) { return r.c.el; })) : 0;
        var C = live.map(function (r) { return r.c; });
        var G = pbSum(C, 'g'), Dc = pbSum(C, 'd'), V = pbSum(C, 'v'), Bl = pbSum(C, 'b');
        var tgt = live.filter(function (r) { return r.c.tg; });
        var gT = pbSum(tgt.map(function (r) { return r.c; }), 'tgG'), T = pbSum(tgt.map(function (r) { return r.c; }), 'tg'), TTD = pbSum(tgt.map(function (r) { return r.c; }), 'ttd');
        var FC = pbSum(tgt.map(function (r) { return r.c; }), 'fcT'), FCall = pbSum(C, 'fc');
        var qBy = function (list, t) { return pbSum(list.filter(function (r) { return r.b.type === t; }).map(function (r) { return r.c; }), 'q'); };
        var qL = qBy(live, 'LPG'), qO = qBy(live, 'OIL');
        var daily = pbSum(C.map(function (c) { return { v: c.g / c.el }; }), 'v');
        /* MoM: เทียบช่วงวันเดียวกัน (MTD) หรือทั้งเดือน — เฉพาะสาขาที่มีข้อมูลทั้งสองช่วง */
        var momL = live.filter(function (r) { return r.pm; }), momC = pbSum(momL.map(function (r) { return r.c; }), 'g'), momP = pbSum(momL.map(function (r) { return r.pm; }), 'g');
        var yoyL = live.filter(function (r) { return r.ly; });
        var yoyC = mtd ? pbSum(yoyL.map(function (r) { return { v: r.c.g / r.c.el }; }), 'v') : pbSum(yoyL.map(function (r) { return r.c; }), 'g');
        var yoyP = mtd ? pbSum(yoyL.map(function (r) { return { v: r.ly.g / r.ly.dim }; }), 'v') : pbSum(yoyL.map(function (r) { return r.ly; }), 'g');
        /* YTD และประมาณการทั้งปี */
        var yr = ym.slice(0, 4), ytd = 0, ytdN = new Set(), ytdStart = 0;
        live.forEach(function (r) { r.b.monthly.forEach(function (m) { if (m[0].slice(0, 4) === yr && m[0] <= ym) { var x = pbMonth(r.b, m[0]); if (x) { ytd += x.g; ytdN.add(r.b.code); } } }); });
        live.forEach(function (r) { var f = (r.b.monthly.filter(function (m) { return m[1] != null; })[0] || [''])[0]; if (f > yr + '-01') ytdStart++; });
        var fy = single && ym.slice(5) === '12' ? ytd - G + FCall : null;
        /* สถานะรายสาขา */
        var sevOf = function (v) { return v == null ? 'Data Unavailable' : v >= TH.on ? 'Normal' : v >= TH.monitor ? 'Monitor' : v >= TH.warning ? 'Warning' : 'Critical'; };
        var rows = R.map(function (r) {
          var b = r.b, c = r.c;
          if (!c) return { r: r, sev: 'Data Unavailable', pace: null };
          var pace = c.tg ? (c.mtd ? c.tgG / c.ttd : c.tgG / c.tg) * 100 : null;
          return { r: r, pace: pace, fa: c.tg ? c.fcT / c.tg * 100 : null, sev: b.stale ? 'Data Unavailable' : sevOf(pace),
            mom: r.pm ? (c.g / r.pm.g - 1) * 100 : null, yoy: r.ly ? ((c.mtd ? c.g / c.el : c.g) / (c.mtd ? r.ly.g / r.ly.dim : r.ly.g) - 1) * 100 : null,
            gd: c.g / c.el, qd: c.q != null ? c.q / c.el : null, bd: c.b / c.el, bpb: pbDiv(c.g, c.b), lpb: pbDiv(c.q, c.b), mp: c.mt != null && c.b ? c.mt / c.b * 100 : null };
        });
        var onT = rows.filter(function (x) { return x.sev === 'Normal'; }).length, risk = rows.filter(function (x) { return x.sev === 'Warning' || x.sev === 'Critical'; }).length;
        var incomplete = rows.filter(function (x) { return !x.r.c || x.r.b.stale || x.r.c.gap || x.r.c.startPartial || !x.r.c.tg; }).length;
        var period = single ? (mtd ? '1–' + el + ' ' + pbYmLabel(ym) : pbYmLabel(ym)) : pbSpanLbl(ML) + (mtd ? ' (ถึง ' + pbDate(M.asof) + ')' : '');
        var cov = live.length + '/' + scope.length + ' สาขา';
        var kpis = [
          { label: 'ยอดขายก่อนส่วนลด', value: S.fmt(G / 1e6 * p, 2), unit: 'ล้านบาท', color: 'var(--brand)', note: period + ' · รวม VAT · ' + cov },
          { label: mtd ? 'Target Pace (เทียบเป้าสะสม)' : 'ทำได้ตามเป้า', value: T ? S.fmt((mtd ? gT / TTD : gT / T) * 100 * p, 1) : 'N/A', unit: T ? '%' : '', color: T ? (sevOf(mtd ? gT / TTD * 100 : gT / T * 100) === 'Normal' ? '#1E7A46' : '#B42318') : '#8C7B80',
            note: T ? 'ยอด ' + S.mb(gT) + ' ÷ เป้า' + (mtd ? 'สะสม ' + S.mb(TTD) : ' ' + S.mb(T)) + ' · ' + tgt.length + ' สาขาที่มีเป้า' : 'ไม่มีเป้าในสาขาที่เลือก' },
          { label: single ? 'ประมาณการสิ้นเดือน' : 'ประมาณการสิ้นช่วง', value: mtd ? S.fmt(FCall / 1e6 * p, 2) : S.fmt(G / 1e6 * p, 2), unit: 'ล้านบาท', color: '#C49A76',
            note: mtd ? (single ? 'ค่าเฉลี่ยต่อวันรายสาขา × ' + dim + ' วัน' : 'ยอดจริงเดือนที่จบแล้ว + ประมาณการ ' + pbYmLabel(ym)) + ' · ' + (T ? 'สาขา/เดือนที่มีเป้า ' + S.mb(FC) + ' = ' + S.fmt(FC / T * 100, 1) + '% ของเป้า ' + S.mb(T) : 'ไม่มีเป้า') : (single ? 'เดือนจบแล้ว = ยอดจริง' : 'ช่วงจบแล้ว = ยอดจริง') },
          { label: single ? 'MoM ' + (mtd ? '(ช่วงวันเดียวกัน)' : '') : 'เทียบช่วงก่อนหน้า', value: momP ? pbChg((momC / momP - 1) * 100) : 'N/A', unit: '', color: momP && momC >= momP ? '#1E7A46' : '#B42318',
            note: momP ? 'เทียบ ' + (single ? (mtd ? '1–' + el + ' ' : '') + pbYmLabel(pym) : pbSpanLbl(PML) + (mtd ? ' (ปรับเป็นจำนวนวันเท่ากัน)' : '')) + ' · ' + momL.length + ' สาขาที่เทียบได้' : 'ไม่มีข้อมูล' + cmpLbl + 'ที่เทียบได้ครบ' }
        ];
        /* ตัวชี้วัดประกอบ: จัดเป็น 3 กลุ่ม แต่ละแถวมีคำอธิบายสั้น 1 บรรทัด รายละเอียดวิธีคำนวณอยู่ใน tooltip */
        var rw = function (l, v, sub, tip, st) { return { label: l, value: v, sub: sub || '', tip: tip || '', st: st || 'color: var(--num)' }; };
        var pillSt = function (k) { var c = PB_SEV[k]; return 'display: inline-flex; align-items: baseline; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 13px; background: ' + c[0] + '; color: ' + c[1]; };
        var groups = [
          { title: 'ยอดเงิน', sub: period, color: 'var(--brand)', rows: [
            rw('ยอดหลังส่วนลด (รวม VAT)', S.mb(G - Dc), 'ไม่รวม VAT ' + S.mb(G - Dc - V), 'VAT ' + S.mb(V) + ' = 7/107 ของยอดหลังส่วนลด'),
            rw('ส่วนลด', S.mb(Dc), pbPct(pbDiv(Dc, G) * 100, 2) + ' ของยอดก่อนส่วนลด', 'ส่วนลด CRM (Disc_Amt)'),
            rw('ยอดเฉลี่ยต่อวัน', S.mb(daily), 'รวมทุกสาขาในตัวกรอง', 'ผลรวมค่าเฉลี่ยต่อวันของแต่ละสาขา')
          ].concat(fy != null ? [rw('ประมาณการทั้งปี', S.mb(fy), 'ยอดจริง ม.ค.–พ.ย. + ประมาณการ ธ.ค.')] : [])
            .concat([rw('YTD ' + (+yr + 543), S.mb(ytd), 'ม.ค.–' + pbYmLabel(ym), ytdStart ? ytdStart + ' สาขาเริ่มมีข้อมูลระหว่างปี' : '')]) },
          { title: 'ปริมาณและลูกค้า', sub: 'LPG และน้ำมันแสดงแยกกัน ไม่บวกรวม', color: '#C49A76', rows: [
            rw('ปริมาณ LPG', qL != null ? S.fmt(qL, 0) + ' ล.' : 'N/A', 'ลิตรตามระบบ POS', 'หน่วยตามระบบ POS (ลิตร) · ไม่รวมกับน้ำมัน'),
            rw('ปริมาณน้ำมัน', qO != null ? S.fmt(qO, 0) + ' ล.' : 'N/A', 'เฉพาะเชื้อเพลิง', 'ไม่รวมน้ำมันหล่อลื่น'),
            rw('จำนวนบิล', S.fmt(Bl, 0), S.fmt(pbDiv(Bl, el), 0) + ' บิล/วัน', 'บิลไม่ซ้ำ ไม่รวมบิลยกเลิก'),
            rw('ยอดเฉลี่ยต่อบิล', S.fmt(pbDiv(G, Bl), 0) + ' บาท', 'ยอดรวม ÷ จำนวนบิล', 'ถ่วงน้ำหนัก ไม่เฉลี่ยข้ามสาขา')
          ] },
          { title: 'เป้าหมายและการเทียบ', sub: T ? tgt.length + ' สาขาที่มีเป้า' : 'ไม่มีเป้าในสาขาที่เลือก', color: '#3E4A7C', rows: [
            rw(single ? 'เป้ายอดขายเดือนนี้' : 'เป้ายอดขายของช่วง', T ? S.mb(T) : 'N/A', mtd && T ? 'เป้าสะสมถึงวันข้อมูลล่าสุด ' + S.mb(TTD) : 'เทียบกับยอดก่อนส่วนลด'),
            rw('YoY' + (mtd ? ' (ยอดต่อวัน)' : ''), yoyP ? pbChg((yoyC / yoyP - 1) * 100) : 'N/A', yoyP ? 'เทียบ ' + (single ? pbYmLabel(lym) : pbSpanLbl(LML)) + ' · ' + yoyL.length + ' สาขา' : 'ไม่มีข้อมูลช่วงเดียวกันปีก่อนที่ครบ', '', yoyP ? 'color: ' + dcol(yoyC - yoyP) : 'color: var(--muted)')
          ], hasPills: true, pills: [
            { label: 'ตามเป้า', n: onT, st: pillSt('Normal'), tip: '≥' + TH.on + '% ของเป้า' },
            { label: 'เสี่ยง', n: risk, st: pillSt('Critical'), tip: 'ต่ำกว่า ' + TH.monitor + '% ของเป้า (เตือน/วิกฤต)' },
            { label: 'ข้อมูลไม่ครบ', n: incomplete, st: pillSt('Data Unavailable'), tip: 'ไม่มีเป้า ข้อมูลล่าช้า มีวันไม่มียอด หรือเริ่มมีข้อมูลกลางช่วง · เกณฑ์ปรับได้ใน config/ptbi_thresholds.json' }] }
        ];
        var k2 = function (l, v, n, c) { return { label: l, value: v, note: n || '', color: c || 'var(--line2)' }; };
        var kpis2 = [
          k2('ส่วนลด', S.mb(Dc), pbPct(pbDiv(Dc, G) * 100, 2) + ' ของยอดก่อนส่วนลด'),
          k2('ยอดหลังส่วนลด (รวม VAT)', S.mb(G - Dc), 'ไม่รวม VAT ' + S.mb(G - Dc - V) + ' · VAT ' + S.mb(V)),
          k2('ปริมาณ LPG', qL != null ? S.fmt(qL, 0) + ' ล.' : 'N/A', 'หน่วยตามระบบ POS (ลิตร) · ไม่รวมกับน้ำมัน'),
          k2('ปริมาณน้ำมัน', qO != null ? S.fmt(qO, 0) + ' ล.' : 'N/A', 'เฉพาะเชื้อเพลิง (ไม่รวมน้ำมันหล่อลื่น)'),
          k2('จำนวนบิล', S.fmt(Bl, 0), 'บิลไม่ซ้ำ ไม่รวมบิลยกเลิก · ' + S.fmt(pbDiv(Bl, el), 0) + ' บิล/วัน'),
          k2('ยอดเฉลี่ยต่อบิล', S.fmt(pbDiv(G, Bl), 0) + ' บาท', 'Σยอด ÷ Σบิล (ถ่วงน้ำหนัก)'),
          k2('ยอดเฉลี่ยต่อวัน', S.mb(daily), 'ผลรวมค่าเฉลี่ยต่อวันของแต่ละสาขา'),
          k2(single ? 'เป้ายอดขายเดือนนี้' : 'เป้ายอดขายของช่วง', T ? S.mb(T) : 'N/A', mtd && T ? 'เป้าสะสมถึงวันข้อมูลล่าสุด: ' + S.mb(TTD) : (T ? tgt.length + ' สาขาที่มีเป้า' : '')),
          k2('YTD ' + (+yr + 543), S.mb(ytd), 'ม.ค.–' + pbYmLabel(ym) + (ytdStart ? ' · ' + ytdStart + ' สาขาเริ่มมีข้อมูลระหว่างปี' : '')),
          k2('ประมาณการทั้งปี', fy != null ? S.mb(fy) : 'N/A', fy != null ? 'ยอดจริง ม.ค.–พ.ย. + ประมาณการ ธ.ค.' : 'แสดงเมื่อเลือกเดือน ธ.ค. เดือนเดียว — ไม่ประมาณการเดือนที่ยังไม่เกิด'),
          k2('YoY' + (mtd ? ' (ยอดต่อวัน)' : ''), yoyP ? pbChg((yoyC / yoyP - 1) * 100) : 'N/A', yoyP ? 'เทียบ ' + (single ? pbYmLabel(lym) : pbSpanLbl(LML)) + ' · ' + yoyL.length + ' สาขาที่มีข้อมูลปีก่อน' : 'ไม่มีข้อมูลช่วงเดียวกันปีก่อนที่ครบ', yoyP ? dcol(yoyC - yoyP) : ''),
          k2('สาขาตามเป้า / เสี่ยง / ข้อมูลไม่ครบ', onT + ' / ' + risk + ' / ' + incomplete, 'เกณฑ์: ≥' + TH.on + '% ตามเป้า · <' + TH.monitor + '% เสี่ยง (ปรับได้ใน config/ptbi_thresholds.json)')
        ];

        /* ---------- B · จัดอันดับสาขา (แยกตามประเภทธุรกิจ) ---------- */
        var SORTS = { g: ['ยอดขาย', function (x) { return x.r.c ? x.r.c.g : null; }], pace: [mtd ? 'Pace' : '% เป้า', function (x) { return x.pace; }], fa: ['ประมาณการ % เป้า', function (x) { return x.fa; }],
          mom: ['MoM', function (x) { return x.mom; }], yoy: ['YoY', function (x) { return x.yoy; }], gd: ['ยอด/วัน', function (x) { return x.gd; }], bd: ['บิล/วัน', function (x) { return x.bd; }],
          bpb: ['บาท/บิล', function (x) { return x.bpb; }], lpb: ['ลิตร/บิล', function (x) { return x.lpb; }], mp: ['สมาชิก %', function (x) { return x.mp; }] };
        var sk = SORTS[st.pbSort] ? st.pbSort : 'pace', sf = SORTS[sk][1];
        var ranked = rows.slice().sort(function (a, b) { var x = sf(a), y = sf(b); return (x == null) - (y == null) || (y - x) || a.r.b.code.localeCompare(b.r.b.code); });
        var rankIn = {};
        ['LPG', 'OIL'].forEach(function (t) { ranked.filter(function (x) { return x.r.b.type === t && sf(x) != null; }).forEach(function (x, i, a) { rankIn[x.r.b.code] = (i + 1) + '/' + a.length; }); });
        var rank = ranked.map(function (x) {
          var b = x.r.b, c = x.r.c, flag = !c ? (b.ok ? 'ไม่มียอดในช่วงนี้' : 'ดึงข้อมูลไม่สำเร็จ') : b.stale ? 'ข้อมูลล่าช้า ' + b.lag_days + ' วัน' : c.nm < NM ? 'มีข้อมูล ' + c.nm + '/' + NM + ' เดือน' : c.startPartial ? 'เริ่มมีข้อมูลกลางเดือน (' + c.n + ' วัน)' : c.gap ? 'มียอด ' + c.n + '/' + c.el + ' วัน' : !c.tg ? 'ไม่มีเป้า' : '';
          return { code: b.sid, name: b.name, co: b.company, chip: chip(b.company), type: PB_TYPE[b.type] || '–', rank: rankIn[b.code] ? '#' + rankIn[b.code] + ' ใน' + (PB_TYPE[b.type] || '') : '–',
            g: c ? S.mb(c.g) : '–', q: c && c.q != null ? S.fmt(c.q, 0) + ' ล.' : '–', pace: pbPct(x.pace), paceSt: NUM + 'font-weight: 600; color: ' + (x.pace == null ? 'var(--muted)' : x.pace >= TH.on ? UP : DOWN),
            fa: c ? S.mb(c.fc) : '–', faP: x.fa != null ? pbPct(x.fa) + ' ของเป้า' : (c ? 'ไม่มีเป้า' : ''), mom: pbChg(x.mom), momSt: NUM + 'color: ' + (x.mom == null ? 'var(--muted)' : dcol(x.mom)), yoy: pbChg(x.yoy), yoySt: NUM + 'color: ' + (x.yoy == null ? 'var(--muted)' : dcol(x.yoy)),
            gd: c ? S.fmt(x.gd, 0) : '–', qd: x.qd != null ? S.fmt(x.qd, 0) : '–', bd: c ? S.fmt(x.bd, 0) : '–', bpb: x.bpb != null ? S.fmt(x.bpb, 0) : '–', lpb: x.lpb != null ? S.fmt(x.lpb, 1) : '–', mp: pbPct(x.mp),
            sev: PB_SEV_TH[x.sev], sevSt: pbSevSt(x.sev), flag: flag, url: b.report_url || '', hasUrl: !!b.report_url,
            pick: function () { SS.pbBr = SS.pbBr === b.code ? '' : b.code; S.save(); S.fire(); } };
        });
        var sortBtns = Object.keys(SORTS).map(function (k) { return { label: SORTS[k][0], st: k === sk ? 'min-height: 32px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--brand); background: var(--brand); color: var(--card); font: inherit; font-size: 13px; cursor: pointer' : 'min-height: 32px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--line2); background: transparent; color: var(--muted); font: inherit; font-size: 13px; cursor: pointer', pick: function () { self.setState({ pbSort: k }); } }; });
        var top = ranked.filter(function (x) { return x.pace != null && !x.r.b.stale; });
        var best = top.slice(0, 3).map(function (x) { return x.r.b.sid + ' ' + x.r.b.name + ' (' + pbPct(x.pace) + ')'; }).join(' · ');

        /* ---------- C · ยอดขาย เป้า และประมาณการ ---------- */
        var dayMap = {}, prevMap = {};
        live.forEach(function (r) { r.b.daily.forEach(function (d) { if (d[0] > r.b.complete) return; var k = d[0].slice(0, 7), dd = +d[0].slice(8, 10); if (k === ym) dayMap[dd] = (dayMap[dd] || 0) + (d[1] || 0); if (k === pym) prevMap[dd] = (prevMap[dd] || 0) + (d[1] || 0); }); });
        var hasDaily = single && Object.keys(dayMap).length > 0;
        var dmax = Math.max.apply(null, [1].concat(Object.keys(dayMap).map(function (k) { return dayMap[k]; }), Object.keys(prevMap).map(function (k) { return prevMap[k]; })));
        var dayBars = [];
        for (var i = 1; i <= dim; i++) dayBars.push({ d: i, h: dayMap[i] != null ? 'height: ' + (dayMap[i] / dmax * 100 * p).toFixed(1) + '%; background: linear-gradient(180deg, var(--c-act), color-mix(in srgb, var(--c-act) 65%, var(--card))); border-radius: 3px 3px 0 0' : 'height: 0', tip: i + ' ' + pbYmLabel(ym) + ': ' + (dayMap[i] != null ? S.fmt(dayMap[i], 0) + ' บาท' : 'ยังไม่มีข้อมูล') + (prevMap[i] != null ? ' · เดือนก่อน ' + S.fmt(prevMap[i], 0) : ''), lab: i === 1 || i % 5 === 0 ? String(i) : '' });
        var prevPts = Object.keys(prevMap).map(Number).filter(function (d) { return d <= dim; }).sort(function (a, b) { return a - b; }).map(function (d) { return ((d - 0.5) / dim * 300).toFixed(1) + ',' + (120 - prevMap[d] / dmax * 120).toFixed(1); }).join(' ');
        /* สะสม: ยอดจริง vs เป้า (เส้นตรง) vs ประมาณการ */
        var cum = 0, cumPts = [], cmax = Math.max(T || 0, mtd ? FCall : G, 1);
        for (i = 1; i <= dim; i++) { if (dayMap[i] == null) break; cum += dayMap[i]; cumPts.push((i / dim * 300).toFixed(1) + ',' + (120 - cum / cmax * 120).toFixed(1)); }
        var tgtPts = T ? '0,120 300,' + (120 - T / cmax * 120).toFixed(1) : '';
        var fcPts = mtd && cumPts.length ? cumPts[cumPts.length - 1] + ' 300,' + (120 - FCall / cmax * 120).toFixed(1) : '';
        if (!single) {
          var cumA = 0, cumT = 0, tArr = ['0,120'], cmax2 = Math.max(T || 0, mtd ? FCall : G, 1); cumPts = ['0,120'];
          ML.forEach(function (m, j) { var v = 0, t = 0; live.forEach(function (r) { var x = pbMonth(r.b, m); if (x) { v += x.g; if (r.c.tg && x.tg) t += x.tg; } }); cumA += v; cumT += t;
            var xx = ((j + 1) / NM * 300).toFixed(1); cumPts.push(xx + ',' + (120 - cumA / cmax2 * 120).toFixed(1)); tArr.push(xx + ',' + (120 - cumT / cmax2 * 120).toFixed(1)); });
          cmax = cmax2; tgtPts = T ? tArr.join(' ') : ''; fcPts = mtd ? cumPts[NM - 1] + ' 300,' + (120 - FCall / cmax * 120).toFixed(1) : '';
        }
        var elB = single ? el : (mtd ? +String(M.asof).slice(8, 10) : dim);
        var remain = dim - elB, need = T && mtd && remain > 0 ? (T - gT) / remain : null;
        var cur = tgt.length ? pbSum(tgt.map(function (r) { var x = single ? r.c : pbMonth(r.b, ym); return x ? { v: x.g / x.el } : null; }), 'v') : null;
        var gapTxt = T ? (mtd ? 'ขาดอีก ' + S.mb(Math.max(T - gT, 0)) + ' ใน ' + remain + ' วัน → ต้องขายเฉลี่ย ' + S.mb(need) + '/วัน (ปัจจุบัน ' + S.mb(cur) + '/วัน · ' + (cur >= need ? 'พอ' : 'ต้องเพิ่ม ' + pbChg((need / cur - 1) * 100)) + ')' : (gT >= T ? 'เกินเป้า ' + S.mb(gT - T) : 'ต่ำกว่าเป้า ' + S.mb(T - gT))) + ' · คำนวณเฉพาะ ' + tgt.length + ' สาขาที่มีเป้า' : 'ไม่มีเป้าในสาขาที่เลือก';
        /* รายเดือน 13 เดือน */
        var mlist = months.filter(function (m) { return m <= ym; }).slice(-Math.max(13, NM));
        var mvals = mlist.map(function (m) { var v = 0, n = 0, t = 0; live.forEach(function (r) { var x = pbMonth(r.b, m); if (x) { v += x.g; n++; if (x.tg) t += x.tg; } }); return { m: m, v: v, n: n, t: t }; });
        var mmax = Math.max.apply(null, [1].concat(mvals.map(function (x) { return Math.max(x.v, x.t); })));
        var monthly = mvals.map(function (x) { return { lab: pbYmLabel(x.m) + (x.m === ym && mtd ? ' MTD' : ''), h: 'height: ' + (x.v / mmax * 100 * p).toFixed(1) + '%; background: ' + (ML.indexOf(x.m) >= 0 ? 'linear-gradient(180deg, var(--c-act), color-mix(in srgb, var(--c-act) 70%, var(--card)))' : 'var(--c-dim)') + '; border-radius: 4px 4px 0 0', tip: pbYmLabel(x.m) + ': ' + S.mb(x.v) + ' · ' + x.n + ' สาขา' + (x.t ? ' · เป้า ' + S.mb(x.t) : '') + (x.m === ym && mtd ? ' (MTD)' : ''), n: x.n + ' สาขา', tick: x.t ? 'bottom: ' + (x.t / mmax * 100).toFixed(1) + '%' : 'display: none' }; });
        /* สินค้า และราคา × ปริมาณ */
        var pm = {};
        var prodPrev = single ? [pym] : PML, prodMonths = {};
        live.forEach(function (r) { (r.b.products || []).forEach(function (x) { var inC = ML.indexOf(x[0]) >= 0; if (!inC && prodPrev.indexOf(x[0]) < 0) return; if (inC) prodMonths[x[0]] = 1; var k = x[2] + '|' + x[4]; var o = pm[k] = pm[k] || { name: x[2], unit: x[4], type: x[3], g: 0, q: 0, g0: 0, q0: 0, n: new Set() }; if (inC) { o.g += x[5] || 0; o.q += x[6] || 0; o.n.add(r.b.code); } else { o.g0 += x[5] || 0; o.q0 += x[6] || 0; } }); });
        var hasProd = Object.keys(pm).some(function (k) { return pm[k].g; });
        var prodG = Object.keys(pm).reduce(function (a, k) { return a + pm[k].g; }, 0);
        var prods = Object.keys(pm).map(function (k) { return pm[k]; }).filter(function (o) { return o.g; }).sort(function (a, b) { return b.g - a.g; }).map(function (o) {
          var pr = o.type === 'O' && o.q ? o.g / o.q : null, pr0 = o.type === 'O' && o.q0 ? o.g0 / o.q0 : null;
          return { name: o.name, share: pbPct(o.g / prodG * 100), g: S.mb(o.g), q: o.type === 'O' ? S.fmt(o.q, 0) + ' ' + (o.unit === 'L' ? 'ล.' : o.unit) : '–', price: pr ? S.fmt(pr, 2) : '–',
            dp: pr && pr0 ? pbChg((pr / pr0 - 1) * 100) : 'N/A', dq: o.type === 'O' && o.q0 && mtd ? 'ดูหัวข้อปัจจัย' : o.type === 'O' && o.q0 ? pbChg((o.q / o.q0 - 1) * 100) : 'N/A', n: o.n.size + ' สาขา' };
        });
        /* วันในสัปดาห์ (ข้อมูลรายวันที่มี) และชั่วโมงขายดี */
        var dw = [0, 0, 0, 0, 0, 0, 0], dn = [0, 0, 0, 0, 0, 0, 0], dset = {};
        live.forEach(function (r) { r.b.daily.forEach(function (d) { if (d[0] > r.b.complete || d[1] == null) return; dset[d[0]] = (dset[d[0]] || 0) + d[1]; }); });
        Object.keys(dset).forEach(function (k) { var w = new Date(k + 'T00:00:00Z').getUTCDay(); dw[w] += dset[k]; dn[w]++; });
        var dwAvg = dw.map(function (v, i) { return dn[i] ? v / dn[i] : null; }), dwMax = Math.max.apply(null, dwAvg.filter(function (v) { return v != null; }).concat([1])), dwAll = dwAvg.filter(function (v) { return v != null; });
        var dwMean = dwAll.length ? dwAll.reduce(function (a, b) { return a + b; }, 0) / dwAll.length : null;
        var dkeys = Object.keys(dset).sort();
        var dow = [1, 2, 3, 4, 5, 6, 0].map(function (w) { return { lab: PB_DOW[w], h: dwAvg[w] != null ? 'height: ' + (dwAvg[w] / dwMax * 100 * p).toFixed(1) + '%; background: ' + (dwAvg[w] >= dwMean ? 'linear-gradient(180deg, var(--c-act), color-mix(in srgb, var(--c-act) 65%, var(--card)))' : 'linear-gradient(180deg, var(--c-fc), color-mix(in srgb, var(--c-fc) 65%, var(--card)))') + '; border-radius: 4px 4px 0 0' : 'height: 0', v: dwAvg[w] != null ? S.mb(dwAvg[w]) : '–', idx: dwAvg[w] != null && dwMean ? pbChg((dwAvg[w] / dwMean - 1) * 100) : '', n: dn[w] + ' วัน' }; });
        var hm = {}; live.forEach(function (r) { (r.b.hours || []).forEach(function (h) { hm[h[0]] = hm[h[0]] || { g: 0, b: 0 }; hm[h[0]].g += h[1] || 0; hm[h[0]].b += h[2] || 0; }); });
        var hTot = Object.keys(hm).reduce(function (a, k) { return a + hm[k].g; }, 0), hMax = Math.max.apply(null, [1].concat(Object.keys(hm).map(function (k) { return hm[k].g; })));
        var hours = []; for (i = 0; i < 24; i++) hours.push({ h: hm[i] ? 'height: ' + (hm[i].g / hMax * 100 * p).toFixed(1) + '%; background: linear-gradient(180deg, var(--c-tgt), color-mix(in srgb, var(--c-tgt) 65%, var(--card))); border-radius: 2px 2px 0 0' : 'height: 0', lab: i % 3 === 0 ? String(i) : '', tip: i + ':00–' + i + ':59 · ' + (hm[i] ? S.mb(hm[i].g) + ' · ' + S.fmt(hm[i].b, 0) + ' บิล · ' + pbPct(hm[i].g / hTot * 100) : 'ไม่มียอด') });
        var peak = Object.keys(hm).sort(function (a, b) { return hm[b].g - hm[a].g; }).slice(0, 3).map(function (h) { return h + ':00 (' + pbPct(hm[h].g / hTot * 100) + ')'; }).join(' · ');
        /* ปัจจัยการเปลี่ยนแปลงยอดขาย (ช่วงวันเดียวกัน): จำนวนบิล × ลิตรต่อบิล × ราคาต่อลิตร แยกตามประเภทธุรกิจ */
        var drivers = [];
        ['LPG', 'OIL'].forEach(function (t) {
          var L = momL.filter(function (r) { return r.b.type === t && r.c.q && r.pm.q; }); if (!L.length) return;
          var c1 = { g: pbSum(L.map(function (r) { return r.c; }), 'g'), q: pbSum(L.map(function (r) { return r.c; }), 'q'), b: pbSum(L.map(function (r) { return r.c; }), 'b') };
          var c0 = { g: pbSum(L.map(function (r) { return r.pm; }), 'g'), q: pbSum(L.map(function (r) { return r.pm; }), 'q'), b: pbSum(L.map(function (r) { return r.pm; }), 'b') };
          var qb0 = c0.q / c0.b, qb1 = c1.q / c1.b, p0 = c0.g / c0.q, p1 = c1.g / c1.q;
          var eB = (c1.b - c0.b) * qb0 * p0, eQ = c1.b * (qb1 - qb0) * p0, eP = c1.q * (p1 - p0);
          var fx = function (v) { return (v >= 0 ? '+' : '−') + S.mb(Math.abs(v)); };
          drivers.push({ type: PB_TYPE[t] + ' · ' + L.length + ' สาขา', total: fx(c1.g - c0.g) + ' (' + pbChg((c1.g / c0.g - 1) * 100) + ')',
            items: [{ k: 'จำนวนบิล', v: fx(eB), d: S.fmt(c0.b, 0) + ' → ' + S.fmt(c1.b, 0) + ' บิล', st: NUM + 'font-weight: 600; color: ' + dcol(eB) },
              { k: 'ลิตรต่อบิล', v: fx(eQ), d: S.fmt(qb0, 2) + ' → ' + S.fmt(qb1, 2) + ' ล./บิล', st: NUM + 'font-weight: 600; color: ' + dcol(eQ) },
              { k: 'ราคาเฉลี่ยต่อลิตร', v: fx(eP), d: S.fmt(p0, 2) + ' → ' + S.fmt(p1, 2) + ' บาท/ล.', st: NUM + 'font-weight: 600; color: ' + dcol(eP) }] });
        });
        var drvNote = momP ? 'เทียบ ' + (single ? (mtd ? 'วันที่ 1–' + el + ' ' : '') + pbYmLabel(ym) + ' กับ ' + (mtd ? 'วันที่ 1–' + el + ' ' : '') + pbYmLabel(pym) : pbSpanLbl(ML) + ' กับ ' + pbSpanLbl(PML) + (mtd ? ' (ช่วงก่อนหน้าปรับเป็นจำนวนวันเท่ากัน)' : '')) + ' · ผลรวมสามปัจจัย = ส่วนต่างยอดขายพอดี · ราคา = ยอดก่อนส่วนลด ÷ ปริมาณ (รวมผลของ Product Mix) · เป็นการแยกส่วนทางคณิตศาสตร์ ไม่ใช่การพิสูจน์สาเหตุ' : 'ไม่มีช่วงเปรียบเทียบที่ใช้ได้';

        /* ---------- D · ลูกค้าและสมาชิก (ข้อมูลระดับสรุปเท่านั้น) ---------- */
        var MT = pbSum(C, 'mt'), mtNull = live.reduce(function (a, r) { return a + (r.c.mtNull || 0); }, 0);
        var mem = live.slice().sort(function (a, b) { return (b.c.mt || 0) / (b.c.b || 1) - (a.c.mt || 0) / (a.c.b || 1); }).map(function (r) {
          var c = r.c, pmm = r.pm && r.pm.b ? r.pm.mt / r.pm.b * 100 : null, cur2 = c.b ? (c.mt || 0) / c.b * 100 : null;
          return { name: r.b.sid + ' · ' + r.b.name, b: S.fmt(c.b, 0), mt: c.mt != null ? S.fmt(c.mt, 0) : '–', non: c.mt != null ? S.fmt(c.b - c.mt, 0) : '–', pen: pbPct(cur2), dpen: pmm != null && cur2 != null ? (cur2 - pmm >= 0 ? '+' : '−') + S.fmt(Math.abs(cur2 - pmm), 1) + ' จุด' : 'N/A',
            dSt: NUM + 'color: ' + (pmm != null && cur2 != null ? dcol(cur2 - pmm) : 'var(--muted)'), cards: c.mc != null ? S.fmt(c.mc, 0) + (c.mcPartial ? '*' : '') : '–', freq: c.mc ? S.fmt(c.mt / c.mc, 2) : '–' };
        });
        var memK = [
          { label: 'รายการสมาชิก (TC_MEMBER)', value: S.fmt(MT, 0), note: 'ใช้บัตรสมาชิกสะสมแต้ม (Point_Status = I00) · ' + period },
          { label: 'สัดส่วนรายการสมาชิก', value: pbPct(pbDiv(MT, Bl) * 100), note: 'Σรายการสมาชิก ÷ Σบิล (ถ่วงน้ำหนัก ไม่เฉลี่ย % ข้ามสาขา)' },
          { label: 'รายการไม่ใช่สมาชิก', value: MT != null ? S.fmt(Bl - MT, 0) : 'N/A', note: 'บิล − รายการสมาชิก · รวมลูกค้าองค์กร (ยังไม่ได้แยก Enterprise)' },
          { label: 'บัตร Active', value: SS.pbBr && live[0] && live[0].c.mc != null ? S.fmt(live[0].c.mc, 0) : single ? 'รายสาขา' : 'N/A', note: !single ? 'นับบัตรไม่ซ้ำได้เฉพาะเมื่อเลือกเดือนเดียว — รวมหลายเดือนแล้วบัตรซ้ำกัน' : SS.pbBr ? 'บัตรไม่ซ้ำในสาขานี้' : 'นับไม่ซ้ำภายในสาขา — ไม่รวมข้ามสาขาเพราะลูกค้าคนเดียวใช้ได้หลายสาขา (ดูตาราง)' }
        ];
        /* แนวโน้มสมาชิกรายเดือน (รายการสมาชิกรวมได้ · บัตรรวมได้เฉพาะเมื่อเลือกสาขาเดียว) */
        var mtr = mlist.map(function (m) { var t = 0, bb = 0, cc = null; live.forEach(function (r) { var x = pbMonth(r.b, m); if (x && x.mt != null) { t += x.mt; bb += x.b; if (SS.pbBr) cc = x.mc; } }); return { m: m, t: t, pen: bb ? t / bb * 100 : null, cc: cc }; });
        var penMax = Math.max.apply(null, [1].concat(mtr.map(function (x) { return x.pen || 0; })));
        var memTrend = mtr.map(function (x) { return { lab: pbYmLabel(x.m), h: x.pen != null ? 'height: ' + (x.pen / penMax * 100 * p).toFixed(1) + '%; background: linear-gradient(180deg, var(--c-prev), color-mix(in srgb, var(--c-prev) 65%, var(--card))); border-radius: 4px 4px 0 0' : 'height: 0', tip: pbYmLabel(x.m) + ': สมาชิก ' + pbPct(x.pen) + ' ของบิล · ' + S.fmt(x.t, 0) + ' รายการ' + (x.cc != null ? ' · บัตร Active ' + S.fmt(x.cc, 0) : ''), v: pbPct(x.pen, 0) }; });

        /* ---------- E · LPG supply / margin (ประมาณการจากค่าพารามิเตอร์ใน Power BI) และน้ำมัน ---------- */
        var lpg = live.filter(function (r) { return r.b.type === 'LPG' && r.b.lpg; }).map(function (r) {
          var c = r.c, L = r.b.lpg, kgD = c.q / c.el / L.litre_per_kg, kgF = c.mtd ? kgD * c.dim : c.q / L.litre_per_kg, price = c.q ? c.g / c.q : null, costL = L.cost_per_kg_vat / L.litre_per_kg;
          var mg = price != null ? (price - costL) / 1.07 : null, vmin = L.vendor_min_kg != null ? L.vendor_min_kg * (c.nm || 1) : null, gap = vmin != null ? kgF - vmin : null;
          return { r: r, name: r.b.sid + ' · ' + r.b.name, ld: S.fmt(c.q / c.el, 0), kg: S.fmt(kgF, 0), price: price != null ? S.fmt(price, 2) : '–', cost: S.fmt(costL, 2), mg: mg != null ? S.fmt(mg, 2) : '–', mgp: mg != null ? pbPct(mg / (price / 1.07) * 100) : '–',
            vm: vmin != null ? S.fmt(vmin, 0) : '–', gap: gap != null ? (gap >= 0 ? '+' : '−') + S.fmt(Math.abs(gap), 0) : '–', gapV: gap,
            st: gap == null ? 'ไม่มีขั้นต่ำ' : gap >= 0 ? 'ถึงขั้นต่ำ' : 'เสี่ยงไม่ถึงขั้นต่ำ', stSt: gap == null ? PILL_NA : gap >= 0 ? PILL_OK : PILL_BAD };
        }).sort(function (a, b) { return (a.gapV == null) - (b.gapV == null) || a.gapV - b.gapV; });
        var lpgNote = 'ปริมาณขายเป็นลิตรตามระบบ POS · กิโลกรัม = ลิตร ÷ ค่าแปลงของแต่ละสาขา · ต้นทุนต่อ กก. และค่าแปลงเป็นค่าพารามิเตอร์ (What-if) ใน Semantic Model ไม่ใช่ราคาซื้อจริง · '
          + 'ความเสี่ยงขั้นต่ำประเมินจากยอดขาย ไม่ใช่ยอดซื้อจริง จึงใช้ยืนยันสิทธิ์ Rebate ไม่ได้ · ' + (mtd ? 'ประมาณการ = ค่าเฉลี่ยต่อวัน × จำนวนวันของช่วง' : 'ช่วงจบแล้ว = ปริมาณจริง') + (single ? '' : ' · ขั้นต่ำ = ขั้นต่ำรายเดือน × จำนวนเดือนที่มีข้อมูล');
        var oil = prods.length && live.some(function (r) { return r.b.type === 'OIL'; }) ? prods.filter(function (x) { return !/LPG/i.test(x.name) && x.price !== '–'; }) : [];

        /* ---------- F · ความเสี่ยงและข้อยกเว้น ---------- */
        var risks = [];
        var addR = function (sev, br, issue, kpi, link) { risks.push({ sev: sev, sevTh: PB_SEV_TH[sev], sevSt: pbSevSt(sev), br: br, issue: issue, kpi: kpi, url: link || '', hasUrl: !!link }); };
        var medDisc = (function () { var a = live.map(function (r) { return r.c.d / r.c.g * 100; }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : null; })();
        rows.forEach(function (x) {
          var b = x.r.b, c = x.r.c, nm = b.sid + ' · ' + b.name, u = b.report_url;
          if (!b.ok) { addR('Data Unavailable', nm, 'ดึงข้อมูลจาก Semantic Model ไม่สำเร็จ', b.err || '', u); return; }
          if (b.stale) addR('Data Unavailable', nm, 'ข้อมูลล่าช้า (Stale)', 'ข้อมูลครบวันถึง ' + pbDate(b.complete) + ' · ช้ากว่ากลุ่ม ' + b.lag_days + ' วัน', u);
          if (!c) return;
          if (x.pace != null && x.sev !== 'Normal') addR(x.sev, nm, mtd ? 'ยอดขายต่ำกว่าเป้าสะสม และประมาณการไม่ถึงเป้า' : 'ยอดขายต่ำกว่าเป้า', (mtd ? 'Pace ' : '% เป้า ') + pbPct(x.pace) + ' · ขาด ' + S.mb((mtd ? c.ttd : c.tg) - c.tgG) + (mtd ? ' · ประมาณการ' + (single ? 'สิ้นเดือน ' : 'สิ้นช่วง ') + S.mb(c.fc) + ' จากเป้า ' + S.mb(c.tg) : ''), u);
          if (x.r.pm && x.r.pm.q && c.q != null) { var dv = (c.q / x.r.pm.q - 1) * 100; if (dv <= TH.vol_drop) addR('Warning', nm, 'ปริมาณขายลดลงผิดปกติ', 'ปริมาณ ' + pbChg(dv) + ' เทียบ' + (single ? 'ช่วงเดียวกันเดือนก่อน' : 'ช่วงก่อนหน้า'), u); }
          if (x.r.pm && x.r.pm.b) { var dt = (c.b / x.r.pm.b - 1) * 100; if (dt <= TH.tx_drop) addR('Monitor', nm, 'จำนวนบิลลดลง', 'บิล ' + pbChg(dt) + ' เทียบ' + (single ? 'ช่วงเดียวกันเดือนก่อน' : 'ช่วงก่อนหน้า'), u); }
          if (x.r.pm && x.r.pm.mt && c.mt != null) { var dm = (c.mt / x.r.pm.mt - 1) * 100; if (dm <= TH.mem_drop) addR('Monitor', nm, 'รายการสมาชิกลดลง', 'รายการสมาชิก ' + pbChg(dm) + ' (ใช้แทนฐานสมาชิก Active ที่รวมข้ามช่วงไม่ได้)', u); }
          if (medDisc && c.g && c.d / c.g * 100 > medDisc * TH.disc_x && c.d / c.g * 100 > 0.5) addR('Monitor', nm, 'อัตราส่วนลดสูงผิดปกติ', 'ส่วนลด ' + pbPct(c.d / c.g * 100, 2) + ' ของยอด · ค่ากลางกลุ่ม ' + pbPct(medDisc, 2), u);
          if (c.gap) addR('Data Unavailable', nm, 'มีวันที่ไม่มียอดขาย', 'มียอด ' + c.n + ' จาก ' + c.el + ' วัน — ตรวจ POS/การนำเข้า', u);
          if (c.mtNull) addR('Data Unavailable', nm, 'ข้อมูลสมาชิกว่างบางวัน', c.mtNull + ' วันไม่มีรายการสมาชิกเลยแม้มีบิล — อาจเป็นการส่งข้อมูล CRM ไม่ครบ (สมมติฐาน)', u);
          if (!c.tg) addR('Data Unavailable', nm, single ? 'ไม่มีเป้ายอดขายในเดือนนี้' : 'ไม่มีเป้ายอดขายในช่วงนี้', 'ไม่รวมในการคำนวณ % เป้าของกลุ่ม', u);
          var hist = b.monthly.filter(function (m) { return m[1] != null && m[9] && m[0] <= ym; }).slice(-3);
          if (hist.length === 3 && hist.every(function (m) { return m[1] / m[9] < 0.6; })) addR('Monitor', nm, 'ตรวจนิยามเป้า (KPI Calculation)', '3 เดือนล่าสุดทำได้ต่ำกว่า 60% ของเป้าทุกเดือน — เป้าอาจตั้งต่างนิยามกับยอดขาย', u);
        });
        lpg.forEach(function (l) { if (l.gapV != null && l.gapV < 0) addR('Warning', l.name, 'เสี่ยงไม่ถึงขั้นต่ำที่ผู้ขายแก๊สกำหนด (Rebate)', 'ประมาณการ ' + l.kg + ' กก. · ขั้นต่ำ ' + l.vm + ' กก. · ขาด ' + l.gap.replace('−', '') + ' กก. (ประมาณการจากยอดขาย)', l.r.b.report_url); });
        ['สต๊อกของแถมติดลบ (Free_OnHand_Now)', 'ส่วนต่างมิเตอร์กับยอดขาย (Meter_Gap_Litre)', 'กระทบยอดการชำระเงิน (Payment Reconciliation)'].forEach(function (k) { addR('Data Unavailable', 'ทุกสาขา', k, 'มีใน Power BI แต่ยังไม่ได้ดึงเข้า Dashboard (Phase 2) — เปิดรายงานต้นฉบับของสาขาเพื่อตรวจ', ''); });
        var SO = { Critical: 0, Warning: 1, Monitor: 2, 'Data Unavailable': 3, Normal: 4 };
        risks.sort(function (a, b) { return SO[a.sev] - SO[b.sev] || a.br.localeCompare(b.br); });
        var rCount = ['Critical', 'Warning', 'Monitor', 'Data Unavailable'].map(function (k) { return { label: PB_SEV_TH[k], n: risks.filter(function (r) { return r.sev === k; }).length, st: pbSevSt(k) }; });

        /* ---------- G · Insight สำหรับผู้บริหาร (ทุกข้อมีตัวเลขรองรับ · สาเหตุเป็นสมมติฐาน) ---------- */
        var ins = [];
        var addI = function (cat, sev, o) { ins.push(Object.assign({ cat: cat, sev: PB_SEV_TH[sev] || sev, sevSt: pbSevSt(sev) }, o)); };
        var tops = rows.filter(function (x) { return x.pace != null && !x.r.b.stale && x.r.c; });
        ['LPG', 'OIL'].forEach(function (t) {
          var a = tops.filter(function (x) { return x.r.b.type === t; }).sort(function (x, y) { return y.pace - x.pace; });
          if (a.length && a[0].pace >= TH.on) { var x = a[0]; addI('ผลงานเด่น', 'Normal', { co: x.r.b.company, br: x.r.b.sid + ' · ' + x.r.b.name, issue: 'นำกลุ่ม ' + PB_TYPE[t] + ' ด้าน' + (mtd ? 'ความเร็วเทียบเป้า' : 'การทำได้ตามเป้า'), kpi: (mtd ? 'Pace ' : '% เป้า ') + pbPct(x.pace) + ' · MoM ' + pbChg(x.mom), period: period,
            impact: 'เกินเป้า' + (mtd ? 'สะสม ' : ' ') + S.mb(x.r.c.tgG - (mtd ? x.r.c.ttd : x.r.c.tg)), driver: 'ใช้เป็นต้นแบบเทียบวิธีขาย/โปรโมชันกับสาขาประเภทเดียวกัน (สมมติฐาน — ต้องตรวจกับ AM)', action: 'ถอดบทเรียนสาขาต้นแบบ', role: 'AM / Strategy', url: x.r.b.report_url || '' }); }
          var w = a.filter(function (x) { return x.pace < TH.warning; }).sort(function (x, y) { return ((mtd ? y.r.c.ttd : y.r.c.tg) - y.r.c.tgG) - ((mtd ? x.r.c.ttd : x.r.c.tg) - x.r.c.tgG); })[0];
          if (w) addI('ประเด็นที่ต้องติดตาม', w.pace < TH.warning ? 'Critical' : 'Warning', { co: w.r.b.company, br: w.r.b.sid + ' · ' + w.r.b.name, issue: 'ยอดขายต่ำกว่าเป้ามากที่สุดใน' + PB_TYPE[t], kpi: (mtd ? 'Pace ' : '% เป้า ') + pbPct(w.pace) + ' · MoM ' + pbChg(w.mom) + ' · บิล/วัน ' + S.fmt(w.bd, 0), period: period,
            impact: 'ขาดเป้า' + (mtd ? 'สะสม ' : ' ') + S.mb((mtd ? w.r.c.ttd : w.r.c.tg) - w.r.c.tgG) + (mtd ? ' · ประมาณการสิ้น' + (single ? 'เดือน ' : 'ช่วง ') + pbPct(w.fa) + ' ของเป้า' : ''),
            driver: w.mom != null && w.mom < 0 ? 'ยอดลดลงจาก' + cmpLbl + ' — ดูหัวข้อปัจจัย (บิล / ลิตรต่อบิล / ราคา) เพื่อแยกว่ามาจากจำนวนลูกค้าหรือราคา (สมมติฐาน)' : 'ยอดไม่ได้ลดจาก' + cmpLbl + ' — เป้าอาจตั้งสูงกว่าศักยภาพหรือต่างนิยาม ควรทบทวนเป้า (สมมติฐาน)',
            action: 'ทบทวนแผนขายและเป้ากับผู้จัดการสาขา', role: 'OM / AM / Branch Manager', url: w.r.b.report_url || '' });
        });
        var lpgRisk = lpg.filter(function (l) { return l.gapV != null && l.gapV < 0; });
        if (lpgRisk.length) addI('ประเด็นที่ต้องติดตาม', 'Warning', { co: 'STG', br: lpgRisk.map(function (l) { return l.r.b.sid; }).join(', '), issue: 'ปริมาณ LPG ประมาณการต่ำกว่าขั้นต่ำที่ผู้ขายแก๊สกำหนด', kpi: lpgRisk.length + ' สาขา · ขาดรวม ' + S.fmt(-lpgRisk.reduce(function (a, l) { return a + l.gapV; }, 0), 0) + ' กก.', period: period,
          impact: 'อาจไม่ได้สิทธิ์ Rebate ของเดือน — ต้องยืนยันด้วยยอดซื้อจริง', driver: 'ประมาณการจากยอดขาย × ค่าแปลงหน่วย ไม่ใช่ยอดสั่งซื้อ (สมมติฐาน)', action: 'ตรวจยอดสั่งซื้อจริงเทียบขั้นต่ำ และวางแผนสั่งเติมก่อนสิ้นเดือน', role: 'Strategy / Finance / OM', url: '' });
        var lowMem = live.filter(function (r) { return r.c.b > 100 && r.c.mt != null; }).map(function (r) { return { r: r, v: r.c.mt / r.c.b * 100 }; }).sort(function (a, b) { return a.v - b.v; });
        if (lowMem.length > 2 && MT) { var lm = lowMem[0]; addI('โอกาสทางธุรกิจ', 'Monitor', { co: lm.r.b.company, br: lm.r.b.sid + ' · ' + lm.r.b.name, issue: 'สัดส่วนรายการสมาชิกต่ำที่สุดในขอบเขตที่เลือก', kpi: pbPct(lm.v) + ' เทียบกลุ่ม ' + pbPct(MT / Bl * 100), period: period,
          impact: 'หากเพิ่มสัดส่วนให้เท่าค่ากลุ่ม = รายการสมาชิกเพิ่มราว ' + S.fmt(Math.max(MT / Bl * lm.r.c.b - lm.r.c.mt, 0), 0) + ' รายการ', driver: 'อาจเกี่ยวกับการชวนสมัคร/สแกนบัตรที่หน้าลาน หรือฐานลูกค้าขาจร (สมมติฐาน)', action: 'ทบทวนขั้นตอนชวนสมัครและสแกนบัตรที่หน้าลาน', role: 'Strategy / Branch Manager', url: lm.r.b.report_url || '' }); }
        if (momP && drivers.length) { var dd = drivers.map(function (d) { var it = d.items.slice().sort(function (a, b) { return Math.abs(parseFloat(b.v.replace(/[^\d.]/g, ''))) - Math.abs(parseFloat(a.v.replace(/[^\d.]/g, ''))); })[0]; return d.type + ': ' + it.k + ' ' + it.v; }).join(' · ');
          addI('ข้อเสนอแนะ', momC >= momP ? 'Normal' : 'Monitor', { co: pbCos().join(' + '), br: SS.pbBr ? (live[0] || {}).b.sid : 'ทุกสาขาในตัวกรอง', issue: 'ยอดขาย' + (momC >= momP ? 'เพิ่มขึ้น' : 'ลดลง') + 'จาก' + cmpLbl + (mtd ? ' (จำนวนวันเท่ากัน)' : ''), kpi: pbChg((momC / momP - 1) * 100) + ' · ' + S.mb(momC - momP), period: period, impact: 'ปัจจัยที่มีผลมากที่สุด — ' + dd,
            driver: 'แยกส่วนทางคณิตศาสตร์ ไม่ใช่สาเหตุ — ราคาเปลี่ยนตามราคาประกาศของผู้ค้าน้ำมันเป็นปัจจัยภายนอก', action: momC >= momP ? 'รักษาจำนวนลูกค้าที่เพิ่มขึ้น และติดตามว่ามาจากราคาหรือจำนวนบิล' : 'มุ่งที่จำนวนบิลและลิตรต่อบิลซึ่งสาขาควบคุมได้มากกว่าราคา', role: 'Strategy / OM', url: '' }); }

        /* ---------- C (แบบ Power BI): แนวโน้มรายวัน · ยอดสะสม · เกจ · สรุปสถานะ · พฤติกรรมลูกค้า ---------- */
        var CUR = 'var(--c-act)', PRV = 'var(--c-prev)', TGC = 'var(--c-tgt)', FCC = 'var(--c-fc)';
        var dl = pbLine(1, [], []), cl, xlD = [];
        if (single) {
          for (i = 1; i <= dim; i++) if (i === 1 || i % 2 === 1 || i === dim) xlD.push([i - 1, String(i)]);
          var curPts = [], prvPts = [];
          for (i = 1; i <= dim; i++) { if (dayMap[i] != null) curPts.push([i - 1, dayMap[i], i + ' ' + pbYmLabel(ym) + ': ' + S.fmt(dayMap[i], 0) + ' บาท' + (prevMap[i] != null ? ' · ' + pbYmLabel(pym) + ' ' + S.fmt(prevMap[i], 0) : '')]);
            if (prevMap[i] != null) prvPts.push([i - 1, prevMap[i], i + ' ' + pbYmLabel(pym) + ': ' + S.fmt(prevMap[i], 0) + ' บาท']); }
          dl = pbLine(dim, [{ name: 'เดือนปัจจุบัน (' + pbYmLabel(ym) + ')', color: CUR, pts: curPts, dots: true, labels: true, width: 3 }, { name: 'เดือนก่อน (' + pbYmLabel(pym) + ')', color: PRV, pts: prvPts, dots: true, width: 2 }], xlD,
            { note: 'ปีก่อน: ยังไม่ได้ดึงข้อมูลรายวันของปีก่อนจาก Power BI (Phase 1 ดึงรายวันเฉพาะ 2 เดือนล่าสุด) · ชี้ที่จุดเพื่อดูยอด' });
          /* ยอดสะสม: จริง · ประมาณการ (ค่าเฉลี่ยต่อวัน × วัน) · เป้าสะสม */
          var ca2 = 0, actP = [], fcP = [], tgP = [], lastD = 0, perDay = 0;
          for (i = 1; i <= dim; i++) { if (dayMap[i] == null) break; ca2 += dayMap[i]; lastD = i; actP.push([i - 1, ca2, i + ' ' + pbYmLabel(ym) + ' · สะสม ' + S.fmt(ca2, 0) + ' บาท']); }
          perDay = lastD ? ca2 / lastD : 0;
          for (i = 1; i <= dim; i++) { fcP.push([i - 1, perDay * i, 'ประมาณการสะสมวันที่ ' + i + ': ' + S.fmt(perDay * i, 0)]); if (T) tgP.push([i - 1, T * i / dim, 'เป้าสะสมวันที่ ' + i + ': ' + S.fmt(T * i / dim, 0)]); }
          cl = pbLine(dim, [{ name: 'ยอดขายจริงสะสม', color: CUR, pts: actP, dots: true, width: 3.5 }, { name: 'ประมาณการสะสม', color: FCC, pts: fcP, dash: '8 4', width: 2.5 }].concat(T ? [{ name: 'เป้าหมายสะสม', color: TGC, pts: tgP, dash: '5 4', width: 2.5 }] : []), xlD);
        } else {
          var xlM = ML.map(function (m, j) { return [j, NM > 13 && j % 2 ? '' : pbYmLabel(m)]; });
          var ca3 = 0, ct3 = 0, aP = [], tP = [], fP = [];
          ML.forEach(function (m, j) { var v = 0, t = 0, f = 0; live.forEach(function (r) { var x = pbMonth(r.b, m); if (x) { v += x.g; f += x.fc; if (r.c.tg && x.tg) t += x.tg; } }); ca3 += v; ct3 += t;
            aP.push([j, ca3, pbYmLabel(m) + ' · ยอดเดือน ' + S.mb(v) + ' · สะสม ' + S.mb(ca3)]); fP.push([j, ca3 - v + f, 'ประมาณการสะสม ' + S.mb(ca3 - v + f)]); if (t) tP.push([j, ct3, 'เป้าสะสม ' + S.mb(ct3)]); });
          cl = pbLine(NM, [{ name: 'ยอดขายจริงสะสม', color: CUR, pts: aP, dots: true, labels: NM <= 12, width: 3.5 }].concat(mtd ? [{ name: 'ประมาณการสะสม', color: FCC, pts: fP, dash: '8 4', width: 2.5 }] : []).concat(tP.length ? [{ name: 'เป้าหมายสะสม', color: TGC, pts: tP, dash: '5 4', width: 2.5, dots: true }] : []), xlM);
        }
        /* เกจ และสรุปสถานะ (เฉพาะสาขาที่มีเป้า) */
        var gf = T ? Math.max(0, gT / T) : 0, gfc = Math.min(gf, 1), ef = T && mtd ? Math.min(TTD / T, 1) : null;
        var arcPt = function (f, r) { var a = Math.PI * (1 - f); return (100 + r * Math.cos(a)).toFixed(2) + ',' + (100 - r * Math.sin(a)).toFixed(2); };
        var aheadV = T ? gT - (mtd ? TTD : T) : null, endW = single ? 'เดือน' : 'ช่วง';
        /* เป้าของเดือนที่ Power BI ไม่มียอดขาย ไม่ถูกนับใน T — บอกไว้ใต้เกจ เพื่อไม่ให้อ่านเป็นเป้าเต็มของทุกสาขา */
        var exS = 0, exB = {}, exM = [];
        R.forEach(function (r) { ML.forEach(function (m) { var w = (r.b.monthly || []).filter(function (x) { return x[0] === m; })[0];
          if (w && w[9] && !pbMonth(r.b, m)) { exS += w[9]; (exB[r.b.sid] = exB[r.b.sid] || []).push(pbYmLabel(m)); if (exM.indexOf(m) < 0) exM.push(m); } }); });
        exM.sort(); var exN = Object.keys(exB);
        var exTxt = exS ? 'ไม่รวมเป้า ' + S.mb(exS) + ' ของ ' + (exN.length > 3 ? exN.length + ' สาขา' : exN.join(', ')) + ' เดือนที่ Power BI ไม่มียอด (' + pbYmLabel(exM[0]) + (exM.length > 1 ? ' – ' + pbYmLabel(exM[exM.length - 1]) : '') + ')' : '';
        var gg = { on: !!T, ex: exTxt, exOn: !!exTxt, exTip: exN.map(function (k) { return k + ': ' + exB[k][0] + (exB[k].length > 1 ? '–' + exB[k][exB[k].length - 1] : ''); }).join(' · '), sub: T ? period + ' · ' + tgt.length + ' สาขาที่มีเป้า' : 'ไม่มีเป้าในสาขาที่เลือก', d: gfc > 0 ? 'M20,100 A80,80 0 0 1 ' + arcPt(gfc, 80) : '', color: aheadV != null && aheadV >= 0 ? '#1E7A46' : '#B42318',
          mk: ef != null ? 'M' + arcPt(ef, 62) + ' L' + arcPt(ef, 98) : '', v: pbK(gT), pct: pbPct(gf * 100) + ' ของเป้า', max: pbK(T), aria: 'ยอด ' + S.mb(gT) + ' จากเป้า ' + S.mb(T),
          note: ef != null ? 'ขีดบนเกจ = จุดที่ควรอยู่ ณ ' + pbDate(M.asof) + ' (' + pbPct(ef * 100) + ' ของเป้า)' : 'ช่วงจบแล้ว = ยอดจริงเทียบเป้าทั้งช่วง' };
        var pill = function (ok) { return 'font-size: 13px; font-weight: 600; padding: 4px 12px; border-radius: 999px; background: ' + (ok ? '#E3F2E8; color: #1E7A46' : '#FCE4E1; color: #B42318'); };
        var ss = { title: 'สรุปสถานะ ' + period, badge: T ? (aheadV >= 0 ? '▲ เกินเป้า' : '▼ ต่ำกว่าเป้า') + (mtd ? 'สะสม ' : ' ') + S.mb(Math.abs(aheadV)) : 'ไม่มีเป้า', badgeSt: T ? pill(aheadV >= 0) : PILL_NA,
          barSt: 'width: ' + (gfc * 100).toFixed(1) + '%; background: ' + gg.color, mkSt: ef != null ? 'left: ' + (ef * 100).toFixed(1) + '%' : 'display: none',
          l: T ? 'ทำได้ ' + pbPct(gf * 100) + ' ของเป้า' : '', r: ef != null ? 'ขีด = จุดที่ควรอยู่ ณ ' + pbDate(M.asof) + ' (' + pbPct(ef * 100) + ')' : '',
          cards: T ? [{ label: 'ขายแล้ว' + (mtd ? (single ? ' ' + elB + ' วัน' : 'ถึง ' + pbDate(M.asof)) : ''), v: S.mb(gT), color: CUR, vc: 'var(--num)' }].concat(mtd ? [{ label: 'ควรอยู่ที่ ณ ' + pbDate(M.asof), v: S.mb(TTD), color: 'var(--ink)', vc: 'var(--ink)' }, { label: 'พยากรณ์สิ้น' + endW, v: S.mb(FC), color: FCC, vc: 'var(--ink)' }] : []).concat([{ label: 'เป้าทั้ง' + endW, v: S.mb(T), color: TGC, vc: 'var(--ink)' }]) : [{ label: 'ยอดขาย', v: S.mb(G), color: CUR, vc: 'var(--num)' }],
          lines: !T ? [] : mtd ? [{ color: CUR, v: remain > 0 ? 'ต้องทำวันละ ' + S.mb(Math.max(need, 0)) + ' ใน ' + remain + ' วันที่เหลือ · ' + (single ? 'ตอนนี้' : pbYmLabel(String(M.asof).slice(0, 7)) + ' ') + 'เฉลี่ยวันละ ' + S.mb(cur) + ' (' + pbPct(need > 0 ? cur / need * 100 : null, 0) + ' ของที่ต้องการ)' : 'ไม่เหลือวันในช่วง' },
            { color: FC >= T ? '#1E7A46' : '#B42318', v: 'ถ้ายังขายได้เท่านี้ สิ้น' + endW + 'จะ' + (FC >= T ? 'เกินเป้า ' : 'ขาดเป้า ') + S.mb(Math.abs(FC - T)) + ' · ข้อมูลล่าสุด ' + pbDate(M.asof) }]
            : [{ color: gT >= T ? '#1E7A46' : '#B42318', v: (gT >= T ? 'เกินเป้า ' : 'ต่ำกว่าเป้า ') + S.mb(Math.abs(gT - T)) + ' · คำนวณเฉพาะ ' + tgt.length + ' สาขาที่มีเป้า' }] };
        /* พฤติกรรมลูกค้ารายเดือน: บิลต่อวัน (แท่ง) และลิตรต่อบิลแยกตามประเภท (เส้น) */
        var types = {}; live.forEach(function (r) { types[r.b.type] = 1; }); var oneType = Object.keys(types).length === 1 ? Object.keys(types)[0] : null;
        /* ลิตรต่อบิลแยกตามประเภท (LPG กับน้ำมันไม่รวมกัน) — แต่ละประเภทมีแถบแกนของตัวเองเหนือแท่ง */
        var tyList = ['OIL', 'LPG'].filter(function (t) { return types[t]; });
        var TY_COL = { OIL: 'var(--c-tgt)', LPG: 'var(--c-prev)' };
        var tcRows = mlist.map(function (m) {
          var b2 = 0, q2 = 0, dd = 0, bt = {}, qt = {};
          live.forEach(function (r) { var x = pbMonth(r.b, m); if (x) { b2 += x.b || 0; q2 += x.q || 0; if (x.el > dd) dd = x.el; var t = r.b.type; if (x.b && x.q != null) { bt[t] = (bt[t] || 0) + x.b; qt[t] = (qt[t] || 0) + x.q; } } });
          var lt = {}; tyList.forEach(function (t) { lt[t] = bt[t] ? qt[t] / bt[t] : null; });
          return { m: m, b: b2, q: q2, d: dd, bd: dd ? b2 / dd : null, lpb: b2 && oneType ? q2 / b2 : null, lt: lt, qt: qt };
        });
        var nT = tcRows.length, bdMax = pbNice(Math.max.apply(null, [1].concat(tcRows.map(function (x) { return x.bd || 0; }))) * 1.9);
        var bands = tyList.length > 1 ? { OIL: [82, 96], LPG: [62, 76] } : { OIL: [70, 94], LPG: [70, 94] };
        var tySeries = [], tyLabs = [];
        tyList.forEach(function (t) {
          var vs = tcRows.map(function (x) { return x.lt[t]; }).filter(function (v) { return v != null; });
          if (!vs.length) return;
          var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), bd = bands[t];
          var yy = function (v) { return hi > lo ? bd[0] + (v - lo) / (hi - lo) * (bd[1] - bd[0]) : (bd[0] + bd[1]) / 2; };
          var pts = tcRows.map(function (x, j) { return x.lt[t] != null ? [j, yy(x.lt[t]) / 100 * bdMax, pbYmLabel(x.m) + ' · ' + PB_TYPE[t] + ': ' + S.fmt(x.lt[t], 1) + ' ลิตร/บิล'] : null; }).filter(Boolean);
          tySeries.push({ name: 'ลิตรต่อบิล ' + PB_TYPE[t] + ' (เส้น · แกนแยก)', color: TY_COL[t], pts: pts, dots: true, width: 3 });
          pts.forEach(function (p2) { tyLabs.push({ j: p2[0], y: p2[1], v: S.fmt(tcRows[p2[0]].lt[t], 1), c: TY_COL[t], below: tyList.length > 1 && t === 'LPG' }); });
        });
        var tc = pbLine(nT, tySeries, tcRows.map(function (x, j) { return [j, pbYmLabel(x.m)]; }),
          { max: bdMax, yfmt: function (v) { return S.fmt(v, 0); }, legExtra: [{ v: 'บิลต่อวัน (แท่ง · แกนซ้าย)', st: 'background: ' + CUR }],
            note: tyList.length > 1 ? 'ลิตรต่อบิลของ LPG กับน้ำมันแสดงเป็นคนละเส้น คนละแกน (ไม่บวกรวม) — ความสูงของเส้นเทียบได้เฉพาะในประเภทเดียวกัน ดูตัวเลขบนจุดหรือกด "ตาราง"' : '' });
        tc.bars = tcRows.map(function (x, j) { return { st: 'left: ' + tc.X(j).toFixed(2) + '%; width: ' + (60 / Math.max(nT, 1)).toFixed(2) + '%; height: ' + (x.bd ? x.bd / bdMax * 100 : 0).toFixed(1) + '%; background: ' + (ML.indexOf(x.m) >= 0 ? CUR : 'var(--c-dim)'), tip: pbYmLabel(x.m) + ': ' + S.fmt(x.bd, 1) + ' บิล/วัน · ' + S.fmt(x.b, 0) + ' บิล ใน ' + x.d + ' วัน' }; });
        var halo = '; text-shadow: 0 0 3px var(--c-halo), 0 0 3px var(--c-halo), 0 0 6px var(--c-halo)';
        tc.labs = tcRows.map(function (x, j) { return x.bd ? { st: 'left: ' + tc.X(j).toFixed(2) + '%; bottom: ' + (x.bd / bdMax * 100).toFixed(1) + '%; color: var(--ink); transform: translate(-50%, -4px)', v: S.fmt(x.bd, 1) } : null; }).filter(Boolean)
          .concat(tyLabs.map(function (l) { return { st: 'left: ' + tc.X(l.j).toFixed(2) + '%; bottom: ' + (l.y / bdMax * 100).toFixed(1) + '%; color: ' + l.c + '; font-weight: 700' + halo + (l.below ? '; transform: translate(-50%, 22px)' : ''), v: l.v }; }));
        tc.sub = (oneType ? PB_TYPE[oneType] + ' · ' : '') + 'บิลต่อวัน = จำนวนบิล ÷ วันที่มีข้อมูล · ลิตรต่อบิล = ปริมาณ ÷ บิล · แท่งสีเด่น = ช่วงที่เลือก · แท่งสีจาง = เดือนอื่น';
        /* ---------- ปุ่ม "ตาราง" ของแต่ละกราฟ: แสดงข้อมูลชุดเดียวกับกราฟเป็นตาราง + ส่งออก CSV ---------- */
        var TBL = st.pbTbl || {};
        var thL = 'padding: 8px 10px; border-bottom: 2px solid var(--line2); font-size: 13px; color: var(--muted); text-align: left; font-weight: 600; white-space: nowrap';
        var thR = thL.replace('text-align: left', 'text-align: right'), tdL = 'padding: 8px 10px; border-bottom: 1px solid var(--line); color: var(--ink); white-space: nowrap';
        var tdR = tdL + "; text-align: right; font-family: 'Outfit', sans-serif";
        var nf = function (v, dp) { return v == null || !isFinite(v) ? '–' : S.fmt(v, dp || 0); };
        var mkTb = function (key, name, cols, rows) {
          var on = !!TBL[key];
          return { on: on, pressed: String(on), lbl: on ? 'ซ่อนตาราง' : 'ตาราง',
            st: 'min-height: 34px; padding: 0 14px; border-radius: 999px; font: inherit; font-size: 13px; cursor: pointer; border: 1px solid ' + (on ? 'var(--brand); background: var(--brand); color: var(--card)' : 'var(--line2); background: transparent; color: var(--ink)'),
            toggle: function () { var t = Object.assign({}, st.pbTbl || {}); t[key] = !on; self.setState({ pbTbl: t }); },
            csv: function () { S.csv('STAR_PT_BI_' + name + '_' + sp.key + '.csv', cols.map(function (c) { return c[0]; }), rows.map(function (r) { return r.map(function (c) { return c && typeof c === 'object' ? c.raw : c; }); })); },
            cols: cols.map(function (c) { return { h: c[0], st: c[1] ? thR : thL }; }),
            rows: rows.map(function (r) { return { cells: r.map(function (c, i) { var o = c && typeof c === 'object'; return { v: o ? c.v : c, st: (cols[i][1] ? tdR : tdL) + (o && c.st ? '; ' + c.st : '') }; }) }; }) };
        };
        var cell = function (v, txt, stl) { return { raw: v == null || !isFinite(v) ? '' : +(+v).toFixed(2), v: txt, st: stl || '' }; };
        var chgCell = function (a, b) { var v = a != null && b ? (a / b - 1) * 100 : null; return cell(v, pbChg(v), v == null ? '' : 'color: ' + dcol(v)); };
        var tDaily = [];
        if (single) for (i = 1; i <= dim; i++) if (dayMap[i] != null || prevMap[i] != null) tDaily.push([i + ' ' + pbYmLabel(ym), cell(dayMap[i], nf(dayMap[i])), cell(prevMap[i], nf(prevMap[i])), chgCell(dayMap[i], prevMap[i])]);
        var tCum = [], ca = 0, ct = 0;
        if (single) { for (i = 1; i <= dim; i++) { if (dayMap[i] == null) break; ca += dayMap[i]; var tt = T ? T * i / dim : null; tCum.push([i + ' ' + pbYmLabel(ym), cell(dayMap[i], nf(dayMap[i])), cell(ca, nf(ca)), cell(tt, nf(tt)), cell(tt ? ca / tt * 100 : null, pbPct(tt ? ca / tt * 100 : null))]); } }
        else ML.forEach(function (m) { var v = 0, t = 0; live.forEach(function (r) { var x = pbMonth(r.b, m); if (x) { v += x.g; if (r.c.tg && x.tg) t += x.tg; } }); ca += v; ct += t;
          tCum.push([pbYmLabel(m) + (m === ym && mtd ? ' (MTD)' : ''), cell(v, nf(v)), cell(ca, nf(ca)), cell(ct || null, nf(ct || null)), cell(ct ? ca / ct * 100 : null, pbPct(ct ? ca / ct * 100 : null))]); });
        var tMon = mvals.map(function (x) { return [pbYmLabel(x.m) + (x.m === ym && mtd ? ' (MTD)' : '') + (ML.indexOf(x.m) >= 0 ? ' •' : ''), cell(x.v, nf(x.v)), cell(x.t || null, nf(x.t || null)), cell(x.t ? x.v / x.t * 100 : null, pbPct(x.t ? x.v / x.t * 100 : null)), cell(x.n, String(x.n))]; });
        var tDow = [1, 2, 3, 4, 5, 6, 0].map(function (w) { return [PB_DOW[w], cell(dwAvg[w], nf(dwAvg[w])), cell(dwAvg[w] != null && dwMean ? (dwAvg[w] / dwMean - 1) * 100 : null, dwAvg[w] != null && dwMean ? pbChg((dwAvg[w] / dwMean - 1) * 100) : '–'), cell(dn[w], String(dn[w]))]; });
        var tHr = []; for (i = 0; i < 24; i++) if (hm[i]) tHr.push([(i < 10 ? '0' : '') + i + ':00–' + (i < 10 ? '0' : '') + i + ':59', cell(hm[i].g, nf(hm[i].g)), cell(hm[i].b, nf(hm[i].b)), cell(hm[i].b ? hm[i].g / hm[i].b : null, nf(hm[i].b ? hm[i].g / hm[i].b : null)), cell(hTot ? hm[i].g / hTot * 100 : null, pbPct(hTot ? hm[i].g / hTot * 100 : null))]);
        var tMem = mtr.map(function (x) { return [pbYmLabel(x.m), cell(x.t, nf(x.t)), cell(x.pen, pbPct(x.pen)), cell(x.cc, x.cc != null ? nf(x.cc) : '–')]; });
        var tb = {
          daily: mkTb('daily', 'ยอดรายวัน', [['วันที่'], ['ยอดขาย (บาท)', 1], [pbYmLabel(pym) + ' วันเดียวกัน', 1], ['เปลี่ยนแปลง', 1]], tDaily),
          cum: mkTb('cum', 'ยอดสะสม', [[single ? 'วันที่' : 'เดือน'], [single ? 'ยอดวันนั้น' : 'ยอดเดือน', 1], ['ยอดสะสม', 1], ['เป้าสะสม', 1], ['% เป้าสะสม', 1]], tCum),
          monthly: mkTb('monthly', 'ยอดรายเดือน', [['เดือน (• = ในช่วงที่เลือก)'], ['ยอดขาย (บาท)', 1], ['เป้า', 1], ['% เป้า', 1], ['สาขา', 1]], tMon),
          dow: mkTb('dow', 'วันในสัปดาห์', [['วัน'], ['ยอดเฉลี่ยต่อวัน', 1], ['เทียบค่าเฉลี่ย', 1], ['จำนวนวัน', 1]], tDow),
          hours: mkTb('hours', 'รายชั่วโมง', [['ช่วงเวลา'], ['ยอดขาย (บาท)', 1], ['บิล', 1], ['บาท/บิล', 1], ['สัดส่วน', 1]], tHr),
          tcta: mkTb('tcta', 'พฤติกรรมลูกค้า', [['เดือน'], ['บิล', 1], ['วันที่มีข้อมูล', 1], ['บิล/วัน', 1]].concat(tyList.reduce(function (a, t) { return a.concat([['ปริมาณ ' + PB_TYPE[t] + ' (ลิตร)', 1], ['ลิตร/บิล ' + PB_TYPE[t], 1]]); }, [])), tcRows.map(function (x) { return [pbYmLabel(x.m) + (ML.indexOf(x.m) >= 0 ? ' •' : ''), cell(x.b, nf(x.b)), cell(x.d, String(x.d)), cell(x.bd, nf(x.bd, 1))].concat(tyList.reduce(function (a, t) { return a.concat([cell(x.qt[t], nf(x.qt[t])), cell(x.lt[t], nf(x.lt[t], 1))]); }, [])); })),
          mem: mkTb('mem', 'สมาชิกรายเดือน', [['เดือน'], ['รายการสมาชิก', 1], ['% ของบิล', 1], ['บัตร Active', 1]], tMem)
        };
        /* ---------- สถานะข้อมูล ---------- */
        var stale = all.filter(function (b) { return b.ok && b.stale; }).length, partial = all.filter(function (b) { return b.partial_day; }).length;
        var status = all.filter(function (b) { return pbInCo(b) && (!SS.pbType || b.type === SS.pbType); }).map(function (b) {
          return { code: b.sid, name: b.name, type: PB_TYPE[b.type] || '–', complete: b.ok ? pbDate(b.complete) : '–', refreshed: b.refreshed ? b.refreshed.replace(/^(\d{4})-(\d\d)-(\d\d)/, function (m, y, mo, d) { return +d + '/' + +mo + '/' + (+y + 543); }) + ' น.' : '–',
            st: !b.ok ? 'ดึงไม่สำเร็จ' : b.stale ? 'ล่าช้า ' + b.lag_days + ' วัน' : 'ล่าสุด', stSt: !b.ok ? PILL_BAD : b.stale ? PILL_WAIT : PILL_OK, note: b.ok ? (b.partial_day ? 'Refresh ระหว่างวัน ' + pbDate(b.partial_day) + ' (ไม่นับวันนั้น)' : '') : (b.err || ''), url: b.report_url || '', hasUrl: !!b.report_url };
        });
        var ex = M.extracted_at ? new Date(M.extracted_at) : null;
        var exTxt = ex ? S.thDate(S.dayOf(M.extracted_at.slice(0, 10))) + ' ' + ex.toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' }) + ' น.' : '–';
        var sKpis = [
          { label: 'แหล่งข้อมูล', value: 'Power BI', note: (M.workspace || '') + ' · POS หน้าสถานี · อ่านอย่างเดียว' },
          { label: 'วันที่ข้อมูลครบวันล่าสุด', value: pbDate(M.asof), note: partial ? partial + ' สาขา refresh ระหว่างวันถัดไป — ตัดวันนั้นออก' : 'ทุกสาขา' },
          { label: 'ดึงข้อมูลล่าสุด (Claude · Fabric IQ)', value: exTxt, note: 'Power BI refresh ' + (M.refreshed_min || '–').slice(11) + '–' + (M.refreshed_max || '–').slice(11) + ' น. (' + pbDate((M.refreshed_max || '').slice(0, 10)) + ')' },
          { label: 'Semantic Model ที่ดึงสำเร็จ', value: M.models_ok + '/' + M.models_total, note: (M.models_fail ? 'ไม่สำเร็จ ' + M.models_fail + ' · ' : '') + (stale ? 'ล่าช้า ' + stale + ' สาขา' : 'ไม่มีสาขาล่าช้า') + ' · ไม่นับ ' + (M.excluded || []).join(', ') }
        ];
        var csvRank = function () { S.csv('STAR_PT_BI_จัดอันดับสาขา_' + sp.key + '.csv', ['สาขา', 'ชื่อ', 'บริษัท', 'ประเภท', 'ช่วงข้อมูล', 'ยอดก่อนส่วนลด', 'ส่วนลด', 'ยอดหลังส่วนลด', 'VAT', 'ปริมาณ (ลิตร)', 'บิล', 'รายการสมาชิก', 'บัตร Active (ในสาขา)', 'เป้าเดือน', 'เป้าสะสม', 'Pace/% เป้า', 'Forecast', 'MoM %', 'YoY %', 'สถานะ', 'หมายเหตุ'],
          ranked.map(function (x, i) { var b = x.r.b, c = x.r.c || {}; return [b.sid, b.name, b.company, PB_TYPE[b.type] || '', c.ym ? (c.mtd ? '1-' + c.el + ' ' : '') + c.ym : '', c.g, c.d, c.g != null ? c.g - c.d : '', c.v != null ? +c.v.toFixed(2) : '', c.q, c.b, c.mt, c.mc, c.tg, c.ttd != null ? +c.ttd.toFixed(2) : '', x.pace != null ? +x.pace.toFixed(2) : '', c.fc != null ? +c.fc.toFixed(2) : '', x.mom != null ? +x.mom.toFixed(2) : '', x.yoy != null ? +x.yoy.toFixed(2) : '', PB_SEV_TH[x.sev], rank[i].flag]; })); };
        var csvRisk = function () { S.csv('STAR_PT_BI_ความเสี่ยง_' + sp.key + '.csv', ['ระดับ', 'สาขา', 'ประเด็น', 'ตัวชี้วัด'], risks.map(function (r) { return [r.sevTh, r.br, r.issue, r.kpi]; })); };
        var na = [
          { k: 'บัตรใหม่ / กลับมา / รักษาไว้ · Retention', why: 'ต้องใช้ประวัติรายบัตร — ไม่ดึงเลขบัตรสมาชิกเข้า Dashboard (ข้อมูลส่วนบุคคล) · Phase 2: ให้ Power BI คำนวณเป็นยอดรวมรายเดือนแล้วดึงเฉพาะตัวเลข' },
          { k: 'ลูกค้าองค์กร (Enterprise / Fleet)', why: 'มีตาราง Enterprise_Solution_Bill ใน Semantic Model แต่ยังไม่ได้ดึงใน Phase 1' },
          { k: 'กำไรน้ำมันต่อลิตร · Reorder Point · Stock Coverage', why: 'มี Measure ใน Power BI (Oil_Margin_PerLitre, Oil_ROP_Litre, Oil_Cover_Days) แต่ขึ้นกับพารามิเตอร์ต้นทุน/ถัง ต้องยืนยันนิยามกับเจ้าของรายงานก่อนดึง' },
          { k: 'ยอดซื้อ LPG จริง', why: 'Semantic Model มีเฉพาะยอดขายและขั้นต่ำของผู้ขาย — สิทธิ์ Rebate ต้องยืนยันจากยอดซื้อ (TRCloud/ใบส่งของ)' },
          { k: 'Area / Region', why: 'ยังไม่มีทะเบียนพื้นที่ที่ยืนยันแล้ว — ไม่สร้างกลุ่มพื้นที่เอง' }
        ];
        return Object.assign(th, { pt: { stamp: 'ข้อมูลจาก Power BI · ครบวันถึง ' + pbDate(M.asof) + ' · ดึง ' + exTxt }, pb: {
          empty: !live.length, emptyMsg: 'ไม่มีข้อมูลในช่วงเดือน/ตัวกรองที่เลือก', asof: pbDate(M.asof), period: period, cov: cov, sub: 'ยอดขายหน้าสถานี PT จาก Power BI · ' + period + ' · ' + cov + (SS.pbBr ? '' : ' · คลิกชื่อสาขาในตารางเพื่อดูรายสาขา'),
          kpis: kpis, kpis2: kpis2, groups: groups, tb: tb, dl: dl, cl: cl, gg: gg, ss: ss, tc: tc, noDailyOn: !hasDaily, best: best ? 'นำกลุ่มตาม' + SORTS[sk][0] + ': ' + best : '', rank: rank, sortBtns: sortBtns, sortLbl: 'เรียงตาม ' + SORTS[sk][0] + ' · อันดับนับแยก LPG / น้ำมัน · ไม่ตัดสินจากยอดรวมอย่างเดียว',
          hasDaily: hasDaily, noDaily: hasDaily ? '' : !single ? 'กราฟรายวันแสดงเมื่อเลือกช่วงเวลาเดือนเดียว — ช่วงหลายเดือนดูกราฟรายเดือนและยอดสะสมด้านขวา' : 'ข้อมูลรายวันมีเฉพาะ ' + pbYmLabel(pbPrevYm((M.asof || '').slice(0, 7), 1)) + '–' + pbYmLabel((M.asof || '').slice(0, 7)) + ' (Phase 1) — เลือกเดือนดังกล่าวเพื่อดูกราฟรายวัน', daily: dayBars, prevPts: prevPts, cumPts: cumPts.join(' '), tgtPts: tgtPts, fcPts: fcPts,
          dailyLbl: single ? 'ยอดขายรายวัน ' + pbYmLabel(ym) + ' เทียบ ' + pbYmLabel(pym) + ' (วันที่เดียวกัน) · ' + cov : 'ช่วงที่เลือก ' + pbSpanLbl(ML), cumLbl: single ? 'สะสมตั้งแต่ต้นเดือน · ประมาณการ = ค่าเฉลี่ยต่อวันที่ผ่านมา × จำนวนวัน · เป้าสะสม = เป้าเดือน × วัน ÷ วันในเดือน' : 'สะสมรายเดือน ' + pbSpanLbl(ML) + ' · เป้าสะสม = ผลรวมเป้าของเดือนที่ผ่านมา',
          dmax: S.mb(dmax), dmaxTxt: hasDaily ? ' · สูงสุด ' + S.mb(dmax) : '', cmax: S.mb(cmax), gapTxt: gapTxt, monthly: monthly, monthlyLbl: 'ยอดขายรายเดือน (' + mlist.length + ' เดือน · แท่งสีเด่น = ช่วงที่เลือก · แท่งสีจาง = เดือนอื่น)', drvLbl: 'ปัจจัยที่ทำให้ยอดขายเปลี่ยน (' + (single ? 'MoM' : 'เทียบช่วงก่อนหน้า') + ')', monthlyNote: 'จำนวนสาขาที่มีข้อมูลแต่ละเดือนต่างกัน (เปิดใช้ POS ไม่พร้อมกัน) — ใต้แท่งแสดงจำนวนสาขา · ขีดสีฟ้า/น้ำเงินเหนือแท่ง = เป้ารวมของเดือน (ชี้ที่แท่งเพื่อดูตัวเลข)',
          hasProd: hasProd, prods: prods, prodNote: 'ราคาเฉลี่ย = ยอดก่อนส่วนลด ÷ ปริมาณ (บาท/ลิตร รวม VAT) · Δ ราคา เทียบ ' + (single ? pbYmLabel(pym) + ' ทั้งเดือน' : pbSpanLbl(PML)) + ' · ข้อมูลรายสินค้ามีเฉพาะ 2 เดือนล่าสุด' + (!single && hasProd ? ' — ในช่วงนี้มีข้อมูลรายสินค้า ' + Object.keys(prodMonths).length + '/' + NM + ' เดือน (' + Object.keys(prodMonths).sort().map(pbYmLabel).join(', ') + ')' : ''),
          dow: dow, dowNote: 'เฉลี่ยยอดขายต่อวันตามวันในสัปดาห์ จากข้อมูลรายวัน ' + (dkeys.length ? pbDate(dkeys[0]) + ' – ' + pbDate(dkeys[dkeys.length - 1]) + ' (' + dkeys.length + ' วัน)' : '–') + ' · ตัวเลข % = เทียบค่าเฉลี่ยทุกวัน · แท่งสีเด่น = สูงกว่าค่าเฉลี่ย · แท่งสีส้ม = ต่ำกว่าค่าเฉลี่ย',
          hours: hours, peak: peak ? 'ชั่วโมงขายดี: ' + peak + ' · ช่วงข้อมูลเดียวกับรายวัน' : '', drivers: drivers, drvNote: drvNote, hasDrivers: drivers.length > 0,
          memK: memK, mem: mem, memTrend: memTrend, memNote: 'สัดส่วนรายการสมาชิก = รายการที่ใช้บัตรสะสมแต้ม ÷ บิล · * บัตร Active ของเดือนที่ยังไม่จบรวมวันที่ refresh ระหว่างวัน · ไม่แสดงชื่อหรือเลขบัตรสมาชิก' + (mtNull ? ' · มี ' + mtNull + ' วัน-สาขาที่ข้อมูลสมาชิกว่าง' : ''),
          lpg: lpg, hasLpg: lpg.length > 0, lpgNote: lpgNote, oil: oil, hasOil: oil.length > 0, oilNote: 'กำไรต่อลิตรของน้ำมัน: Data Unavailable ใน Phase 1 (ดูหัวข้อสิ่งที่ยังไม่แสดง)',
          risks: risks, rCount: rCount, csvRank: csvRank, csvRisk: csvRisk, ins: ins, hasIns: ins.length > 0,
          sKpis: sKpis, status: status, na: na,
          rules: 'ยอดขาย = Goods_Amt ของบิลที่ไม่ถูกยกเลิก (Sales_Net ใน Power BI = ก่อนส่วนลด รวม VAT) · ยอดหลังส่วนลด = ก่อนส่วนลด − ส่วนลด · VAT = 7/107 ของยอดหลังส่วนลด (ตรวจแล้วตรงทุกสาขาทุกเดือน) · % รวมกลุ่มคำนวณจาก ΣA ÷ ΣB · ไม่บวกยอดนี้กับรายได้ TRCloud'
        } });
      }
    };
  };

  /* ================= การเงิน · รายงานการเงิน (Financial Summary · Management P&L · YTD งวดบัญชี · กระทบยอด) =================
     ตัวเลขหลักทั้งหมดมาจาก TRCloud งบทดลองรายเดือน (data/fin.json จาก scripts/build_fin.py)
     ไฟล์บัญชีใช้เพียง: โครงจัดกลุ่มบัญชี · ตัวเลขปีก่อนจากโปรแกรม Express (เทียบ YoY) · กระทบยอดกับ TRCloud */
  var FIN_CO = ['STG', 'STP', 'TWP'];
  var FIN_SGA = { sell: 1, salary: 1, rental: 1, rm: 1, util: 1, bank: 1, director: 1, prof: 1, ins: 1, csr: 1, travel: 1, baddebt: 1, taxdues: 1, others: 1 };
  var FIN_INC = { sales: 1, service: 1, rentinc: 1, other: 1 };
  var FIN_COST = { cogs: 1, sga: 1, sell: 1, salary: 1, rental: 1, rm: 1, util: 1, bank: 1, director: 1, prof: 1, ins: 1, csr: 1, travel: 1, baddebt: 1, taxdues: 1, others: 1, prov: 1, dep: 1, amort: 1, int: 1, tax: 1 };
  var finD = function () { return S.data.fin || { months: [], pl: { GRP: {} }, lines: [], accounts: {}, prior: {}, flags: {}, rec: [], rec_acc: [], notes: [], unmapped: [], acct_months: [], mtd: {} }; };
  var finCos = function () { var c = S.S.finCos; c = Array.isArray(c) ? c.filter(function (x) { return FIN_CO.indexOf(x) >= 0; }) : []; return c.length ? c : FIN_CO.slice(); };
  var finYm = function (ym) { return S.thMonth(+ym.slice(0, 4), +ym.slice(5, 7) - 1); };
  var finYmF = function (ym) { return S.TH_MF ? S.TH_MF[+ym.slice(5, 7) - 1] + ' ' + (+ym.slice(0, 4) + 543) : finYm(ym); };
  var finPrevYm = function (ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - (n || 1); while (m < 1) { m += 12; y--; } return y + '-' + (m < 10 ? '0' : '') + m; };
  var finB = function (v) { return v == null || !isFinite(v) ? '–' : v < 0 ? '(' + S.fmt(-v, 0) + ')' : S.fmt(v, 0); };
  var finM = function (v) { return v == null || !isFinite(v) ? '–' : v < 0 ? '(' + S.fmt(-v / 1e6, 2) + ')' : S.fmt(v / 1e6, 2); };
  var finChg = function (a, b) { return a == null || b == null || !b ? null : (a - b) / Math.abs(b) * 100; };
  var finDefMonth = function (D) { var ok = D.months.filter(function (m) { return !D.flags[m]; }); return ok.length ? ok[ok.length - 1] : D.months[D.months.length - 1]; };
  /* มีข้อมูลเดือน ym ครบทุกบริษัทที่เลือกหรือไม่ (ปีปัจจุบัน = TRCloud · ปีก่อน = ไฟล์ Express) */
  var finHas = function (D, cos, ym) {
    if (!ym) return false;
    if (D.months.indexOf(ym) >= 0) return true;
    return cos.every(function (c) { var p = D.prior[c]; return p && p.months.indexOf(ym) >= 0; });
  };
  var finV = function (D, cos, k, ym) {
    if (!finHas(D, cos, ym)) return null;
    if (k === 'gmp') { var i = finV(D, cos, 'income', ym), g = finV(D, cos, 'gm', ym); return i ? g / i * 100 : null; }
    var t = 0; cos.forEach(function (c) { var L = (D.pl[c] || {})[k]; t += L && L[ym] != null ? L[ym] : 0; }); return t;
  };
  var finSum = function (D, cos, k, list) {
    if (!list.length || !list.every(function (m) { return finHas(D, cos, m); })) return null;
    if (k === 'gmp') { var i = finSum(D, cos, 'income', list), g = finSum(D, cos, 'gm', list); return i ? g / i * 100 : null; }
    return list.reduce(function (t, m) { return t + finV(D, cos, k, m); }, 0);
  };
  /* ตารางทั่วไป: cols [{h, r, w}] · rows [{cells:[ค่าแสดง], raw:[ค่าดิบสำหรับ CSV], kind, cst:[สไตล์เพิ่มต่อช่อง]}] */
  var FIN_TH = 'padding: 9px 10px; border-bottom: 2px solid var(--line2); font-size: 13px; color: var(--muted); font-weight: 600; white-space: nowrap; position: sticky; top: 0; background: var(--card)';
  var finTable = function (file, cols, rows, minw) {
    return {
      minw: 'min-width: ' + (minw || 600) + 'px',
      cols: cols.map(function (c, i) { return { h: c.h, st: FIN_TH + '; text-align: ' + (c.r ? 'right' : 'left') + (i === 0 ? '; left: 0; z-index: 2' : '') + (c.w ? '; width: ' + c.w : '') }; }),
      rows: rows.map(function (r) {
        var base = 'padding: 8px 10px; border-bottom: 1px solid var(--line); white-space: nowrap' + (r.kind === 'sum' ? '; font-weight: 600; background: var(--tint)' : r.kind === 'sub' ? '; color: var(--muted); font-size: 13px' : r.kind === 'pct' ? '; color: var(--muted); font-size: 13px; font-style: italic' : '');
        return { cells: r.cells.map(function (v, i) { var c = cols[i] || {}; return { v: v, st: base + (c.r ? "; text-align: right; font-family: 'Outfit', 'IBM Plex Sans Thai', sans-serif" : '') + (i === 0 ? '; position: sticky; left: 0; background: ' + (r.kind === 'sum' ? 'var(--tint)' : 'var(--card)') + (r.kind === 'sub' ? '; padding-left: 26px' : '') : '') + ((r.cst || [])[i] ? '; ' + r.cst[i] : '') }; }) };
      }),
      n: rows.length,
      csv: function () { S.csv(file + '.csv', cols.map(function (c) { return c.h; }), rows.map(function (r) { return (r.raw || r.cells).map(function (v) { return v == null ? '' : typeof v === 'number' ? v.toFixed(2) : v; }); })); }
    };
  };
  /* กราฟแท่งแนวตั้ง รองรับค่าติดลบ (เส้นศูนย์) · series [{name, color, vals}] */
  var finBars = function (labels, series, fmtLab, tipf) {
    var all = []; series.forEach(function (s) { s.vals.forEach(function (v) { if (v != null && isFinite(v)) all.push(v); }); });
    var hi = Math.max.apply(null, [0].concat(all)), lo = Math.min.apply(null, [0].concat(all));
    var span = (hi - lo) || 1, pad = span * 0.12; hi = hi > 0 ? hi + pad : 0; lo = lo < 0 ? lo - pad : 0; span = hi - lo;
    var z = (0 - lo) / span * 100;
    var nice = function (v) { var p = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1))); return Math.round(v / p) * p; };
    var yt = [lo, lo + span / 2, hi].map(function (v) { return v; }).concat([0]).filter(function (v, i, a) { return a.indexOf(v) === i; })
      .map(function (v) { var y = (v - lo) / span * 100; return { v: v === 0 ? '0' : fmtLab(nice(v)), st: 'bottom: ' + y.toFixed(2) + '%' + (v === 0 ? '; border-top: 1px solid var(--line2)' : '') }; });
    var bw = series.length > 1 ? 'width: 34%; max-width: 30px' : 'width: 56%; max-width: 46px';
    return {
      leg: series.map(function (s) { return { v: s.name, st: 'background: ' + s.color }; }),
      yt: yt,
      cats: labels.map(function (lb, i) {
        return { label: lb, bars: series.map(function (s, si) {
          var v = s.vals[i];
          if (v == null || !isFinite(v)) return { st: bw + '; height: 0', bst: 'display: none', lab: 'N/A', labSt: 'bottom: ' + z.toFixed(2) + '%; color: var(--muted)', tip: s.name + ' · ' + lb + ' · ไม่มีข้อมูล' };
          var h = Math.abs(v) / span * 100, b = v >= 0 ? z : z - h;
          return { st: bw, bst: 'bottom: ' + b.toFixed(2) + '%; height: ' + Math.max(h, 0.6).toFixed(2) + '%; background: ' + (v < 0 && s.neg ? s.neg : s.color),
            lab: fmtLab(v), labSt: (v >= 0 ? 'bottom: calc(' + (b + h).toFixed(2) + '% + 2px)' : 'top: calc(' + (100 - b + 0).toFixed(2) + '% + 2px)') + '; color: ' + (v < 0 ? 'var(--down)' : 'var(--ink)'),
            tip: tipf ? tipf(s, i, v) : s.name + ' · ' + lb + ' · ' + fmtLab(v) };
        }) };
      })
    };
  };

  var Fin = function (Base) {
    return class extends Base {
      __filters() {
        var SS = S.S, D = finD();
        var months = D.months.slice().reverse();
        var lab = function (m) { return finYmF(m) + (D.flags[m] ? ' · เบื้องต้น' : ''); };
        return { rows: [[
          { type: 'chips', label: 'บริษัท', options: function () { return FIN_CO.map(function (c) { return [c, c, S.CO_COLOR[c]]; }); }, isOn: function (c) { return finCos().indexOf(c) >= 0; },
            toggle: function (c) { var l = finCos().slice(), i = l.indexOf(c); if (i >= 0) { if (l.length > 1) l.splice(i, 1); } else l.push(c); SS.finCos = FIN_CO.filter(function (x) { return l.indexOf(x) >= 0; }); } },
          { label: 'เดือนรายงาน (งวดบัญชี)', flex: '1 1 220px', options: function () { return months.map(function (m) { return [m, lab(m)]; }); },
            get: function () { return D.months.indexOf(SS.finM) >= 0 ? SS.finM : finDefMonth(D); }, set: function (v) { SS.finM = v; if (SS.finA && SS.finA > v) SS.finA = v; } },
          { label: 'ตั้งแต่เดือน (Management P&L)', flex: '1 1 220px', options: function () { var to = D.months.indexOf(SS.finM) >= 0 ? SS.finM : finDefMonth(D); return D.months.filter(function (m) { return m <= to; }).map(function (m) { return [m, finYmF(m)]; }); },
            get: function () { var to = D.months.indexOf(SS.finM) >= 0 ? SS.finM : finDefMonth(D); return SS.finA && SS.finA <= to && D.months.indexOf(SS.finA) >= 0 ? SS.finA : to; }, set: function (v) { SS.finA = v; } }
        ], [
          { type: 'text', label: 'ค้นหาบัญชี (ตารางรายบัญชี)', placeholder: 'รหัสหรือชื่อบัญชี', get: function () { return SS.finQ || ''; }, set: function (v) { SS.finQ = v; } },
          { label: 'บรรทัด P&L (ตารางรายบัญชี)', flex: '1 1 240px', options: function () { return [['', 'ทุกบรรทัด']].concat(D.lines.filter(function (l) { return l[2] !== 'sum'; }).map(function (l) { return [l[0], l[1]]; })); },
            get: function () { return SS.finLine || ''; }, set: function (v) { SS.finLine = v; } }
        ]],
          reset: function () { SS.finCos = FIN_CO.slice(); SS.finM = ''; SS.finA = ''; SS.finQ = ''; SS.finLine = ''; },
          note: function () { return 'ตัวเลขหลักจาก TRCloud (งบทดลองรายเดือน · อ่านอย่างเดียว) · ไฟล์บัญชีใช้เทียบ YoY ปี ' + (+D.year + 542) + ' (โปรแกรม Express) และกระทบยอดเท่านั้น'; } };
      }
      renderVals() {
        var th = this.__theme(), self = this, SS = S.S, D = finD(), cos = finCos(), st = this.state || {};
        var tab = st.tab || SS.finTab || 'sum';
        var Y = D.year, PY = String(+Y - 1), all = cos.length === FIN_CO.length;
        var coLbl = all ? 'กลุ่ม STAR (STG + STP + TWP)' : cos.join(' + ');
        var m = D.months.indexOf(SS.finM) >= 0 ? SS.finM : finDefMonth(D);
        if (!m) return Object.assign(th, { pt: { stamp: 'ยังไม่มีข้อมูล' }, fn: { empty: true, emptyMsg: 'ยังไม่มี data/fin.json — รัน python3 scripts/build_fin.py ก่อน', tabs: [], isSum: false, isPnl: false, isYtd: false, isRec: false } });
        var a = SS.finA && SS.finA <= m && D.months.indexOf(SS.finA) >= 0 ? SS.finA : m;
        var V = function (k, ym) { return finV(D, cos, k, ym); };
        var pm = finPrevYm(m), py = PY + m.slice(4);
        var ytdL = D.months.filter(function (x) { return x <= m; }), ytdP = ytdL.map(function (x) { return PY + x.slice(4); });
        var hasPY = finHas(D, cos, py), hasPYtd = ytdP.every(function (x) { return finHas(D, cos, x); });
        var noPrior = FIN_CO.filter(function (c) { return cos.indexOf(c) >= 0 && !D.prior[c]; });
        var priorNote = noPrior.length ? 'ยังไม่มีตัวเลขปี ' + (+PY + 543) + ' ของ ' + noPrior.join(', ') + ' (ไฟล์บัญชีจากโปรแกรม Express) จึงเทียบ YoY ไม่ได้' : '';
        var tabs = [['sum', 'Financial Summary'], ['pnl', 'Management P&L'], ['ytd', 'YTD งวดบัญชี'], ['rec', 'กระทบยอดกับไฟล์บัญชี']].map(function (t) {
          var on = t[0] === tab;
          return { label: t[1], pressed: String(on), pick: function () { SS.finTab = t[0]; self.setState({ tab: t[0] }); },
            st: 'min-height: 40px; padding: 0 16px; border-radius: 9px; font: inherit; font-size: 15px; cursor: pointer; white-space: nowrap; border: 0; ' + (on ? 'font-weight: 600; color: var(--brand); background: var(--card); box-shadow: 0 0 0 1px var(--line2), 0 1px 3px rgba(0,0,0,0.12)' : 'color: var(--muted); background: transparent') };
        });
        var flagTxt = function (x) { return D.flags[x] ? finYm(x) + ': ' + D.flags[x].join(' · ') : ''; };
        var banners = [];
        if (D.flags[m]) banners.push({ t: 'เดือนรายงาน ' + finYmF(m) + ' เป็นผลเบื้องต้น — ' + D.flags[m].join(' · ') + ' · ตัวเลขจะเปลี่ยนเมื่อบัญชีปิดงวด', c: '#B54708' });
        var mtdC = Object.keys(D.mtd || {}); if (mtdC.length) banners.push({ t: 'เดือน ' + finYm(D.mtd[mtdC[0]].ym) + ' ยังไม่จบเดือน (ข้อมูลถึง ' + S.fmt(+D.mtd[mtdC[0]].to.slice(8), 0) + ' ' + finYm(D.mtd[mtdC[0]].ym) + ') จึงไม่นำมาแสดงใน P&L', c: 'var(--muted)' });
        var out = { empty: false, tabs: tabs, isSum: tab === 'sum', isPnl: tab === 'pnl', isYtd: tab === 'ytd', isRec: tab === 'rec', banners: banners, hasBanner: banners.length > 0, coLbl: coLbl };
        var lineLbl = {}; D.lines.forEach(function (l) { lineLbl[l[0]] = l[1]; });
        var updn = function (d, cost) { return d == null ? 'color: var(--muted)' : 'color: ' + (cost ? (d > 0 ? '#B54708' : 'var(--up)') : (d >= 0 ? 'var(--up)' : 'var(--down)')); };
        var chgTxt = function (d, pp) { return d == null ? 'N/A' : (d >= 0 ? '▲ +' : '▼ −') + S.fmt(Math.abs(d), 1) + (pp ? ' จุด' : '%'); };

        /* ---------------- Financial Summary ---------------- */
        if (tab === 'sum') {
          var kp = [['income', 'รายได้รวม (Income)'], ['gm', 'กำไรขั้นต้น'], ['ebitda', 'EBITDA'], ['np', null], ['sga', 'ค่าใช้จ่ายขายและบริหาร']].map(function (k) {
            var v = V(k[0], m), mo = finChg(v, V(k[0], pm)), yo = hasPY ? finChg(v, V(k[0], py)) : null, cost = !!FIN_COST[k[0]];
            var l = k[1] || (v < 0 ? 'ขาดทุนสุทธิ (Net Loss)' : 'กำไรสุทธิ (Net Income)');
            return { label: l + ' · ' + finYm(m), value: finM(v), unit: 'ล้านบาท', color: k[0] === 'np' || k[0] === 'ebitda' ? (v < 0 ? 'var(--down)' : 'var(--up)') : cost ? '#C49A76' : 'var(--brand)',
              vst: v < 0 ? 'color: var(--down)' : 'color: var(--num)',
              mom: 'MoM ' + chgTxt(mo), momSt: updn(mo, cost), yoy: 'YoY ' + (hasPY ? chgTxt(yo) : 'N/A'), yoySt: updn(yo, cost),
              sub: k[0] === 'gm' ? 'อัตรากำไรขั้นต้น ' + S.fmt(V('gmp', m), 2) + '%' : k[0] === 'income' ? 'ยอดขาย ' + finM(V('sales', m)) + ' ล้าน · รายได้อื่น ' + finM(V('income', m) - V('sales', m)) + ' ล้าน' : k[0] === 'np' ? 'หลังดอกเบี้ย' + (V('tax', m) ? 'และภาษี' : ' · ยังไม่มีภาษีเงินได้ใน TRCloud') : '' };
          });
          var ROWS = [['income', 'Income'], ['cogs', 'COGS'], ['gm', 'Gross Margin'], ['gmp', '% GM'], ['sga', 'SG&A'], ['ebitda', 'EBITDA'], ['ebit', 'EBIT'], ['ebt', 'EBT'], ['np', 'Net Income']];
          var cmp = function (title, la, lb, A, B, tag, okB, why) {
            var cols = [{ h: 'ล้านบาท' }, { h: la, r: 1 }, { h: lb, r: 1 }, { h: 'ผลต่าง', r: 1 }, { h: tag, r: 1 }];
            var rows = ROWS.map(function (r) {
              var x = A(r[0]), y = okB ? B(r[0]) : null, pp = r[0] === 'gmp', cost = !!FIN_COST[r[0]];
              var d = pp ? (x == null || y == null ? null : x - y) : finChg(x, y);
              return { kind: ['gm', 'ebitda', 'np'].indexOf(r[0]) >= 0 ? 'sum' : pp ? 'pct' : '',
                cells: [r[1], pp ? S.fmt(x, 2) + '%' : finM(x), y == null ? 'N/A' : pp ? S.fmt(y, 2) + '%' : finM(y), x == null || y == null ? '–' : pp ? (x - y >= 0 ? '+' : '−') + S.fmt(Math.abs(x - y), 2) : finM(x - y), chgTxt(d, pp)],
                raw: [r[1], x, y, x == null || y == null ? null : x - y, d], cst: [0, 0, 0, 0, updn(d, cost)] };
            });
            var t = finTable('STAR_FS_' + tag.replace(/[^A-Za-z]/g, '') + '_' + m, cols, rows, 340);
            t.title = title; t.why = okB ? '' : why; t.hasWhy = !okB;
            return t;
          };
          var cmpT = [
            cmp('① ' + finYm(m) + ' เทียบ ' + finYm(pm) + ' (MoM)', finYm(m), finYm(pm), function (k) { return V(k, m); }, function (k) { return V(k, pm); }, '% MoM', finHas(D, cos, pm), 'ไม่มีข้อมูล ' + finYm(pm)),
            cmp('② ' + finYm(m) + ' เทียบ ' + finYm(py) + ' (YoY)', finYm(m), finYm(py) + '*', function (k) { return V(k, m); }, function (k) { return V(k, py); }, '% YoY', hasPY, priorNote || 'ไม่มีข้อมูล ' + finYm(py)),
            cmp('③ YTD ' + (+Y + 543) + ' เทียบ YTD ' + (+PY + 543), 'YTD ' + String(+Y + 543).slice(2), 'YTD ' + String(+PY + 543).slice(2) + '*', function (k) { return finSum(D, cos, k, ytdL); }, function (k) { return finSum(D, cos, k, ytdP); }, '% YoY', hasPYtd, priorNote || 'ไม่มีข้อมูลปีก่อนครบช่วงเดียวกัน')
          ];
          var CH = [['income', 'Income'], ['gm', 'Gross Margin'], ['ebitda', 'EBITDA'], ['ebit', 'EBIT'], ['ebt', 'EBT'], ['np', 'Net Income']];
          var ser = [{ name: 'YTD ' + (+Y + 543), color: 'var(--brand)', vals: CH.map(function (c) { return finSum(D, cos, c[0], ytdL); }) }];
          if (hasPYtd) ser.push({ name: 'YTD ' + (+PY + 543) + '*', color: '#C49A76', vals: CH.map(function (c) { return finSum(D, cos, c[0], ytdP); }) });
          var ytdChart = finBars(CH.map(function (c) { return c[1]; }), ser, function (v) { return finM(v); });
          var trendL = D.months.filter(function (x) { return x <= m; });
          var trend = finBars(trendL.map(finYm), [{ name: 'EBITDA', color: '#8DBF3F', neg: '#E3A6A6', vals: trendL.map(function (x) { return V('ebitda', x); }) }, { name: 'กำไร(ขาดทุน)สุทธิ', color: 'var(--brand)', neg: 'var(--down)', vals: trendL.map(function (x) { return V('np', x); }) }],
            function (v) { return finM(v); }, function (s, i, v) { return s.name + ' · ' + finYm(trendL[i]) + ' · ' + finM(v) + ' ล้านบาท' + (D.flags[trendL[i]] ? ' (เบื้องต้น)' : ''); });
          /* ประเด็นสำคัญ — คำนวณจากตัวเลข TRCloud เท่านั้น */
          var ex = [];
          var yI = finSum(D, cos, 'income', ytdL), yN = finSum(D, cos, 'np', ytdL), yE = finSum(D, cos, 'ebitda', ytdL);
          ex.push({ h: 'ผลรวมตั้งแต่ต้นปี (ม.ค.–' + finYm(m) + ')', t: 'รายได้ ' + finM(yI) + ' ล้าน · EBITDA ' + finM(yE) + ' ล้าน · ' + (yN < 0 ? 'ขาดทุนสุทธิ ' + finM(-yN) : 'กำไรสุทธิ ' + finM(yN)) + ' ล้านบาท' + (hasPYtd ? ' · ปีก่อน ' + finM(finSum(D, cos, 'np', ytdP)) + ' ล้าน' : ''), c: yN < 0 ? 'var(--down)' : 'var(--up)' });
          var nM = V('np', m), nP = V('np', pm);
          if (nP != null) ex.push({ h: 'เดือน ' + finYm(m) + ' เทียบเดือนก่อน', t: (nM < 0 ? 'ขาดทุน ' + finM(-nM) : 'กำไร ' + finM(nM)) + ' ล้าน · ' + (nM - nP >= 0 ? 'ดีขึ้น ' : 'แย่ลง ') + finM(Math.abs(nM - nP)) + ' ล้านจาก ' + finYm(pm), c: nM - nP >= 0 ? 'var(--up)' : 'var(--down)' });
          var mv = D.lines.filter(function (l) { return l[2] === 'ex'; }).map(function (l) { var x = V(l[0], m), y = V(l[0], pm); return { k: l[0], l: l[1], d: x == null || y == null ? 0 : x - y, x: x }; })
            .filter(function (r) { return Math.abs(r.d) >= 50000; }).sort(function (p, q) { return Math.abs(q.d) - Math.abs(p.d); }).slice(0, 3);
          if (mv.length) ex.push({ h: 'ค่าใช้จ่ายที่เปลี่ยนมากสุดเทียบ ' + finYm(pm), t: mv.map(function (r) { return r.l + ' ' + (r.d > 0 ? '+' : '−') + S.mb(Math.abs(r.d)); }).join(' · '), c: '#B54708' });
          var big = [];
          cos.forEach(function (c) { (D.accounts[c] || []).forEach(function (x) { if (x.line === 'other') ytdL.forEach(function (ym) { var v = x.m[ym] || 0; if (Math.abs(v) >= 1e6) big.push(c + ' ' + x.name + ' ' + S.mb(v) + ' (' + finYm(ym) + ')'); }); }); });
          if (big.length) ex.push({ h: 'รายได้อื่นก้อนใหญ่ (ไม่ใช่รายได้จากการดำเนินงานปกติ)', t: big.join(' · ') + ' — รวมอยู่ใน Income/EBITDA ตามรูปแบบรายงานบัญชี ควรพิจารณาแยกเมื่อดูผลการดำเนินงาน', c: '#B54708' });
          var recN = D.rec_acc.filter(function (r) { return cos.indexOf(r[0]) >= 0; }).length;
          if (recN) ex.push({ h: 'ตัวเลข TRCloud ต่างจากไฟล์บัญชี', t: recN + ' รายการบัญชี-เดือน (ม.ค.–' + finYm(D.acct_months[D.acct_months.length - 1]) + ') — ดูแท็บ "กระทบยอดกับไฟล์บัญชี"', c: 'var(--sandtx)' });
          Object.keys(D.flags).forEach(function (x) { if (x <= m) ex.push({ h: 'ผลเบื้องต้น', t: flagTxt(x), c: '#B54708' }); });
          out.sum = { kpis: kp, cmp: cmpT, ytdChart: ytdChart, ytdTitle: 'YTD Financial Performance (ม.ค.–' + finYm(m) + ' · ล้านบาท)', trend: trend, trendTitle: 'EBITDA และกำไร(ขาดทุน)สุทธิรายเดือน (ล้านบาท)', ex: ex,
            hasNotes: (D.notes || []).length > 0, notes: (D.notes || []).map(function (n) { return { l: lineLbl[n.line] || n.label, t: n.text }; }),
            head: 'Financial Summary — ' + finYmF(m), sub: coLbl + ' · จาก TRCloud (งบทดลองรายเดือน) โดยตรง · หน่วยล้านบาท · ตัวเลขติดลบในวงเล็บ',
            foot: '* ปี ' + (+PY + 543) + ' มาจากไฟล์บัญชี (โปรแกรมบัญชีเก่า Express) ใช้เทียบเท่านั้น' + (priorNote ? ' · ' + priorNote : '') + ' · จัดกลุ่มบรรทัดตามรูปแบบรายงานฝ่ายบัญชี (config/fin_mapping.json) · Income = ยอดขาย + บริการ + ค่าเช่า + รายได้อื่น · ค่าซ่อมแซมอยู่ใน SG&A · EBIT = EBITDA − ประมาณการ − ค่าเสื่อม − ค่าตัดจำหน่าย · กลุ่มรวม = ผลรวม 3 บริษัท (ยังไม่ตัดรายการระหว่างกัน)' };
        }

        /* ---------------- Management P&L (ช่วงเดือน) ---------------- */
        if (tab === 'pnl') {
          var span = D.months.filter(function (x) { return x >= a && x <= m; }), n = span.length;
          var prevSpan = span.map(function (x) { return finPrevYm(x, n); }), pySpan = span.map(function (x) { return PY + x.slice(4); });
          var okPrev = prevSpan.every(function (x) { return finHas(D, cos, x); }), okPY = pySpan.every(function (x) { return finHas(D, cos, x); });
          var spanLbl = n === 1 ? finYmF(m) : finYm(a) + ' – ' + finYm(m) + ' (' + n + ' เดือน)';
          var inc = finSum(D, cos, 'income', span);
          var cols = [{ h: 'บาท' }].concat(cos.length > 1 ? cos.map(function (c) { return { h: c, r: 1 }; }) : [], [{ h: cos.length > 1 ? 'รวม' : cos[0], r: 1 }, { h: '% ของรายได้', r: 1 }, { h: okPrev ? 'ช่วงก่อนหน้า' : 'ช่วงก่อนหน้า (N/A)', r: 1 }, { h: 'ผลต่าง', r: 1 }, { h: '% เปลี่ยน', r: 1 }],
            okPY ? [{ h: 'ปีก่อน*', r: 1 }, { h: '% YoY', r: 1 }] : []);
          var rows = [];
          D.lines.forEach(function (l) {
            var k = l[0], t = l[2], cost = !!FIN_COST[k];
            var per = cos.map(function (c) { return finSum(D, [c], k, span); });
            var tot = finSum(D, cos, k, span), pv = okPrev ? finSum(D, cos, k, prevSpan) : null, yv = okPY ? finSum(D, cos, k, pySpan) : null;
            var d = finChg(tot, pv), dy = finChg(tot, yv);
            var cells = [l[1]].concat(cos.length > 1 ? per.map(finB) : [], [finB(tot), inc ? S.fmt(tot / inc * 100, 1) + '%' : '–', finB(pv), pv == null ? '–' : finB(tot - pv), chgTxt(d)], okPY ? [finB(yv), chgTxt(dy)] : []);
            var raw = [l[1]].concat(cos.length > 1 ? per : [], [tot, inc ? tot / inc * 100 : null, pv, pv == null ? null : tot - pv, d], okPY ? [yv, dy] : []);
            var nv = cos.length > 1 ? cos.length + 1 : 1, iD = nv + 4, iY = nv + 6;
            var cst = cells.map(function (_, i) { return i >= 1 && i <= nv && t === 'sum' && raw[i] < 0 ? 'color: var(--down)' : i === iD ? updn(d, cost) : okPY && i === iY ? updn(dy, cost) : ''; });
            rows.push({ kind: t === 'sum' ? 'sum' : FIN_SGA[k] ? 'sub' : '', cells: cells, raw: raw, cst: cst });
            if (k === 'gm') {
              var g = function (cs, sp) { return finSum(D, cs, 'gmp', sp); };
              rows.push({ kind: 'pct', cells: ['% Gross Margin'].concat(cos.length > 1 ? cos.map(function (c) { return S.fmt(g([c], span), 1) + '%'; }) : [], [S.fmt(g(cos, span), 1) + '%', '', okPrev ? S.fmt(g(cos, prevSpan), 1) + '%' : '–', '', ''], okPY ? [S.fmt(g(cos, pySpan), 1) + '%', ''] : []) });
            }
          });
          var pnlT = finTable('STAR_ManagementPL_' + a + '_' + m, cols, rows, 760 + cos.length * 110);
          var q = (SS.finQ || '').trim().toLowerCase(), fl = SS.finLine || '';
          var acc = [];
          cos.forEach(function (c) { (D.accounts[c] || []).forEach(function (x) {
            if (fl && x.line !== fl) return; if (q && (x.acc + ' ' + x.name).toLowerCase().indexOf(q) < 0) return;
            var v = span.reduce(function (t, ym) { return t + (x.m[ym] || 0); }, 0), p = prevSpan.reduce(function (t, ym) { return t + (x.m[ym] || 0); }, 0);
            if (Math.abs(v) < 0.005 && Math.abs(p) < 0.005) return;
            acc.push({ c: c, x: x, v: v, p: p });
          }); });
          var ord = {}; D.lines.forEach(function (l, i) { ord[l[0]] = i; });
          acc.sort(function (p, q2) { return (ord[p.x.line] - ord[q2.x.line]) || (p.x.acc < q2.x.acc ? -1 : 1) || (p.c < q2.c ? -1 : 1); });
          var accT = finTable('STAR_ยอดตามบัญชี_' + a + '_' + m, [{ h: 'บัญชี' }, { h: 'ชื่อบัญชี' }, { h: 'บริษัท' }, { h: 'บรรทัด P&L' }, { h: spanLbl, r: 1 }, { h: okPrev ? 'ช่วงก่อนหน้า' : 'ช่วงก่อนหน้า (บางส่วน)', r: 1 }, { h: 'ผลต่าง', r: 1 }],
            acc.map(function (r) { return { cells: [r.x.acc, r.x.name, r.c, lineLbl[r.x.line] || r.x.line, finB(r.v), finB(r.p), finB(r.v - r.p)], raw: [r.x.acc, r.x.name, r.c, lineLbl[r.x.line] || r.x.line, r.v, r.p, r.v - r.p], cst: [0, 0, 0, 0, 0, 0, updn(r.v - r.p, !FIN_INC[r.x.line])] }; }), 900);
          var K = function (k) { return finSum(D, cos, k, span); };
          out.pnl = { head: 'Management P&L — ' + spanLbl, sub: coLbl + ' · จาก TRCloud งบทดลองตามงวดบัญชี · หน่วยบาท · ช่วงก่อนหน้า = ' + n + ' เดือนติดกันก่อนหน้า' + (okPY ? ' · ปีก่อน* = ไฟล์ Express' : ''),
            kpis: [['income', 'รายได้รวม'], ['gm', 'กำไรขั้นต้น'], ['ebitda', 'EBITDA'], ['np', 'กำไร(ขาดทุน)สุทธิ']].map(function (k) { var v = K(k[0]); return { label: k[1], value: finM(v), unit: 'ล้านบาท', vst: v < 0 ? 'color: var(--down)' : 'color: var(--num)', sub: k[0] === 'gm' ? 'อัตรากำไรขั้นต้น ' + S.fmt(K('gmp'), 2) + '%' : okPrev ? 'ช่วงก่อนหน้า ' + finM(finSum(D, cos, k[0], prevSpan)) + ' ล้าน' : '' }; }),
            t: pnlT, acc: accT, accHead: 'ยอดตามบัญชี — ' + spanLbl + ' (' + acc.length + ' รายการ)', accSub: 'ยอดสุทธิตามธรรมชาติบัญชี (รายได้เป็นบวก ค่าใช้จ่ายเป็นบวก) · กรองด้วยช่องค้นหาและบรรทัด P&L ด้านบน · ' + (flagTxt(m) || 'เลือกช่วงเดือนที่ "ตั้งแต่เดือน" และ "เดือนรายงาน"') };
        }

        /* ---------------- YTD งวดบัญชี (คอลัมน์รายเดือน) ---------------- */
        if (tab === 'ytd') {
          var MS = D.months.filter(function (x) { return x <= m; });
          var cols2 = [{ h: 'บาท' }].concat(MS.map(function (x) { return { h: finYm(x) + (D.flags[x] ? '*' : ''), r: 1 }; }), [{ h: 'YTD', r: 1 }, { h: 'เฉลี่ย/เดือน', r: 1 }], hasPYtd ? [{ h: 'YTD ปีก่อน†', r: 1 }, { h: '% YoY', r: 1 }] : []);
          var rows2 = [];
          D.lines.forEach(function (l) {
            var k = l[0], vals = MS.map(function (x) { return V(k, x); }), tot = finSum(D, cos, k, MS), pyv = hasPYtd ? finSum(D, cos, k, ytdP) : null, d = finChg(tot, pyv);
            var cells = [l[1]].concat(vals.map(finB), [finB(tot), finB(tot / MS.length)], hasPYtd ? [finB(pyv), chgTxt(d)] : []);
            var cst = [0].concat(vals.map(function (v) { return l[2] === 'sum' && v < 0 ? 'color: var(--down)' : ''; }), [l[2] === 'sum' && tot < 0 ? 'color: var(--down)' : '', ''], hasPYtd ? ['', updn(d, !!FIN_COST[k])] : []);
            rows2.push({ kind: l[2] === 'sum' ? 'sum' : '', cells: cells, raw: [l[1]].concat(vals, [tot, tot / MS.length], hasPYtd ? [pyv, d] : []), cst: cst });
            if (k === 'gm') rows2.push({ kind: 'pct', cells: ['% Gross Margin'].concat(MS.map(function (x) { var p = V('gmp', x); return p == null ? '–' : S.fmt(p, 1) + '%'; }), [S.fmt(finSum(D, cos, 'gmp', MS), 1) + '%', ''], hasPYtd ? [S.fmt(finSum(D, cos, 'gmp', ytdP), 1) + '%', ''] : []) });
          });
          var ytdT = finTable('STAR_YTD_งวดบัญชี_' + m, cols2, rows2, 300 + MS.length * 105 + 260);
          var q2 = (SS.finQ || '').trim().toLowerCase(), fl2 = SS.finLine || '', accR = [];
          var ord2 = {}; D.lines.forEach(function (l, i) { ord2[l[0]] = i; });
          cos.forEach(function (c) { (D.accounts[c] || []).forEach(function (x) {
            if (fl2 && x.line !== fl2) return; if (q2 && (x.acc + ' ' + x.name).toLowerCase().indexOf(q2) < 0) return;
            var vals = MS.map(function (ym) { return x.m[ym] || 0; }); if (!vals.some(function (v) { return Math.abs(v) >= 0.005; })) return;
            accR.push({ c: c, x: x, vals: vals, tot: vals.reduce(function (t, v) { return t + v; }, 0) });
          }); });
          accR.sort(function (p, q3) { return (ord2[p.x.line] - ord2[q3.x.line]) || (p.x.acc < q3.x.acc ? -1 : 1) || (p.c < q3.c ? -1 : 1); });
          var accT2 = finTable('STAR_ยอดตามบัญชีรายเดือน_' + m, [{ h: 'บัญชี' }, { h: 'ชื่อบัญชี' }, { h: 'บริษัท' }].concat(MS.map(function (x) { return { h: finYm(x), r: 1 }; }), [{ h: 'YTD', r: 1 }, { h: 'บรรทัด P&L' }]),
            accR.map(function (r) { return { cells: [r.x.acc, r.x.name, r.c].concat(r.vals.map(finB), [finB(r.tot), lineLbl[r.x.line] || r.x.line]), raw: [r.x.acc, r.x.name, r.c].concat(r.vals, [r.tot, lineLbl[r.x.line] || r.x.line]) }; }), 560 + MS.length * 105 + 260);
          out.ytd = { head: 'YTD งวดบัญชี ' + finYm(MS[0]) + '–' + finYm(m) + ' (Management P&L รายเดือน)', sub: coLbl + ' · หน่วยบาท · จาก TRCloud ตามงวดบัญชี · จัดกลุ่มแบบเดียวกับ Financial Summary · ตัวเลขติดลบแสดงในวงเล็บ',
            note: [Object.keys(D.flags).filter(function (x) { return x <= m; }).map(function (x) { return '* ' + flagTxt(x); }).join(' · '), hasPYtd ? '† ปี ' + (+PY + 543) + ' จากไฟล์บัญชี (โปรแกรม Express)' : priorNote].filter(Boolean).join(' · '),
            t: ytdT, acc: accT2, accHead: 'ยอดตามบัญชีรายเดือน (' + finYm(MS[0]) + '–' + finYm(m) + ' · ' + accR.length + ' รายการ)', accSub: 'ทุกบัญชีหมวด 4–6 ที่มีรายการ × ทุกเดือน · ยอดสุทธิตามธรรมชาติบัญชี · กรองด้วยช่องค้นหาและบรรทัด P&L ด้านบน · ส่งออก CSV ได้' };
        }

        /* ---------------- กระทบยอด TRCloud กับไฟล์บัญชี ---------------- */
        if (tab === 'rec') {
          var cs2 = all ? FIN_CO.concat(['GRP']) : cos, KK = [['income', 'รายได้รวม'], ['ebitda', 'EBITDA'], ['np', 'กำไร(ขาดทุน)สุทธิ']];
          var idx = {}; D.rec.forEach(function (r) { idx[r[0] + '|' + r[1] + '|' + r[2]] = r; });
          var rrows = [];
          cs2.forEach(function (c) { D.acct_months.forEach(function (ym) {
            var cells = [c === 'GRP' ? 'รวม 3 บริษัท' : c, finYm(ym)], raw = cells.slice(), cst = [0, 0], any = false;
            KK.forEach(function (k) { var r = idx[c + '|' + ym + '|' + k[0]]; var t = r ? r[3] : null, f = r ? r[4] : null, d = t == null || f == null ? null : t - f;
              if (d != null && Math.abs(d) > 1) any = true;
              cells.push(finB(t), finB(f), d == null ? '–' : Math.abs(d) <= 1 ? 'ตรงกัน' : finB(d)); raw.push(t, f, d); cst.push('', '', d != null && Math.abs(d) > 1 ? 'color: #B54708; font-weight: 600' : 'color: var(--up)'); });
            rrows.push({ kind: c === 'GRP' ? 'sum' : '', cells: cells, raw: raw, cst: cst, any: any });
          }); });
          var recCols = [{ h: 'บริษัท' }, { h: 'เดือน' }];
          KK.forEach(function (k) { recCols.push({ h: k[1] + ' TRCloud', r: 1 }, { h: 'ไฟล์บัญชี', r: 1 }, { h: 'ต่าง', r: 1 }); });
          var recT = finTable('STAR_กระทบยอด_TRCloud_ไฟล์บัญชี', recCols, rrows, 1180);
          var ra = D.rec_acc.filter(function (r) { return cos.indexOf(r[0]) >= 0; });
          var why = function (r) { return r[5] && !r[6] ? 'มีใน TRCloud แต่ไฟล์บัญชีไม่นับ' : !r[5] && r[6] ? 'ไฟล์บัญชีมี แต่ TRCloud ไม่มี' : 'ยอดไม่เท่ากัน (ไฟล์บัญชีปรับ หรือมีการบันทึก/แก้ไขใน TRCloud หลังทำไฟล์)'; };
          var raT = finTable('STAR_กระทบยอด_รายบัญชี', [{ h: 'บริษัท' }, { h: 'เดือน' }, { h: 'บัญชี' }, { h: 'ชื่อบัญชี' }, { h: 'บรรทัด P&L' }, { h: 'TRCloud', r: 1 }, { h: 'ไฟล์บัญชี', r: 1 }, { h: 'ต่าง', r: 1 }, { h: 'ลักษณะ' }],
            ra.map(function (r) { return { cells: [r[0], finYm(r[1]), r[2], r[3], lineLbl[r[4]] || r[4], finB(r[5]), finB(r[6]), finB(r[5] - r[6]), why(r)], raw: [r[0], r[1], r[2], r[3], lineLbl[r[4]] || r[4], r[5], r[6], r[5] - r[6], why(r)], cst: [0, 0, 0, 0, 0, 0, 0, 'color: #B54708; font-weight: 600', 'color: var(--muted); white-space: normal; min-width: 220px'] }; }), 1100);
          var nDiff = rrows.filter(function (r) { return r.any; }).length;
          out.rec = { head: 'กระทบยอด TRCloud กับไฟล์บัญชี (ม.ค.–' + finYm(D.acct_months[D.acct_months.length - 1]) + ')',
            sub: 'หน้านี้ใช้ตัวเลข TRCloud เป็นหลัก · ตารางนี้แสดงว่าไฟล์รายงานของฝ่ายบัญชี (' + D.source.acct_file.file + ') ต่างจาก TRCloud ที่ไหน เพื่อให้ฝ่ายบัญชีชี้แจงได้ตรงจุด',
            kpis: [{ label: 'เดือน × บริษัทที่ตัวเลขไม่ตรง', value: S.fmt(nDiff, 0), unit: 'จาก ' + rrows.length }, { label: 'รายการบัญชี-เดือนที่ต่าง', value: S.fmt(ra.length, 0), unit: 'รายการ' },
              { label: 'ผลต่างกำไรสุทธิสะสม (TRCloud − ไฟล์)', value: finM(cos.reduce(function (t, c) { return t + D.rec.filter(function (r) { return r[0] === c && r[2] === 'np'; }).reduce(function (s, r) { return s + r[3] - r[4]; }, 0); }, 0)), unit: 'ล้านบาท' }],
            t: recT, ra: raT, hasRa: ra.length > 0,
            notes: ['ภาษีเงินได้: ไฟล์บัญชีคำนวณภาษีนอกระบบ (เช่น STP มี.ค.–พ.ค.) แต่ใน TRCloud ยังไม่มีรายการบัญชี 600x จึงทำให้กำไรสุทธิต่างกัน',
              'กลุ่มรวม: TRCloud ไม่มีงบรวม — หน้านี้ใช้ผลรวม 3 บริษัท (ยังไม่ตัดรายการระหว่างกัน)',
              'การจัดกลุ่มบัญชี → บรรทัด P&L ใช้ config/fin_mapping.json (สร้างจากโครงไฟล์บัญชี เวอร์ชัน ' + D.source.mapping_version + ')' + (D.unmapped.length ? ' · บัญชีที่ไม่มีในโครง จัดตามหัวบัญชี: ' + D.unmapped.map(function (u) { return u.co + ' ' + u.acc + ' ' + u.name; }).join(', ') + ' — ให้ฝ่ายบัญชียืนยัน' : ''),
              'ปีก่อน (' + (+PY + 543) + '): ' + (Object.keys(D.prior).length ? Object.keys(D.prior).map(function (c) { return c + ' จาก ' + D.prior[c].file + ' ชีท ' + D.prior[c].sheet; }).join(' · ') : 'ยังไม่มี') + (priorNote ? ' · ' + priorNote : '')].map(function (t) { return { t: t }; }) };
        }
        var built = (D.source && D.source.built_at || '').replace('T', ' ').slice(0, 16);
        return Object.assign(th, { pt: { stamp: 'ข้อมูลจาก TRCloud (งบทดลอง · อ่านอย่างเดียว) · ดึง ' + built + ' · เดือนล่าสุดที่ครบ ' + finYm(D.months[D.months.length - 1]) }, fn: out });
      }
    };
  };

  /* ================= การขาย · Café Amazon =================
     ที่มา: บรรทัดขาย IV3 ใน TRCloud ของหน่วย Café Amazon (บัญชีคีย์รายวัน) — เครื่องดื่มเป็นยอดรวมต่อช่องทาง ไม่มีเมนู/แก้ว/เวลา
     ส่วนเมนู แก้ว บิล และช่วงเวลา มาจากไฟล์ Export ของเครื่อง POS (OR) ผ่าน scripts/import_or_pos.py → data/orpos.json เฉพาะสาขาและเดือนที่มีไฟล์ · ยอดรวม VAT
     สินค้าอื่น (เบเกอรี่ ขวด แก้ว) แยกรายการพร้อมต้นทุน แต่เกือบทั้งหมดลงเป็นเงินสด จึงคิดช่องทางจากยอดเครื่องดื่มเท่านั้น */
  /* บัญชี Amazon-App ใน TRCloud = ลูกค้าสแกน QR และจ่ายด้วย blueplus+ wallet/credit ที่หน้าร้าน ไม่ใช่การสั่งผ่านแอป (ตรวจรายวันกับไฟล์ POS พ.ย. 2569 ทั้งสองสาขา) */
  var AZ_CH = [['QR และ e-Wallet', /-App$/i, '#2F9E62'], ['เงินสด', /เงินสด/, '#C49A76'], ['EDC', /EDC/i, '#8B6BC7'], ['คะแนนและส่วนลด', /Loyalty|บายซี่บี/, '#8E9399'], ['Grab', /Grab/i, '#F2A93B'], ['LINE MAN', /LINE ?MAN/i, '#3B8FD9'], ['Shopee', /SHOPEE/i, '#E4572E']];
  var AZ_GRP = [['หน้าร้าน', [0, 1, 2, 3]], ['เดลิเวอรี', [4, 5, 6]]], AZ_DEL = AZ_GRP[1][1], AZ_COL = ['var(--c-act)', '#35A69B', '#8B6BC7', '#E4572E'];
  var AZ_DOW = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  var azCat = function (p) { return p.id === 'FG-Beverage' ? 'เครื่องดื่ม' : /RTD/.test(p.cat) || (/Bakery/.test(p.cat) && /^น้ำ/.test(p.name)) ? 'เครื่องดื่มขวด/กล่อง' : /Bakery/.test(p.cat) ? 'เบเกอรี่และของว่าง' : /Premium/.test(p.cat) ? 'แก้ว แคปซูล ของพรีเมียม' : 'อื่น ๆ'; };
  var AZ_CATC = { 'เครื่องดื่ม': 'var(--c-act)', 'เบเกอรี่และของว่าง': '#E08E45', 'เครื่องดื่มขวด/กล่อง': '#35A69B', 'แก้ว แคปซูล ของพรีเมียม': '#8B6BC7', 'อื่น ๆ': '#8E9399' };
  var OR_MODE = [['shop', 'หน้าร้าน', '#C49A76'], ['grab', 'Grab', '#F2A93B'], ['lineman', 'LINE MAN', '#3B8FD9'], ['shopee', 'Shopee', '#E4572E']];
  var OR_TEMP = [['ร้อน', '#E4572E'], ['เย็น', '#3B8FD9'], ['ปั่น', '#8B6BC7'], ['เมนูใหม่', '#35A69B']];
  /* รวมไฟล์ POS หลายเดือนของสาขาเดียวกัน — ส่วนที่บางเดือนไม่มีข้อมูล (ต้นทุน/คอมมิชชัน) จะไม่แสดง แทนที่จะรวมไม่ครบ */
  var orMerge = function (l) {
    var H = [], add = function (o, k, v) { o[k] = (o[k] || 0) + v; }, all = function (k) { return l.every(function (r) { return r[k]; }); }, sm = function (k) { return l.reduce(function (z, r) { return z + (r[k] || 0); }, 0); };
    l.forEach(function (r) { r.hours.forEach(function (x) { if (H.indexOf(x) < 0) H.push(x); }); }); H.sort(function (x, y) { return x - y; });
    var arr = function (k) { var o = H.map(function () { return 0; }); l.forEach(function (r) { r.hours.forEach(function (x, j) { o[H.indexOf(x)] += r[k][j]; }); }); return o; }, it = {}, mix = {}, mc = {}, ch = {};
    l.forEach(function (r) {
      r.items.forEach(function (x) { var o = it[x.g + '|' + x.c + '|' + x.n] = it[x.g + '|' + x.c + '|' + x.n] || { n: x.n, g: x.g, c: x.c, k: x.k, q: 0, v: 0, qh: H.map(function () { return 0; }) }; o.q += x.q; o.v += x.v; r.hours.forEach(function (h, j) { o.qh[H.indexOf(h)] += x.qh[j]; }); });
      Object.keys(r.mix).forEach(function (m) { var o = mix[m] = mix[m] || {}; Object.keys(r.mix[m]).forEach(function (k) { o[k] = o[k] || [0, 0]; o[k][0] += r.mix[m][k][0]; o[k][1] += r.mix[m][k][1]; }); });
      (r.menu_cost || []).forEach(function (x) { var o = mc[x.n] = mc[x.n] || { n: x.n, g: x.g, q: 0, x: 0, cost: 0 }; o.q += x.q; o.x += x.x; o.cost += x.cost; });
      Object.keys(r.chan || {}).forEach(function (m) { var o = ch[m] = ch[m] || { x: 0, cost: 0, fee: 0 }; ['x', 'cost', 'fee'].forEach(function (k) { add(o, k, r.chan[m][k]); }); }); });
    var vals = function (o) { return Object.keys(o).map(function (k) { return o[k]; }); }, o = { co: l[0].co, dept: l[0].dept, ym: l[l.length - 1].ym, hours: H, hv: arr('hv'), hb: arr('hb'), own: sm('own'), items: vals(it), mix: mix, net: sm('net'), tr: sm('tr'), days: sm('days') };
    if (all('daily')) { o.daily = l.reduce(function (z, r) { return z.concat(r.daily); }, []); o.recon = { days: l.reduce(function (z, r) { return z + r.recon.days; }, 0), diff: l.reduce(function (z, r) { return z.concat(r.recon.diff); }, []) }; }
    if (all('menu_cost')) o.menu_cost = vals(mc); if (all('chan')) o.chan = ch; return o;
  };
  var Amazon = function (Base) {
    return class extends Base {
      /* ข้อมูลจากเครื่อง POS: เลือกเดือนล่าสุดที่มีไฟล์ภายในช่วงที่เลือก ถ้าไม่มีใช้เดือนล่าสุดที่มีไฟล์ แล้วรวมเฉพาะสาขาที่มีไฟล์ */
      __pos(us, a, b, mk, mbtn, colOf) {
        var self = this, st = this.state || {}, all = (S.data.orpos || { rows: [] }).rows, ofU = function (u) { return all.filter(function (r) { return r.co === S.U[u].company && r.dept === S.U[u].dept_code && r.items && r.mix; }); };
        var have = us.reduce(function (z, u) { return z.concat(ofU(u).map(function (r) { return { u: u, r: r }; })); }, []), nm = function (u) { return S.U[u].station_name; };
        if (!have.length) return { on: false, off: true, any: all.length > 0, miss: us, msg: 'ยังไม่มีไฟล์ Export จากเครื่อง POS ของสาขา ' + us.map(nm).join(' และ ') + ' จึงยังแสดงเมนู จำนวนแก้ว จำนวนบิล และช่วงเวลาขายไม่ได้' };
        /* เดือนที่ใช้: ทุกเดือนในช่วงที่เลือกที่สาขาทั้งหมด (ที่มีไฟล์) มีครบ ไม่เช่นนั้นใช้เดือนล่าสุดที่มีไฟล์ · หลายเดือนรวมเป็นชุดเดียวต่อสาขา */
        var iso = function (d) { return S.dayDate(d).toISOString().slice(0, 7); }, ms = have.map(function (h) { return h.r.ym; }).sort(), hu = us.filter(function (u) { return have.some(function (h) { return h.u === u; }); }), uq = ms.filter(function (m, j) { return ms.indexOf(m) === j; });
        var inR = uq.filter(function (m) { return m >= iso(a) && m <= iso(b); }), full = inR.filter(function (m) { return hu.every(function (u) { return have.some(function (h) { return h.u === u && h.r.ym === m; }); }); });
        var use = full.length ? full : inR.length ? [inR[inR.length - 1]] : [uq[uq.length - 1]], mL = function (ym, y) { return S.TH_M[+ym.slice(5) - 1] + (y === false ? '' : ' ' + String(+ym.slice(0, 4) + 543).slice(2)); };
        var hs = hu.map(function (u) { var l = have.filter(function (h) { return h.u === u && use.indexOf(h.r.ym) >= 0; }).map(function (h) { return h.r; }); return l.length ? { u: u, r: l.length > 1 ? orMerge(l) : l[0] } : null; }).filter(Boolean), lab = use.length > 1 ? mL(use[0], false) + '–' + mL(use[use.length - 1]) : mL(use[0]), who = hs.map(function (h) { return nm(h.u); }).join(' + '), per = use.length > 1 ? 'ทั้งช่วง' : 'ทั้งเดือน', miss = us.filter(function (u) { return !hs.some(function (h) { return h.u === u; }); });
        var sum = function (l, f) { return l.reduce(function (z, x) { return z + f(x); }, 0); }, p1 = function (v) { return S.fmt(v, 1) + '%'; }, hh = function (h) { return (h < 10 ? '0' : '') + h + ':00'; };
        /* รวมสาขา */
        /* บิลมีเฉพาะสาขาที่มีรายงานแบบ "แสดงรายบิล" — ตารางช่องทางและยอดต่อบิลจึงคิดเฉพาะสาขากลุ่มนี้ ไม่เอายอดของสาขาที่ไม่มีจำนวนบิลมาหาร */
        var bs = hs.filter(function (h) { return h.r.daily; }), nb = hs.filter(function (h) { return !h.r.daily; }), multi = hs.length > 1, bWho = bs.length && nb.length ? 'เฉพาะ' + bs.map(function (h) { return nm(h.u); }).join(', ') + ' · ' : '';
        var qOf = function (h, m, k, j) { var x = (h.r.mix[m] || {})[k]; return x ? x[j] : 0; }, vOf = function (h, m) { var x = h.r.mix[m] || {}; return Object.keys(x).reduce(function (z, k) { return z + x[k][1]; }, 0); };
        var H = [], menu = {}, own = 0, shopBrew = sum(hs, function (h) { return qOf(h, 'shop', 'brew', 0); }), ch = {}; OR_MODE.forEach(function (m) { ch[m[0]] = { bills: 0, net: 0, bakeQ: 0, bakeV: 0 }; });
        hs.forEach(function (h) { h.r.hours.forEach(function (x) { if (H.indexOf(x) < 0) H.push(x); }); });
        (bs.length ? bs : hs).forEach(function (h) { (h.r.daily || []).forEach(function (d) { ch[d[1]].bills += d[2]; }); OR_MODE.forEach(function (m) { var c = ch[m[0]]; c.net += vOf(h, m[0]); c.bakeQ += qOf(h, m[0], 'bake', 0); c.bakeV += qOf(h, m[0], 'bake', 1); }); });
        H.sort(function (x, y) { return x - y; }); var n = Math.max.apply(null, hs.map(function (h) { return h.r.days; })) || 1, Z = function () { return H.map(function () { return 0; }); };
        var hq = Z(), hv = Z(), hb = Z(), grp = {}; hs.forEach(function (h) { h.q = Z(); h.v = Z(); });
        hs.forEach(function (h, hi) { own += h.r.own || 0; h.r.hours.forEach(function (x, j) { var k = H.indexOf(x); hv[k] += h.r.hv[j]; h.v[k] += h.r.hv[j]; hb[k] += h.r.hb[j]; });
          h.r.items.forEach(function (it) { h.r.hours.forEach(function (x, j) { var k = H.indexOf(x); hq[k] += it.qh[j]; h.q[k] += it.qh[j]; });
          var o = menu[it.n] = menu[it.n] || { n: it.n, g: it.g, q: 0, v: 0, qh: Z(), by: hs.map(function () { return 0; }) }; o.q += it.q; o.by[hi] += it.q; o.v += it.v; h.r.hours.forEach(function (x, j) { o.qh[H.indexOf(x)] += it.qh[j]; });
          var g = grp[it.g] = grp[it.g] || { t: 0, s: [0, 0, 0, 0] }, t = OR_TEMP.map(function (z) { return z[0]; }).indexOf(it.c); g.t += it.q; g.s[t < 0 ? 3 : t] += it.q; }); });
        var cups = sum(hq, function (x) { return x; }), net = sum(hv, function (x) { return x; }), M = Object.keys(menu).map(function (k) { return menu[k]; }).filter(function (o) { return o.q > 0; });
        var bills = sum(OR_MODE, function (m) { return ch[m[0]].bills; }), bNet = sum(OR_MODE, function (m) { return ch[m[0]].net; }), dl = OR_MODE.slice(1).reduce(function (z, m) { return [z[0] + ch[m[0]].bills, z[1] + ch[m[0]].net]; }, [0, 0]), shop = ch.shop;
        /* ช่วง 4 ชั่วโมงติดกันที่ขายแก้วมากที่สุด + ชั่วโมงสูงสุด */
        var W = Math.min(4, H.length), w0 = 0, ws = -1; for (var i = 0; i + W <= H.length; i++) { var x = sum(hq.slice(i, i + W), function (z) { return z; }); if (x > ws) { ws = x; w0 = i; } }
        var pk = hq.indexOf(Math.max.apply(null, hq)), rng = function (i, j) { return hh(H[i]) + '–' + hh(H[j] + 1); };
        var bOf = function (h, m) { return sum(h.r.daily, function (d) { return !m || d[1] === m ? d[2] : 0; }); };
        var kpis = [
          { label: 'บิลต่อวัน', value: bills ? S.fmt(bills / n) : '–', unit: bills ? 'บิล' : '', color: 'var(--brand)', note: bills ? bWho + per + ' ' + S.fmt(bills) + ' บิล' + (bs.length > 1 ? ' · ' + bs.map(function (h) { return nm(h.u) + ': ' + S.fmt(bOf(h) / n); }).join(' · ') : ' ใน ' + n + ' วัน') : 'รอรายงานแบบ "แสดงรายบิล"' },
          { label: 'ยอดเฉลี่ยต่อบิล', value: bills ? S.fmt(bNet / bills, 1) : '–', unit: bills ? 'บาท' : '', color: '#C49A76', note: !bills ? 'รอรายงานแบบ "แสดงรายบิล"' : bs.length > 1 ? bs.map(function (h) { return nm(h.u) + ': ' + S.fmt(h.r.net / bOf(h), 1); }).join(' · ') : bWho + 'หน้าร้าน ' + S.fmt(shop.net / shop.bills, 1) + (dl[0] ? ' · เดลิเวอรี ' + S.fmt(dl[1] / dl[0], 1) : '') },
          { label: 'เครื่องดื่มชงต่อวัน', value: S.fmt(cups / n), unit: 'แก้ว', color: '#3B8FD9', note: per + ' ' + S.fmt(cups) + ' แก้ว' + (multi ? ' · ' + hs.map(function (h) { return nm(h.u) + ': ' + S.fmt(sum(h.q, function (z) { return z; }) / n); }).join(' · ') : bills ? ' · เฉลี่ย ' + S.fmt(cups / bills, 1) + ' แก้วต่อบิล' : '') },
          { label: 'ชั่วโมงที่ขายดีที่สุด', value: hh(H[pk]).slice(0, 5), unit: 'น.', color: '#E08E45', note: 'เฉลี่ย ' + S.fmt(hq[pk] / n) + ' แก้วในชั่วโมงนั้น' }];
        /* กราฟรายชั่วโมง */
        /* สาขาเดียว: เน้นสีช่วงขายดี · หลายสาขา: แท่งคู่แยกสีสาขา */
        var hm = st.orH || 'cup', lines = multi ? hs.map(function (h) { return { d: hm === 'cup' ? h.q : h.v, h: h, c: colOf(h.u) }; }) : [{ d: hm === 'cup' ? hq : hv, h: hs[0] }], top = pbNice(Math.max.apply(null, lines.reduce(function (z, l) { return z.concat(l.d); }, [1])) / n * 1.12);
        var hrs = H.map(function (x, j) { return { lab: hh(x).slice(0, 2), bars: lines.map(function (l) { var v = l.d[j] / n, on = j >= w0 && j < w0 + W; return { v: !v ? '' : hm === 'cup' ? S.fmt(v) : S.fmt(v / 1000, 1), st: 'width: 100%; border-radius: 5px 5px 0 0; height: ' + (v / top * 100).toFixed(1) + '%; background: ' + (multi ? l.c : on ? 'var(--c-act)' : '#35A69B'), tip: nm(l.h.u) + ' ' + rng(j, j) + ' เฉลี่ย ' + S.fmt(l.h.q[j] / n, 1) + ' แก้ว · ' + S.fmt(l.h.v[j] / n) + ' บาทต่อวัน' }; }) }; });
        var sq = function (c) { return 'display: inline-block; width: 12px; height: 12px; border-radius: 3px; background: ' + c; };
        /* เมนู */
        var mm = st.orM || 'cup', key = mm === 'cup' ? 'q' : 'v'; M.sort(function (x, y) { return y[key] - x[key] || y.v - x.v; }); var mt = M[0] ? M[0][key] : 1, byQ = M.slice().sort(function (x, y) { return y.q - x.q; });
        var top10 = M.slice(0, 10).map(function (o, k) { var hx = Math.max.apply(null, o.qh) || 1; return { n: k + 1, name: o.n, by: multi ? hs.map(function (h, z) { return nm(h.u) + ': ' + S.fmt(o.by[z]); }).join(' · ') : '', q: S.fmt(o.q), v: S.fmt(o.v), s: p1(mm === 'cup' ? o.q / cups * 100 : o.v / sum(M, function (z) { return z.v; }) * 100), bar: 'height: 100%; border-radius: 999px; background: var(--c-act); width: ' + (o[key] / mt * 100).toFixed(1) + '%',
          sp: o.qh.map(function (q, j) { return { tip: o.n + ' ' + rng(j, j) + ' ' + per + ' ' + S.fmt(q) + ' แก้ว', st: 'flex: 1; border-radius: 2px 2px 0 0; min-height: 2px; height: ' + (q / hx * 100).toFixed(0) + '%; background: ' + (q === hx ? '#E08E45' : '#35A69B') }; }) }; });
        var GN = { 'Juice & Smoothies': 'ผลไม้และสมูทตี้', NPD: 'เมนูใหม่', 'ช็อคโกแลต': 'ช็อกโกแลต' }, gs = Object.keys(grp).map(function (k) { return { k: k, x: grp[k] }; }).filter(function (z) { return z.x.t; }).sort(function (x, y) { return y.x.t - x.x.t; }), gm = gs[0] ? gs[0].x.t : 1;
        var groups = gs.map(function (z) { return { name: GN[z.k] || z.k, q: S.fmt(z.x.t), s: p1(z.x.t / cups * 100), wrap: 'display: flex; height: 16px; border-radius: 5px; overflow: hidden; width: ' + Math.max(1, z.x.t / gm * 100).toFixed(1) + '%', segs: OR_TEMP.map(function (t, j) { return { st: 'width: ' + (z.x.s[j] / z.x.t * 100).toFixed(2) + '%; background: ' + t[1], tip: (GN[z.k] || z.k) + ' ' + t[0] + ' ' + S.fmt(z.x.s[j]) + ' แก้ว' }; }) }; });
        var tt = OR_TEMP.map(function (t, j) { return sum(gs, function (z) { return z.x.s[j]; }); });
        /* ช่องทาง */
        var am = Math.max.apply(null, OR_MODE.map(function (m) { var c = ch[m[0]]; return c.bills ? c.net / c.bills : 0; })) || 1;
        var chs = OR_MODE.filter(function (m) { return ch[m[0]].net; }).map(function (m) { var c = ch[m[0]]; return { name: m[1], dot: 'width: 10px; height: 10px; border-radius: 50%; flex: none; background: ' + m[2], bills: c.bills ? S.fmt(c.bills) : '–', net: S.fmt(c.net), by: bs.length > 1 ? bs.map(function (h) { var b = bOf(h, m[0]); return nm(h.u) + ': ' + (b ? S.fmt(vOf(h, m[0]) / b, 1) : '–'); }).join(' · ') : '', avg: c.bills ? S.fmt(c.net / c.bills, 1) : '–', bar: 'height: 100%; border-radius: 999px; background: ' + m[2] + '; width: ' + (c.bills ? c.net / c.bills / am * 100 : 0).toFixed(1) + '%', bk: c.bills ? S.fmt(c.bakeQ / c.bills * 100, 0) : '–' }; });
        /* กำไรต่อแก้วและกำไรแยกช่องทาง — เฉพาะสาขาที่มีรายงานต้นทุนตามสินค้า · ก่อน VAT */
        var ms_ = hs.filter(function (h) { return h.r.menu_cost; }), cc = hs.filter(function (h) { return h.r.chan; }), who2 = function (l) { return l.length < hs.length ? 'เฉพาะ' + l.map(function (h) { return nm(h.u); }).join(', ') + ' · ' : ''; }, pf = { on: ms_.length > 0 }, cp = { on: cc.length > 0 };
        if (pf.on) {
          var pm = {}; ms_.forEach(function (h) { h.r.menu_cost.forEach(function (x) { var o = pm[x.n] = pm[x.n] || { n: x.n, g: x.g, q: 0, x: 0, c: 0 }; o.q += x.q; o.x += x.x; o.c += x.cost; }); });
          var pa = Object.keys(pm).map(function (k) { var o = pm[k]; o.p = o.x - o.c; o.u = o.q ? o.p / o.q : 0; return o; }).filter(function (o) { return o.q > 0 && o.c > 0; }), minQ = 2 * n * ms_.length, pr2 = pa.filter(function (o) { return o.q >= minQ; });
          var tq = sum(pa, function (o) { return o.q; }), tp = sum(pa, function (o) { return o.p; }), tx = sum(pa, function (o) { return o.x; }), avg = tp / tq, sm = st.orP || 'cup', pk2 = sm === 'cup' ? 'u' : 'p';
          pr2.sort(function (x, y) { return y[pk2] - x[pk2]; }); var pmx = pr2[0] ? pr2[0][pk2] : 1, low = pr2.slice().sort(function (x, y) { return x.u - y.u; }).slice(0, 3), qs = pr2.map(function (o) { return o.q; }).sort(function (x, y) { return x - y; }), med = qs[Math.floor(qs.length / 2)] || 0;
          var push = pr2.filter(function (o) { return o.u > avg && o.q <= med; }).sort(function (x, y) { return y.u - x.u; }).slice(0, 3);
          pf.sub = who2(ms_) + 'ก่อน VAT หักต้นทุนมาตรฐานของ OR · เมนูที่ขายเฉลี่ยอย่างน้อยวันละ 2 แก้ว' + (ms_.length > 1 ? 'ต่อสาขา' : '') + ' ' + pr2.length + ' เมนู';
          pf.avg = 'เฉลี่ยทั้งร้าน ' + S.fmt(avg, 1) + ' บาทต่อแก้ว (' + p1(tp / tx * 100) + ' ของยอดก่อน VAT)';
          pf.rows = pr2.slice(0, 10).map(function (o, k) { return { n: k + 1, name: o.n, u: S.fmt(o.u, 1), m: p1(o.p / o.x * 100), q: S.fmt(o.q), p: S.fmt(o.p), bar: 'height: 100%; border-radius: 999px; background: #2F9E62; width: ' + Math.max(0, o[pk2] / pmx * 100).toFixed(1) + '%' }; });
          pf.read = (push.length ? 'กำไรต่อแก้วสูงแต่ยังขายน้อย ควรดันขาย: ' + push.map(function (o) { return o.n + ' (' + S.fmt(o.u, 1) + ')'; }).join(', ') + ' · ' : '') + 'กำไรต่อแก้วต่ำสุด: ' + low.map(function (o) { return o.n + ' (' + S.fmt(o.u, 1) + ')'; }).join(', ');
          pf.modes = [mbtn('cup', 'ต่อแก้ว', 'orP', 'cup'), mbtn('sum', 'กำไรรวม', 'orP', 'cup')];
          pf.t = mk('orpf', 'POS_กำไรต่อเมนู', ['เมนู', 'แก้ว', 'ยอดก่อน VAT', 'ต้นทุนวัตถุดิบ', 'กำไรรวม', 'กำไรต่อแก้ว', '% กำไร'], pa.slice().sort(function (x, y) { return y.p - x.p; }).map(function (o) { return [o.n, o.q, o.x, o.c, o.p, S.fmt(o.u, 1), S.fmt(o.p / o.x * 100, 1) + '%']; }));
        }
        if (cp.on) {
          var CP = OR_MODE.map(function (m) { var o = { m: m, x: 0, c: 0, f: 0, b: 0 }; cc.forEach(function (h) { var z = h.r.chan[m[0]]; if (!z) return; o.x += z.x; o.c += z.cost; o.f += z.fee; o.b += bOf(h, m[0]); }); o.l = o.x - o.c - o.f; return o; }).filter(function (o) { return o.x; });
          var bestP = CP.slice().sort(function (x, y) { return y.l / y.x - x.l / x.x; })[0], bestB = CP.slice().sort(function (x, y) { return y.l / y.b - x.l / x.b; })[0];
          cp.sub = who2(cc) + 'ยอดก่อน VAT 100 บาท แบ่งเป็นอะไรบ้าง · ชี้ที่แท่งเพื่อดูยอดเงิน';
          cp.leg = [['เหลือหลังหักสองรายการนี้', '#2F9E62'], ['ต้นทุนวัตถุดิบ', '#C49A76'], ['ค่าคอมมิชชันแอป', '#E4572E']].map(function (z) { return { v: z[0], st: sq(z[1]) }; });
          cp.rows = CP.map(function (o) { var s3 = function (v, c, l) { var w = v / o.x * 100; return { t: w >= 8 ? S.fmt(w, 0) : '', tip: o.m[1] + ' ' + l + ' ' + S.fmt(v) + ' บาท (' + p1(w) + ')', st: 'width: ' + Math.max(0, w).toFixed(2) + '%; background: ' + c }; };
            return { by: cc.length > 1 ? cc.map(function (h) { var z = h.r.chan[o.m[0]]; return nm(h.u) + ': ' + (z && z.x ? S.fmt(z.x - z.cost - z.fee) + ' (' + p1((z.x - z.cost - z.fee) / z.x * 100) + ')' : '–'); }).join(' · ') : '', name: o.m[1], dot: 'width: 10px; height: 10px; border-radius: 50%; flex: none; background: ' + o.m[2], l: S.fmt(o.l), s: p1(o.l / o.x * 100), b: S.fmt(o.l / o.b, 1), segs: [s3(o.l, '#2F9E62', 'เหลือ'), s3(o.c, '#C49A76', 'ต้นทุนวัตถุดิบ'), s3(o.f, '#E4572E', 'ค่าคอมมิชชัน')].filter(function (z, k) { return k < 2 || o.f; }) }; });
          cp.read = bestP.m[1] + 'เหลือกำไรต่อยอดขายมากที่สุด (' + p1(bestP.l / bestP.x * 100) + ')' + (bestB !== bestP ? ' แต่ ' + bestB.m[1] + ' เหลือต่อบิลมากที่สุด (' + S.fmt(bestB.l / bestB.b, 1) + ' บาท) เพราะลูกค้าสั่งต่อบิลมากกว่า' : ' และต่อบิลมากที่สุดด้วย');
          cp.t = mk('orcp', 'POS_กำไรแยกช่องทาง', ['ช่องทาง', 'บิล', 'ยอดก่อน VAT', 'ต้นทุนวัตถุดิบ', 'ค่าคอมมิชชัน', 'เหลือ', 'เหลือต่อบิล'], CP.map(function (o) { return [o.m[1], o.b, o.x, o.c, o.f, o.l, S.fmt(o.l / o.b, 1)]; }));
        }
        /* แนวโน้มรายเดือน — ทุกเดือนที่มีไฟล์ ไม่ตามช่วงที่เลือก · เมนูขึ้น/ลงเทียบเป็นแก้วต่อวัน เฉพาะสาขาที่มีครบทั้งสองช่วง */
        var tr0 = us.map(function (u) { return { u: u, l: all.filter(function (r) { return r.co === S.U[u].company && r.dept === S.U[u].dept_code && r.menu_cost && r.daily; }).sort(function (x, y) { return x.ym < y.ym ? -1 : 1; }) }; }), tU = tr0.filter(function (t) { return t.l.length > 1; }), trend = { on: tU.length > 0, noHr: tr0.reduce(function (z, t) { return z.concat(t.l.filter(function (r) { return !r.items; }).map(function (r) { return nm(t.u) + ' ' + mL(r.ym); })); }, []), need: tr0.filter(function (t) { return t.l.length < 2; }).map(function (t) { return t.u; }) };
        if (trend.on) {
          var tM = []; tU.forEach(function (t) { t.l.forEach(function (r) { if (tM.indexOf(r.ym) < 0) tM.push(r.ym); }); }); tM.sort();
          var MET = { cup: ['แก้ว/วัน', 'เครื่องดื่มชงเฉลี่ยต่อวัน (แก้ว)', function (r) { return sum(r.menu_cost, function (x) { return x.q; }) / r.days; }, 0], bill: ['บิล/วัน', 'จำนวนบิลเฉลี่ยต่อวัน', function (r) { return sum(r.daily, function (d) { return d[2]; }) / r.days; }, 0], avg: ['บาท/บิล', 'ยอดเฉลี่ยต่อบิล (บาท รวม VAT)', function (r) { return r.net / sum(r.daily, function (d) { return d[2]; }); }, 1], pro: ['กำไร/แก้ว', 'กำไรต่อแก้วหลังหักต้นทุนมาตรฐานของ OR (บาท ก่อน VAT)', function (r) { var q = 0, p = 0; r.menu_cost.forEach(function (x) { q += x.q; p += x.x - x.cost; }); return p / q; }, 1] };
          var tk = st.orT || 'cup', T0 = MET[tk]; trend.sub = T0[1] + ' · เริ่มแกนที่ 0'; trend.modes = Object.keys(MET).map(function (k) { return mbtn(k, MET[k][0], 'orT', 'cup'); });
          trend.ln = pbLine(tM.length, tU.map(function (t) { return { name: nm(t.u), color: colOf(t.u), width: 3, dots: true, labels: true, fmt: function (v) { return S.fmt(v, T0[3]); }, pts: t.l.map(function (r) { return [tM.indexOf(r.ym), T0[2](r), nm(t.u) + ' ' + mL(r.ym) + ': ' + S.fmt(T0[2](r), 1) + ' ' + T0[0]]; }) }; }), tM.map(function (m, j) { return [j, mL(m, false)]; }), { split: true, yfmt: function (v) { return S.fmt(v); } });
          trend.t = mk('ortr', 'POS_แนวโน้มรายเดือน', ['เดือน', 'สาขา'].concat(Object.keys(MET).map(function (k) { return MET[k][0]; })), tU.reduce(function (z, t) { return z.concat(t.l.map(function (r) { return [mL(r.ym), nm(t.u)].concat(Object.keys(MET).map(function (k) { return S.fmt(MET[k][2](r), k === 'cup' || k === 'bill' ? 0 : 1); })); })); }, []));
          /* เดือนหลัก = เดือนล่าสุดของช่วงที่เลือกที่มีไฟล์และมีเดือนก่อนให้เทียบ */
          var cm = tM.filter(function (m, j) { return j > 0 && m <= use[use.length - 1]; }).pop() || tM[1], ci = tM.indexOf(cm), vs = st.orV || 'm1', rf = tM.slice(Math.max(0, ci - (vs === 'm3' ? 3 : 1)), ci);
          var mu = tU.filter(function (t) { return [cm].concat(rf).every(function (m) { return t.l.some(function (r) { return r.ym === m; }); }); }), pdM = function (msx) { var o = {}; mu.forEach(function (t) { var l = t.l.filter(function (r) { return msx.indexOf(r.ym) >= 0; }), d = sum(l, function (r) { return r.days; }); l.forEach(function (r) { r.menu_cost.forEach(function (x) { o[x.n] = (o[x.n] || 0) + x.q / d; }); }); }); return o; };
          var X1 = pdM([cm]), X0 = pdM(rf), mv = Object.keys(Object.assign({}, X0, X1)).map(function (k) { var x = X1[k] || 0, y = X0[k] || 0; return { n: k, x: x, y: y, d: x - y }; }), up = mv.filter(function (o) { return o.d > 0.05; }).sort(function (x, y) { return y.d - x.d; }).slice(0, 5), dn = mv.filter(function (o) { return o.d < -0.05; }).sort(function (x, y) { return x.d - y.d; }).slice(0, 5), dm = Math.max.apply(null, up.concat(dn).map(function (o) { return Math.abs(o.d); }).concat([0.1]));
          var mrow = function (o) { return { name: o.n, f: S.fmt(o.y, 1) + ' → ' + S.fmt(o.x, 1), d: (o.d > 0 ? '+' : '−') + S.fmt(Math.abs(o.d), 1), p: o.y < 0.05 ? 'ใหม่' : o.x < 0.05 ? 'เดือนนี้ไม่มีขาย' : S.pct(o.x, o.y), dSt: NUM + 'font-size: 16px; font-weight: 600; text-align: right; color: ' + (o.d > 0 ? UP : DOWN), bar: 'height: 100%; border-radius: 999px; width: ' + (Math.abs(o.d) / dm * 100).toFixed(1) + '%; background: ' + (o.d > 0 ? '#2F9E62' : '#E4572E') }; };
          var S1 = sum(mv, function (o) { return o.x; }), S0 = sum(mv, function (o) { return o.y; }), rl = rf.length > 1 ? 'เฉลี่ย ' + mL(rf[0], false) + '–' + mL(rf[rf.length - 1], false) : mL(rf[0], false);
          trend.mv = { on: mu.length > 0, sub: (mu.length < us.length ? 'เฉพาะ' + mu.map(function (t) { return nm(t.u); }).join(', ') + ' · ' : '') + mL(cm) + ' เทียบ' + (rf.length > 1 ? '' : 'กับ ') + rl + ' · แก้วต่อวัน', tot: 'ทั้งร้าน ' + S.fmt(S0) + ' → ' + S.fmt(S1) + ' แก้วต่อวัน (' + S.pct(S1, S0) + ')', up: up.map(mrow), dn: dn.map(mrow), modes: [mbtn('m1', 'เดือนก่อน', 'orV', 'm1'), mbtn('m3', '3 เดือนก่อน', 'orV', 'm1')] };
          trend.mt = mk('ormv', 'POS_เมนูขึ้นลง', ['เมนู', rl + ' (แก้ว/วัน)', mL(cm) + ' (แก้ว/วัน)', 'เปลี่ยนแปลง'], mv.slice().sort(function (x, y) { return y.d - x.d; }).map(function (o) { return [o.n, S.fmt(o.y, 1), S.fmt(o.x, 1), S.fmt(o.d, 1)]; }));
        }
        /* Insight จาก POS */
        var ins = [], add = function (bar, title, fig, fact, act) { ins.push({ bar: bar, title: title, fig: fig, fact: fact, act: act, figSt: NUM + 'font-size: 22px; font-weight: 600; white-space: nowrap; color: var(--num)' }); };
        add('#E08E45', 'ลูกค้ากระจุกตัวช่วง ' + rng(w0, w0 + W - 1), p1(ws / cups * 100), 'ขาย ' + S.fmt(ws) + ' จาก ' + S.fmt(cups) + ' แก้วใน ' + W + ' ชั่วโมงนี้ · สูงสุดช่วง ' + rng(pk, pk) + ' เฉลี่ย ' + S.fmt(hq[pk] / n) + ' แก้วต่อวัน', 'จัดคนชงและเตรียมวัตถุดิบให้พร้อมก่อน ' + hh(H[w0]) + ' และเลี่ยงการลดราคาในช่วงที่ขายดีอยู่แล้ว');
        if (H.length > 6) { var L = H.length - 4, lq = sum(hq.slice(L), function (z) { return z; }), lv = sum(hv.slice(L), function (z) { return z; }), lb = sum(hb.slice(L), function (z) { return z; }), tb0 = sum(hb, function (z) { return z; }), more = lb / lv > tb0 / net * 1.15;
          if (lq / cups < 0.2) add('#3B8FD9', 'ช่วง ' + rng(L, H.length - 1) + ' ยังว่าง', p1(lq / cups * 100), 'ขายได้เฉลี่ย ' + S.fmt(lq / n) + ' แก้วต่อวันใน 4 ชั่วโมงท้าย · เบเกอรี่เป็น ' + p1(lb / lv * 100) + ' ของยอดช่วงนี้ เทียบกับ ' + p1(tb0 / net * 100) + ' ทั้งวัน', more ? 'ทดลองชุดเครื่องดื่มคู่เบเกอรี่ช่วงบ่าย 2 สัปดาห์ แล้ววัดจากยอดช่วงเวลานี้โดยตรง' : 'ทดลองโปรโมชันเฉพาะช่วงบ่าย 2 สัปดาห์ แล้ววัดจากยอดช่วงเวลานี้โดยตรง'); }
        /* หลายสาขา: ช่องทางเดลิเวอรีที่สัดส่วนห่างกันมากที่สุด */
        if (multi) { var gp = OR_MODE.slice(1).map(function (m) { var z = hs.map(function (h) { return { h: h, v: vOf(h, m[0]), s: vOf(h, m[0]) / h.r.net * 100 }; }).sort(function (x, y) { return y.s - x.s; }); return { m: m, hi: z[0], lo: z[z.length - 1] }; }).sort(function (x, y) { return (y.hi.s - y.lo.s) - (x.hi.s - x.lo.s); })[0];
          if (gp.hi.s - gp.lo.s >= 5) add('#E4572E', gp.m[1] + ' ของ' + nm(gp.lo.h.u) + ' ต่ำกว่า' + nm(gp.hi.h.u) + 'มาก', p1(gp.lo.s) + ' เทียบ ' + p1(gp.hi.s), nm(gp.lo.h.u) + ' ขาย ' + S.fmt(gp.lo.v) + ' บาท · ' + nm(gp.hi.h.u) + ' ขาย ' + S.fmt(gp.hi.v) + ' บาทในช่วงเดียวกัน (ร้อยละของยอดขายสาขา)', 'เทียบเวลาเปิดรับออเดอร์ โปรโมชัน และพื้นที่ส่งของสองสาขาในแอป ก่อนสรุปว่าเป็นเพราะทำเล'); }
        var t5 = byQ.slice(0, 5); if (t5.length === 5) add('#C49A76', 'ยอดแก้วกระจุกอยู่ที่ 5 เมนู', p1(sum(t5, function (z) { return z.q; }) / cups * 100), t5.map(function (z) { return z.n + ' ' + p1(z.q / cups * 100); }).join(' · '), 'ตั้งจุดสั่งซื้อวัตถุดิบของ 5 เมนูนี้ไม่ให้ขาด และทบทวนเมนูท้ายตารางที่ขายน้อย');
        if (shop.bills) { var pr = shop.bakeQ ? shop.bakeV / shop.bakeQ : 0; add('#8B6BC7', 'หน้าร้าน' + (bWho ? bs.map(function (h) { return nm(h.u); }).join(', ') + ' ' : '') + 'ยังมีช่องขายเบเกอรี่คู่', S.fmt(shop.bakeQ / shop.bills * 100, 0) + ' ชิ้น/100 บิล', 'ขาย ' + S.fmt(shop.bakeQ) + ' ชิ้นจาก ' + S.fmt(shop.bills) + ' บิล ราคาเฉลี่ยชิ้นละ ' + S.fmt(pr) + ' บาท · ถ้าเพิ่มอีก 5 ชิ้นต่อ 100 บิล ยอดจะเพิ่มราว ' + S.fmt(shop.bills * 0.05 * pr) + ' บาท' + (use.length > 1 ? 'ในช่วงนี้' : 'ต่อเดือน') + ' (ยอดขาย ไม่ใช่กำไร)', 'ให้พนักงานเสนอเบเกอรี่ทุกบิลในช่วงเช้า และวางสินค้าใกล้จุดชำระเงิน'); }
        var tb = { orhr: mk('orhr', 'POS_รายชั่วโมง', ['ช่วงเวลา'].concat(multi ? hs.map(function (h) { return 'แก้ว ' + nm(h.u); }) : [], ['แก้วทั้งเดือน', 'แก้วต่อวัน', 'ยอดขายทั้งเดือน (บาท)', 'เบเกอรี่ (บาท)']), H.map(function (x, j) { return [rng(j, j)].concat(multi ? hs.map(function (h) { return h.q[j]; }) : [], [hq[j], hq[j] / n, hv[j], hb[j]]); })),
          ormn: mk('ormn', 'POS_เมนู', ['เมนู', 'กลุ่ม'].concat(multi ? hs.map(function (h) { return 'แก้ว ' + nm(h.u); }) : [], ['แก้วรวม', 'ยอดขาย (บาท)']), M.map(function (o) { return [o.n, GN[o.g] || o.g].concat(multi ? o.by : [], [o.q, o.v]); })) };
        if (pf.on) tb.orpf = pf.t; if (cp.on) tb.orcp = cp.t; if (trend.on) { tb.ortr = trend.t; tb.ormv = trend.mt; }
        return { on: true, off: false, any: true, miss: miss, pf: pf, cp: cp, anyP: pf.on || cp.on, noCost: hs.filter(function (h) { return !h.r.menu_cost; }).map(function (h) { return h.u; }), dlNote: cp.on ? 'ยอดในตารางนี้ยังไม่หักค่าคอมมิชชัน · กำไรหลังหักดูที่การ์ด "ช่องทางไหนเหลือกำไรเท่าไร"' : 'ยอดเดลิเวอรียังไม่หักค่าคอมมิชชัน จึงยังสรุปไม่ได้ว่ากำไรดีกว่าหน้าร้าน', trend: trend, tb: tb, kpis: kpis, ins: ins, hrs: hrs, top: top10, groups: groups, chs: chs, head: 'จากเครื่อง POS · ' + lab + ' · ' + who,
          sub: 'ไฟล์ Export จากระบบของ OR · ยอดรวม VAT' + (inR.length ? '' : ' · ช่วงที่เลือกยังไม่มีไฟล์ จึงแสดงเดือนล่าสุดที่มี') + (miss.length ? ' · ยังไม่มีไฟล์ของ' + miss.map(nm).join(', ') : ''),
          rec: 'เทียบกับที่บัญชีบันทึกใน TRCloud: ' + hs.map(function (h) { var r = h.r.recon, d = Math.abs(h.r.tr - h.r.net); return (multi ? nm(h.u) + ' ' : '') + (r ? 'ตรงกัน ' + (r.days - r.diff.length) + ' จาก ' + r.days + ' วัน ' : 'ทั้งเดือน (ยังเทียบรายวันไม่ได้) ') + (d < 1 ? 'ยอดเท่ากัน' : 'ต่าง ' + S.fmt(d) + ' บาท'); }).join(' · '), chSub: bs.length ? bWho + 'หน้าร้านรวมทุกวิธีชำระ เช่น QR เงินสด และ EDC' : 'ยังไม่มีจำนวนบิล · รอรายงานตามประเภทการขาย แบบ "แสดงรายบิล"', noBill: nb.map(function (h) { return h.u; }),
          hMode: [mbtn('cup', 'แก้ว', 'orH', 'cup'), mbtn('baht', 'บาท', 'orH', 'cup')], mMode: [mbtn('cup', 'แก้ว', 'orM', 'cup'), mbtn('baht', 'บาท', 'orM', 'cup')], hUnit: hm === 'cup' ? 'จำนวนแก้วเฉลี่ยต่อวันในแต่ละชั่วโมง' : 'ยอดขายเฉลี่ยต่อวันในแต่ละชั่วโมง (พันบาท ทุกสินค้า รวม VAT)', hLeg: multi ? hs.map(function (h) { return { v: nm(h.u), st: sq(colOf(h.u)) }; }) : [{ v: 'ช่วงขายดีที่สุด ' + W + ' ชั่วโมง', st: sq('var(--c-act)') }, { v: 'ช่วงอื่น', st: sq('#35A69B') }],
          tLeg: OR_TEMP.map(function (t, j) { return { v: t[0] + ' ' + p1(tt[j] / cups * 100), st: sq(t[1]) }; }), mSub: 'เครื่องดื่มชง ' + M.length + ' เมนู · แท่งเล็กคือจำนวนแก้วตั้งแต่ ' + hh(H[0]) + ' ถึง ' + hh(H[H.length - 1] + 1) + ' สีส้มคือชั่วโมงที่ขายดีที่สุด',
          own: own && shopBrew ? 'ลูกค้านำแก้วมาเอง ' + S.fmt(own) + ' ครั้ง คิดเป็น ' + p1(own / shopBrew * 100) + ' ของแก้วที่ขายหน้าร้าน' : '' };
      }
      __units() { var o = []; S.U.forEach(function (u, i) { if (u.unit_name === 'Café Amazon') o.push(i); }); return o; }
      __ctx() {
        var SS = S.S, all = this.__units(); S.applyPreset();
        if (SS.azBr && !all.some(function (i) { return S.U[i].station_id === SS.azBr; })) SS.azBr = '';
        var us = all.filter(function (i) { return !SS.azBr || S.U[i].station_id === SS.azBr; }), inU = {}; us.forEach(function (i) { inU[i] = 1; });
        var rows = S.L.filter(function (l) { return inU[l[2]] && S.P[l[3]].include; }), a = SS.from, b = SS.to, cp = S.comparePeriod(a, b);
        var pick = function (x, y) { return rows.filter(function (l) { return l[0] >= x && l[0] <= y; }); };
        var c = { a: a, b: b, cp: cp, us: us, rows: rows, cur: pick(a, b), cmp: cp ? pick(cp[0], cp[1]) : [] };
        c.tc = S.sum(c.cur); c.tp = cp ? S.sum(c.cmp) : null; return c;
      }
      __filters() {
        var self = this, F = S.F;
        return { rows: [[F.period(), F.from(), F.to(),
          { label: 'สาขา', flex: '1 1 220px', options: function () { return [['', 'ทุกสาขา Café Amazon']].concat(self.__units().map(function (i) { return [S.U[i].station_id, S.U[i].station_name]; })); }, get: function () { return S.S.azBr || ''; }, set: function (v) { S.S.azBr = v; } }]],
          reset: function () { S.S.azBr = ''; S.S.preset = S.defaults().preset; },
          note: function () { var c = self.__ctx();
            return 'ช่วงที่เลือก ' + S.rangeLabelLong(c.a, c.b) + ' · เทียบกับ ' + (c.cp ? S.rangeLabelLong(c.cp[0], c.cp[1]) : 'ไม่มี — ข้อมูลเริ่ม 1 ม.ค. 2569') + (S.gapText(c) ? ' · ⚠ ' + S.gapText(c) + (S.gapAdj(c) ? ' · ' + S.gapAdj(c) : '') : '') + ' · ยอดก่อน VAT จากที่บัญชีบันทึกใน TRCloud'; } };
      }
      renderVals() {
        var th = this.__theme(), self = this, st = this.state || {}, c = this.__ctx(), us = c.us, i;
        var allU = this.__units(), colOf = function (u) { return AZ_COL[allU.indexOf(u) % AZ_COL.length]; };
        var nm = function (ui) { return S.U[ui].station_name; }, P = S.P, K = S.K;
        var chOf = function (l) { var n = K[l[10]][1]; for (var j = 0; j < AZ_CH.length; j++) if (AZ_CH[j][1].test(n)) return j; return 3; };
        var bev = function (l) { return P[l[3]].id === 'FG-Beverage'; };
        var ndays = function (ui, x, y) { return S.unitDaysIn(ui, x, y); };
        /* สรุปของช่วงหนึ่ง ต่อชุดสาขา */
        var agg = function (rows, list, x, y) {
          var o = { t: 0, bv: 0, ch: AZ_CH.map(function () { return 0; }), cat: {}, days: 0, pd: 0 }, by = {};
          list.forEach(function (u) { by[u] = 0; });
          rows.forEach(function (l) { if (by[l[2]] == null) return; o.t += l[7]; by[l[2]] += l[7]; var k = azCat(P[l[3]]); o.cat[k] = (o.cat[k] || 0) + l[7]; if (bev(l)) { o.bv += l[7]; o.ch[chOf(l)] += l[7]; } });
          list.forEach(function (u) { var n = ndays(u, x, y); o.days = Math.max(o.days, n); if (n) o.pd += by[u] / n; });
          o.del = AZ_DEL.reduce(function (s, j) { return s + o.ch[j]; }, 0); o.oth = o.t - o.bv; return o;
        };
        var sh = function (v, t) { return t ? v / t * 100 : null; }, p1 = function (v) { return v == null ? '–' : S.fmt(v, 1) + '%'; };
        var A = agg(c.cur, us, c.a, c.b), B = c.cp ? agg(c.cmp, us, c.cp[0], c.cp[1]) : null;
        var pt = function (x, y) { return y == null || x == null ? '' : (x >= y ? '▲ ' : '▼ ') + S.fmt(Math.abs(x - y), 1) + ' จุด'; };
        /* รายเดือน 12 เดือน ต่อสาขา */
        var W = S.mWin(), last = S.dayDate(S.MAXDAY), open = last.getUTCDate() !== new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 0)).getUTCDate();
        var mons = W.map(function (w, j) { return { j: j, w: w, rows: [], d0: 1e9, d1: -1, part: open && j === W.length - 1 }; });
        c.rows.forEach(function (l) { var m = mons[S.mIdx(l[0])]; if (m) { m.rows.push(l); m.d0 = Math.min(m.d0, l[0]); m.d1 = Math.max(m.d1, l[0]); } });
        mons = mons.filter(function (m) { return m.rows.length; });
        mons.forEach(function (m) { m.a = agg(m.rows, us, m.d0, m.d1); m.by = {}; us.forEach(function (u) { m.by[u] = agg(m.rows, [u], m.d0, m.d1); }); });
        var full = mons.filter(function (m) { return !m.part; }), FM = full[full.length - 1];
        /* เป้า (เดือนที่มีเป้าในไฟล์ Operation · รวม VAT) */
        var O = S.data.ops || { rows: [] }, tg = us.map(function (u) { var r = O.rows.filter(function (x) { return x[3] === 'Café Amazon' && x[1].indexOf(nm(u)) >= 0; })[0]; return r ? { u: u, t: r[5], v: r[6] } : null; }).filter(Boolean);
        var T = tg.reduce(function (s, x) { return s + x.t; }, 0), TV = tg.reduce(function (s, x) { return s + x.v; }, 0);

        var gapN = c.cp ? S.gapInfo(c).units.length : 0;
        var kpis = [
          { label: 'ยอดขายรวม', value: S.fmt(A.t / 1e6, 2), unit: 'ล้านบาท', color: 'var(--brand)', note: B ? S.diffTxt(A.t, B.t) + (gapN ? ' · ⚠ เอกสารขาดบางวัน' : '') : 'ไม่มีช่วงเปรียบเทียบ', nc: B ? dcol(A.t - B.t) : 'var(--muted)' },
          { label: us.length > 1 ? 'ยอดเฉลี่ยต่อวัน (รวม ' + us.length + ' สาขา)' : 'ยอดเฉลี่ยต่อวัน', value: S.fmt(A.pd), unit: 'บาท', color: '#C49A76', note: B && B.pd ? S.pct(A.pd, B.pd) + ' จาก ' + S.fmt(B.pd) + ' · นับเฉพาะวันที่มีเอกสาร' : 'นับเฉพาะวันที่มีเอกสาร', nc: B && B.pd ? dcol(A.pd - B.pd) : 'var(--muted)' },
          { label: 'เดลิเวอรี (Grab · LINE MAN · Shopee)', value: A.bv ? S.fmt(sh(A.del, A.bv), 1) : '–', unit: '% ของเครื่องดื่ม', color: AZ_CH[4][2], note: S.mb(A.del) + ' บาท' + (B && B.bv ? ' · ' + pt(sh(A.del, A.bv), sh(B.del, B.bv)) : ''), nc: B && B.bv ? dcol(sh(A.del, A.bv) - sh(B.del, B.bv)) : 'var(--muted)' },
          { label: 'ทำได้เทียบเป้า ' + (T ? O.label : ''), value: T ? S.fmt(TV / T * 100, 0) : 'N/A', unit: T ? '%' : '', color: T && TV < T ? '#B42318' : '#1E7A46', note: T ? 'รวม VAT ' + S.mb(TV) + ' จากเป้า ' + S.mb(T) + ' · เดือนล่าสุดที่มีเป้า ไม่ตามตัวกรอง' : 'ยังไม่มีเป้า', nc: 'var(--muted)' }];

        /* ---------- Insight: กฎคงที่ คำนวณจากเดือนที่จบแล้ว ---------- */
        var ins = [], add = function (tone, title, fig, fact, act) { ins.push({ title: title, fig: fig, fact: fact, act: act, bar: tone > 0 ? '#1E7A46' : tone < 0 ? '#B42318' : '#C49A76', figSt: NUM + 'font-size: 22px; font-weight: 600; white-space: nowrap; color: ' + (tone > 0 ? UP : tone < 0 ? DOWN : 'var(--num)') }); };
        if (FM) {
          var pdOf = function (m, u, f) { var n = ndays(u, m.d0, m.d1); return n ? f(m.by[u]) / n : null; }, dl = function (x) { return x.del; };
          var dr = us.map(function (u) { var pk = full.reduce(function (z, m) { return pdOf(m, u, dl) > pdOf(z, u, dl) ? m : z; }, full[0]); return { u: u, pk: pk, x: pdOf(pk, u, dl), y: pdOf(FM, u, dl) }; }).filter(function (z) { return z.x && z.y / z.x < 0.85; }).sort(function (z, q) { return (q.x - q.y) - (z.x - z.y); });
          if (dr.length) add(-1, 'ยอดเดลิเวอรีลดจากจุดสูงสุด' + (dr.length > 1 ? 'ทั้ง ' + dr.length + ' สาขา' : ' · ' + nm(dr[0].u)), '−' + S.fmt(dr.reduce(function (s, z) { return s + (z.x - z.y); }, 0)) + ' บาท/วัน',
            dr.map(function (z) { return nm(z.u) + ' วันละ ' + S.fmt(z.x) + ' (' + z.pk.w.label + ') → ' + S.fmt(z.y) + ' (' + FM.w.label + ') ' + S.pct(z.y, z.x); }).join(' · '), 'เทียบโปรโมชัน เวลาเปิดรับออเดอร์ และอันดับร้านในแอปกับเดือนที่ขายดีที่สุด ก่อนตัดสินใจเพิ่มงบ');
          var dw = this.__dow(c.rows.filter(function (l) { return l[0] >= full[Math.max(0, full.length - 3)].d0 && l[0] <= FM.d1; }), us), we = us.map(function (u) { var d = dw[u], wk = (d[0] + d[1] + d[2] + d[3] + d[4]) / 5, en = (d[5] + d[6]) / 2; return { u: u, wk: wk, en: en }; });
          var wkT = we.reduce(function (s, z) { return s + z.wk; }, 0), enT = we.reduce(function (s, z) { return s + z.en; }, 0);
          if (wkT && Math.abs(enT / wkT - 1) > 0.08) add(enT > wkT ? 1 : 0, enT > wkT ? 'เสาร์–อาทิตย์ขายดีกว่าวันธรรมดา' : 'วันธรรมดาขายดีกว่าเสาร์–อาทิตย์', S.pct(enT, wkT),
            we.map(function (z) { return nm(z.u) + ' วันหยุด ' + S.fmt(z.en) + ' เทียบ จ.–ศ. ' + S.fmt(z.wk) + ' บาท/วัน'; }).join(' · ') + ' (3 เดือนล่าสุดที่จบแล้ว)', 'จัดกะพนักงานและสต๊อกเบเกอรี่ตามวันขายดี และใช้วันธรรมดาเป็นวันทำโปรโมชัน');
          var a0 = full[0], as1 = sh(FM.a.ch[0], FM.a.bv), as0 = sh(a0.a.ch[0], a0.a.bv), cs1 = sh(FM.a.ch[1], FM.a.bv), cs0 = sh(a0.a.ch[1], a0.a.bv);
          if (as1 != null && full.length > 2) add(0, 'ลูกค้าหน้าร้านจ่ายด้วยการสแกน' + (as1 > cs1 ? 'มากกว่าเงินสด' : '') , p1(as1), 'QR และ e-Wallet ' + p1(as0) + ' → ' + p1(as1) + ' · เงินสด ' + p1(cs0) + ' → ' + p1(cs1) + ' ของยอดเครื่องดื่ม (' + a0.w.label + ' → ' + FM.w.label + ')', 'เตรียมจุดสแกนและอินเทอร์เน็ตสำรองในช่วงเช้า เพราะถ้าระบบสแกนล่มจะกระทบยอดส่วนใหญ่ของหน้าร้าน');
          if (us.length > 1) { var ot = us.map(function (u) { var x = FM.by[u]; return { u: u, s: sh(x.oth, x.t), bv: x.bv, o: x.oth }; }).sort(function (z, q) { return z.s - q.s; }), lo = ot[0], hi = ot[ot.length - 1], add1 = hi.s < 100 ? lo.bv * (hi.o / hi.bv) - lo.o : 0;
            if (hi.s - lo.s >= 1) add(1, nm(lo.u) + ' ขายเบเกอรี่และสินค้าอื่นได้น้อยกว่า', '+' + S.fmt(add1) + ' บาท/เดือน', 'สัดส่วนนอกเครื่องดื่ม ' + nm(lo.u) + ' ' + p1(lo.s) + ' · ' + nm(hi.u) + ' ' + p1(hi.s) + ' (' + FM.w.label + ') — ตัวเลขคือยอดขายที่เพิ่มหากทำได้เท่ากัน ไม่ใช่กำไร', 'ทดลองเสนอขายคู่ที่เคาน์เตอร์ และเทียบชนิดเบเกอรี่ที่วางขายของสองสาขา'); }
        }
        if (T) { var ms = tg.slice().sort(function (z, q) { return (z.v - z.t) - (q.v - q.t); }); if (TV < T) add(-1, 'ยังไม่ถึงเป้า ' + O.label, '−' + S.fmt(T - TV) + ' บาท', ms.map(function (z) { return nm(z.u) + ' ' + S.fmt(z.v / z.t * 100, 0) + '% (' + S.diffTxt(z.v, z.t).replace(/ \(.*$/, '') + ')'; }).join(' · ') + ' · รวม VAT', 'แตกส่วนที่ขาดเป็นยอดต่อวัน แล้วเลือกช่องทางที่จะเพิ่ม โดยดูจากตารางช่องทางด้านล่าง'); }

        /* ---------- ช่องทาง ---------- */
        var mode = st.azMode || 'baht', mx = Math.max.apply(null, mons.map(function (m) { return m.a.bv; }).concat([1])), top = pbNice(mx * 1.08);
        var bars = mons.map(function (m) { var t = m.a.bv, H = mode === 'pct' ? 100 : t / top * 100;
          return { lab: m.w.label, sub: m.part ? 'ถึง ' + (S.dayDate(S.MAXDAY).getUTCDate()) : '', wrap: 'height: ' + H.toFixed(2) + '%; opacity: ' + (m.part ? '.6' : '1'), v: mode === 'pct' ? '' : pbK(t),
            segs: AZ_CH.map(function (x, j) { var s = sh(m.a.ch[j], t) || 0; return { st: 'flex: 0 0 ' + Math.max(0, s).toFixed(2) + '%; background: ' + x[2], tip: m.w.label + ' · ' + x[0] + ' ' + S.fmt(m.a.ch[j]) + ' บาท (' + p1(s) + ')', t: s >= 9 ? S.fmt(s, 0) + '%' : '' }; }).reverse() }; });
        var chMax = Math.max.apply(null, A.ch.concat([1]));
        var chOne = AZ_CH.map(function (x, j) { return { j: j, name: x[0], v: A.ch[j], p: B ? B.ch[j] : null, col: x[2] }; }).map(function (x) { return { j: x.j, raw: x.v, name: x.name, v: S.mb(x.v), s: p1(sh(x.v, A.bv)), d: B ? (x.p ? S.pct(x.v, x.p) : 'ไม่มีฐาน') : '–', dSt: NUM + 'font-size: 13px; font-weight: 600; text-align: right; color: ' + (B && x.p ? dcol(x.v - x.p) : 'var(--muted)'), dot: 'width: 10px; height: 10px; border-radius: 50%; flex: none; background: ' + x.col, bar: 'height: 100%; border-radius: 999px; width: ' + (x.v / chMax * 100).toFixed(1) + '%; background: ' + x.col }; });
        var chl = AZ_GRP.map(function (g) { var v = g[1].reduce(function (s, j) { return s + A.ch[j]; }, 0), p = B ? g[1].reduce(function (s, j) { return s + B.ch[j]; }, 0) : 0; return { name: g[0], v: S.mb(v), s: p1(sh(v, A.bv)), d: p ? S.pct(v, p) : '–', dSt: NUM + 'font-size: 14px; font-weight: 600; text-align: right; color: ' + (p ? dcol(v - p) : 'var(--muted)'), rows: chOne.filter(function (x) { return g[1].indexOf(x.j) >= 0 && (x.raw || (B && B.ch[x.j])); }).sort(function (x, y) { return y.raw - x.raw; }) }; });
        var mbtn = function (k, l, sk, df) { sk = sk || 'azMode'; var on = (st[sk] || df || 'baht') === k; return { label: l, pressed: String(on), pick: function () { var o = {}; o[sk] = k; self.setState(o); }, st: 'min-height: 34px; padding: 0 14px; border-radius: 999px; font: inherit; font-size: 13px; cursor: pointer; border: 1px solid ' + (on ? 'var(--brand); background: var(--brand); color: var(--card)' : 'var(--line2); background: transparent; color: var(--ink)') }; };

        /* ---------- ยอดต่อวันรายเดือน แยกสาขา ---------- */
        var ser = us.map(function (u, k) { return { name: nm(u), color: colOf(us[k]), width: 3, dots: true, pts: mons.map(function (m, j) { var n = ndays(u, m.d0, m.d1); return n ? [j, m.by[u].t / n, nm(u) + ' ' + m.w.label + ': เฉลี่ย ' + S.fmt(m.by[u].t / n) + ' บาท/วัน (' + n + ' วัน)'] : null; }).filter(Boolean) }; });
        var ln = pbLine(mons.length, ser, mons.map(function (m, j) { return [j, m.w.label]; }), { split: true });
        ser.forEach(function (s, k) { s.pts.forEach(function (q) { var other = ser.length > 1 ? (ser[1 - k].pts.filter(function (z) { return z[0] === q[0]; })[0] || [0, 0])[1] : 0, below = ser.length > 1 && q[1] < other;
          ln.labs.push({ st: 'left: ' + ln.X(q[0]).toFixed(2) + '%; bottom: ' + ln.Y(q[1]).toFixed(2) + '%; font-weight: 700; color: ' + s.color + '; text-shadow: 0 0 3px var(--c-halo), 0 0 6px var(--c-halo)' + (below ? '; transform: translate(-50%, 24px)' : ''), v: S.fmt(q[1] / 1000, 1) + 'K' }); }); });

        /* ---------- วันในสัปดาห์ (ช่วงที่เลือก) ---------- */
        var DW = this.__dow(c.cur, us), dmx = pbNice(Math.max.apply(null, us.reduce(function (z, u) { return z.concat(DW[u]); }, [1])) * 1.12);
        var dow = AZ_DOW.map(function (d, w) { return { d: d, lst: w > 4 ? 'font-size: 13px; font-weight: 700; color: var(--num); text-align: center; flex: 1' : 'font-size: 13px; color: var(--muted); text-align: center; flex: 1', bars: us.map(function (u, k) { var v = DW[u][w]; return { v: v ? S.fmt(v / 1000, 1) : '', st: 'width: 100%; border-radius: 4px 4px 0 0; height: ' + (v / dmx * 100).toFixed(1) + '%; background: ' + colOf(us[k]) + (w > 4 ? '' : '; opacity: .72'), tip: nm(u) + ' ' + d + ' เฉลี่ย ' + S.fmt(v) + ' บาท/วัน' }; }) }; });
        var leg = us.map(function (u, k) { return { v: nm(u), st: 'display: inline-block; width: 12px; height: 12px; border-radius: 3px; background: ' + colOf(us[k]) }; });

        /* ---------- เทียบสาขา ---------- */
        var SP = S.data.station_pl || { rows: [], months: [] }, fm = SP.months[SP.months.length - 1], spr = function (u) { return SP.rows.filter(function (r) { return r.co === S.U[u].company && r.dept === S.U[u].dept_code && r.month === fm; })[0]; };
        var fmL = fm ? S.TH_M[+fm.slice(5) - 1] + ' ' + String(+fm.slice(0, 4) + 543).slice(2) : '', prelim = SP.flags && SP.flags[fm] ? ' · เบื้องต้น' : '';
        var bA = us.map(function (u) { return agg(c.cur, [u], c.a, c.b); }), bB = us.map(function (u) { return c.cp ? agg(c.cmp, [u], c.cp[0], c.cp[1]) : null; });
        var cellSt = function (col, bold) { return NUM + 'padding: 10px; border-bottom: 1px solid var(--line); text-align: right; font-size: 15px; font-weight: ' + (bold ? 600 : 500) + '; color: ' + (col || 'var(--ink)'); };
        var rowB = function (label, sub, f, col, bold) { return { label: label, sub: sub, cells: us.map(function (u, k) { var v = f(u, k); return { v: v, st: cellSt(col ? col(u, k) : null, bold) }; }) }; };
        var cmpT = [
          rowB('ยอดขาย', 'ช่วงที่เลือก · บาท', function (u, k) { return S.fmt(bA[k].t); }, function () { return 'var(--num)'; }, true),
          rowB('เทียบช่วงก่อน', '', function (u, k) { return bB[k] && bB[k].t ? S.pct(bA[k].t, bB[k].t) : 'N/A'; }, function (u, k) { return bB[k] && bB[k].t ? dcol(bA[k].t - bB[k].t) : 'var(--muted)'; }),
          rowB('ยอดเฉลี่ยต่อวัน', 'บาท', function (u, k) { return S.fmt(bA[k].pd); }),
          rowB('จ่ายด้วย QR และ e-Wallet', 'หน้าร้าน · % ของเครื่องดื่ม', function (u, k) { return p1(sh(bA[k].ch[0], bA[k].bv)); }),
          rowB('ผ่านเดลิเวอรี', '% ของเครื่องดื่ม', function (u, k) { return p1(sh(bA[k].del, bA[k].bv)); }),
          rowB('เบเกอรี่และสินค้าอื่น', '% ของยอดขาย', function (u, k) { return p1(sh(bA[k].oth, bA[k].t)); }),
          rowB('ทำได้เทียบเป้า', (O.label || '') + ' · รวม VAT', function (u) { var t = tg.filter(function (x) { return x.u === u; })[0]; return t ? S.fmt(t.v / t.t * 100, 0) + '%' : 'N/A'; }, function (u) { var t = tg.filter(function (x) { return x.u === u; })[0]; return t ? dcol(t.v - t.t) : 'var(--muted)'; }),
          rowB('อัตรากำไรขั้นต้น', 'ตามบัญชี ' + fmL + prelim, function (u) { var r = spr(u); return r && r.rev ? p1(r.gp / r.rev * 100) : 'N/A'; }),
          rowB('กำไรส่วนเกินของสาขา', 'ตามบัญชี ' + fmL + prelim + ' · บาท', function (u) { var r = spr(u); return r ? S.fmt(r.contrib) : 'N/A'; }, function (u) { var r = spr(u); return r ? dcol(r.contrib) : 'var(--muted)'; }, true)];
        /* เดือนที่กำไรส่วนเกินมากกว่ากำไรขั้นต้น = มีการกลับรายการค่าใช้จ่าย */
        var rev = {}; SP.rows.forEach(function (r) { us.forEach(function (u) { if (r.co === S.U[u].company && r.dept === S.U[u].dept_code && r.contrib > r.gp) rev[r.month] = 1; }); });
        var plNote = 'กำไรส่วนเกิน = รายได้ − ต้นทุน − ค่าใช้จ่ายที่ลงแผนกนี้ ยังไม่หักค่าเสื่อมและส่วนกลาง' + (Object.keys(rev).length ? ' · ⚠ ' + Object.keys(rev).sort().map(function (m) { return S.TH_M[+m.slice(5) - 1] + ' ' + String(+m.slice(0, 4) + 543).slice(2); }).join(', ') + ' มีการกลับรายการค่าใช้จ่าย กำไรเดือนนั้นจึงสูงกว่าปกติ ไม่ควรใช้เปรียบเทียบ' : '');

        /* กำไรขั้นต้นรายเดือนตามบัญชี (ไม่ใช้กำไรส่วนเกิน เพราะมีเดือนที่กลับรายการค่าใช้จ่าย) */
        var gm = SP.months.slice(-12), gs = us.map(function (u, k) { return { name: nm(u), color: colOf(us[k]), width: 3, dots: true, pts: gm.map(function (m, j) { var r = SP.rows.filter(function (x) { return x.co === S.U[u].company && x.dept === S.U[u].dept_code && x.month === m; })[0]; return r ? [j, r.gp, nm(u) + ' ' + S.TH_M[+m.slice(5) - 1] + ': ' + S.fmt(r.gp) + ' บาท (' + p1(sh(r.gp, r.rev)) + ' ของรายได้)'] : null; }).filter(Boolean) }; });
        var gp = pbLine(gm.length, gs, gm.map(function (m, j) { return [j, S.TH_M[+m.slice(5) - 1]]; }), { split: true });

        /* ---------- สินค้า ---------- */
        var cats = Object.keys(AZ_CATC).map(function (k) { return { k: k, v: A.cat[k] || 0, p: B ? B.cat[k] || 0 : null }; }).filter(function (x) { return x.v || x.p; });
        var catV = cats.map(function (x) { return { name: x.k, v: S.mb(x.v), s: p1(sh(x.v, A.t)), d: B && x.p ? S.pct(x.v, x.p) : '–', dSt: NUM + 'font-size: 13px; font-weight: 600; text-align: right; color: ' + (B && x.p ? dcol(x.v - x.p) : 'var(--muted)'), dot: 'width: 10px; height: 10px; border-radius: 50%; flex: none; background: ' + AZ_CATC[x.k], seg: 'height: 100%; width: ' + Math.max(0, sh(x.v, A.t) || 0).toFixed(2) + '%; background: ' + AZ_CATC[x.k] }; });
        var pm = {}, zero = 0, under = 0, underV = 0;
        c.cur.forEach(function (l) { if (bev(l) || l[11]) return; var o = pm[l[3]] = pm[l[3]] || { i: l[3], v: 0, q: 0, cv: 0, cc: 0, p: 0 }; o.v += l[7]; o.q += l[5]; if (l[8] > 0) { o.cv += l[7]; o.cc += l[8]; } if (Math.abs(l[7]) < 0.005) zero++; else if (l[8] > l[7]) { under++; underV += l[8] - l[7]; } });
        c.cmp.forEach(function (l) { if (!bev(l) && !l[11] && pm[l[3]]) pm[l[3]].p += l[7]; });
        var pl = Object.keys(pm).map(function (k) { return pm[k]; }).sort(function (x, y) { return y.v - x.v; }), pMax = pl.length ? pl[0].v : 1;
        var gpOf = function (o) { return o.cv > 0 && o.cc > 0 ? (1 - o.cc / o.cv) * 100 : null; };
        var prods = pl.slice(0, 10).map(function (o, k) { var g = gpOf(o); return { n: k + 1, name: P[o.i].name.replace(/^A\d+_/, '').replace(/\s*\([^)]*\)\s*$/, ''), cat: azCat(P[o.i]), q: S.fmt(o.q), v: S.fmt(o.v), bar: 'height: 100%; border-radius: 999px; background: ' + AZ_CATC[azCat(P[o.i])] + '; width: ' + (o.v / pMax * 100).toFixed(1) + '%', d: B ? (!(o.p > 0) ? 'ใหม่' : o.v / o.p > 4 ? 'ฐานต่ำ' : S.pct(o.v, o.p)) : '–', dSt: cellSt(B && o.p > 0 && o.v / o.p <= 4 ? dcol(o.v - o.p) : 'var(--muted)'), g: g == null ? 'N/A' : p1(g), gSt: cellSt(g == null ? 'var(--muted)' : g < 20 ? DOWN : 'var(--ink)') }; });
        var gv = pl.reduce(function (s, o) { return s + o.cv; }, 0), gc = pl.reduce(function (s, o) { return s + o.cc; }, 0);
        var prodNote = 'กำไรขั้นต้นเฉลี่ยของสินค้ากลุ่มนี้ ' + (gv ? p1((1 - gc / gv) * 100) : 'N/A') + ' (ต้นทุนในใบขาย) · ให้ฟรีหรือราคา 0 บาท ' + zero + ' รายการ · ขายต่ำกว่าต้นทุนที่บันทึก ' + under + ' รายการ รวม ' + S.fmt(underV) + ' บาท — เป็นได้ทั้งโปรโมชันและต้นทุนที่บันทึกคลาดเคลื่อน';

        /* ---------- ปุ่มตาราง ---------- */
        var TBL = st.pbTbl || {}, thL = 'padding: 8px 10px; border-bottom: 2px solid var(--line2); font-size: 13px; color: var(--muted); text-align: left; font-weight: 600; white-space: nowrap', thR = thL.replace('text-align: left', 'text-align: right');
        var tdL = 'padding: 8px 10px; border-bottom: 1px solid var(--line); color: var(--ink); white-space: nowrap', tdR = tdL + "; text-align: right; font-family: 'Outfit', sans-serif";
        var mk = function (key, name, cols, rows) { var on = !!TBL[key]; return { on: on, pressed: String(on), lbl: on ? 'ซ่อนตาราง' : 'ตาราง', st: 'min-height: 34px; padding: 0 14px; border-radius: 999px; font: inherit; font-size: 13px; cursor: pointer; border: 1px solid ' + (on ? 'var(--brand); background: var(--brand); color: var(--card)' : 'var(--line2); background: transparent; color: var(--ink)'),
          toggle: function () { var t = Object.assign({}, st.pbTbl || {}); t[key] = !on; self.setState({ pbTbl: t }); }, csv: function () { S.csv('STAR_Cafe_Amazon_' + name + '.csv', cols, rows.map(function (r) { return r.map(function (v) { return typeof v === 'number' ? +v.toFixed(2) : v; }); })); },
          cols: cols.map(function (h, j) { return { h: h, st: j ? thR : thL }; }), rows: rows.map(function (r) { return { cells: r.map(function (v, j) { return { v: typeof v === 'number' ? S.fmt(v) : v, st: j ? tdR : tdL }; }) }; }) }; };
        var tb = { azch: mk('azch', 'ช่องทางรายเดือน', ['เดือน'].concat(AZ_CH.map(function (x) { return x[0]; }), ['รวมเครื่องดื่ม']), mons.map(function (m) { return [m.w.label + (m.part ? ' (ยังไม่จบเดือน)' : '')].concat(m.a.ch, [m.a.bv]); })),
          azpd: mk('azpd', 'ยอดต่อวันรายเดือน', ['เดือน'].concat(us.map(nm)), mons.map(function (m) { return [m.w.label].concat(us.map(function (u) { var n = ndays(u, m.d0, m.d1); return n ? m.by[u].t / n : '–'; })); })),
          azdw: mk('azdw', 'วันในสัปดาห์', ['วัน'].concat(us.map(nm)), AZ_DOW.map(function (d, w) { return [d].concat(us.map(function (u) { return DW[u][w]; })); })) };
        var po = this.__pos(us, c.a, c.b, mk, mbtn, colOf); Object.assign(tb, po.tb || {});
        var need = (po.on ? [] : [['เมนูไหนขายดี และขายกี่แก้ว', 'Sale Mix Report By Hour (Sales) จาก POS ของ OR'], ['ช่วงเวลาไหนลูกค้าเยอะ', 'Sale Mix Report By Hour (Sales) จาก POS ของ OR'], ['ลูกค้าซื้อต่อบิลเท่าไร', 'รายงานตามประเภทการขาย แบบแสดงรายบิล']])
          .concat(po.on && po.miss.length ? [['เมนูและช่วงเวลาขายของ' + po.miss.map(nm).join(', '), 'ไฟล์ Export ชุดเดียวกันจาก POS ของสาขานี้']] : [], po.on && po.noBill.length ? [['ลูกค้า' + po.noBill.map(nm).join(', ') + ' ซื้อต่อบิลเท่าไร', 'รายงานตามประเภทการขาย แบบแสดงรายบิล']] : [], po.on && po.trend.noHr.length ? [['ช่วงเวลาขายของ' + po.trend.noHr.join(', '), 'Sale Mix Report By Hour (Sales) ของเดือนนี้']] : [], po.on && po.trend.need.length ? [['แนวโน้มรายเดือนและเมนูที่ขายดีขึ้นหรือแย่ลงของ' + po.trend.need.map(nm).join(', '), 'ไฟล์ Export ชุดเดียวกันของเดือนก่อนหน้า']] : [],
            po.on && !po.noCost.length ? [] : [[po.on && po.pf.on ? 'กำไรต่อแก้วและกำไรแยกช่องทางของ' + po.noCost.map(nm).join(', ') : 'เมนูและช่องทางไหนกำไรดีที่สุด', 'รายงานต้นทุนตามสินค้า จาก POS ของ OR (เมนูรายงานต้นทุนกำไร)']]).map(function (x) { return { q: x[0], n: x[1] }; });

        return Object.assign(th, { pt: stamp(' · Café Amazon'), pb: { tb: tb }, az: { empty: !c.cur.length, some: !!c.cur.length, sub: 'ช่องทางขาย จังหวะการขาย และกำไรของร้าน Café Amazon ในสถานี · ' + us.map(nm).join(' · '), kpis: kpis, ins: ins, insSub: 'คำนวณจากเดือนที่จบแล้ว' + (FM ? 'ถึง ' + FM.w.label : '') + ' · ไม่เปลี่ยนตามช่วงเวลา แต่เปลี่ยนตามสาขาที่เลือก',
          bars: bars, chl: chl, chLeg: AZ_GRP.map(function (g) { return { name: g[0], items: g[1].map(function (j) { return { v: AZ_CH[j][0], st: 'display: inline-block; width: 12px; height: 12px; border-radius: 3px; background: ' + AZ_CH[j][2] }; }) }; }), modes: [mbtn('baht', 'บาท'), mbtn('pct', 'สัดส่วน %')], label: S.rangeLabel(c.a, c.b), cmp: c.cp ? 'เทียบ ' + S.rangeLabel(c.cp[0], c.cp[1]) : 'ไม่มีช่วงเปรียบเทียบ',
          ln: ln, gp: gp, dow: dow, leg: leg, heads: us.map(function (u) { return { v: nm(u) }; }), cmpT: cmpT, plNote: plNote, cats: catV, prods: prods, prodNote: prodNote, need: need, hasNeed: need.length > 0, bevNote: po.on ? 'เครื่องดื่มเป็นยอดรวมตามบัญชี เมนูดูในส่วนเครื่อง POS ด้านบน' : 'เครื่องดื่มเป็นยอดรวม ไม่แยกเมนู' }, po: po });
      }
      /* ยอดเฉลี่ยต่อวันของแต่ละวันในสัปดาห์ (จ.–อา.) นับเฉพาะวันที่มีเอกสาร */
      __dow(rows, us) {
        var d = {}, o = {}; us.forEach(function (u) { d[u] = {}; });
        rows.forEach(function (l) { if (d[l[2]]) d[l[2]][l[0]] = (d[l[2]][l[0]] || 0) + l[7]; });
        us.forEach(function (u) { var s = [0, 0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0, 0]; Object.keys(d[u]).forEach(function (k) { var w = (S.dayDate(+k).getUTCDay() + 6) % 7; s[w] += d[u][k]; n[w]++; }); o[u] = s.map(function (v, i) { return n[i] ? v / n[i] : 0; }); });
        return o;
      }
    };
  };

  return { 'CafeAmazon.dc.html': Amazon, 'Main.dc.html': Main, 'Products.dc.html': Products, 'Stations.dc.html': Stations, 'Wholesale.dc.html': Wholesale, 'PTBusinessIntelligence.dc.html': PTBI, 'Finance.dc.html': Fin, 'Profit.dc.html': Profit, 'Cash.dc.html': Cash, 'Ops.dc.html': Ops, 'Strategy.dc.html': Strategy, 'Project.dc.html': Project, 'Maint.dc.html': Maint, 'Issues.dc.html': Issues };
})();
