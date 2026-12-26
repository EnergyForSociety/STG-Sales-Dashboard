// ทดสอบเว็บ static ที่เข้ารหัสแล้ว (รวมหน้า PT Business Intelligence): หน้า login, ไม่มีข้อมูลจริงในไฟล์ที่ขึ้น Git, ถอดรหัสแล้วทุกหน้าแสดงผล,
// เมนู 7 หมวดตามกรอบผู้บริหาร, ตัวกรองใช้ร่วมกันทุกหน้า, ธีมสามโหมด, กฎหน่วย/VAT และ key ข้ามบริษัทไม่ชน
// ใช้: node scripts/site_test.js <site_dir> <test_key_file> [screenshot_dir]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const [site, keyFile, shots] = process.argv.slice(2);
if (!site || !keyFile) { console.error('ใช้: node scripts/site_test.js <site_dir> <test_key_file> [screenshot_dir]'); process.exit(2); }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(site, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });

let pass = 0; const fails = [];
const ok = (cond, name, detail) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fails.push(name + (detail ? ' — ' + detail : '')); console.log('  ✗ ' + name + (detail ? ' — ' + detail : '')); } };
const PAGES = ['Main', 'Products', 'Stations', 'Wholesale', 'PTBusinessIntelligence', 'CafeAmazon', 'Finance', 'Profit', 'Cash', 'Project', 'Strategy', 'Ops', 'Maint', 'Issues'];
const GROUPS = ['Executive', 'การขาย', 'การเงิน', 'โครงการ', 'กลยุทธ์', 'ปฏิบัติการ', 'สถานะข้อมูล'];

srv.listen(8099, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));

  // 1) ไฟล์ที่ขึ้นเว็บต้องไม่มีข้อมูลจริงแบบอ่านได้ และไม่มีความลับ
  const files = fs.readdirSync(site).filter(f => /\.(js|html|css)$/.test(f));
  const leaks = [];
  for (const f of files) {
    const t = fs.readFileSync(path.join(site, f), 'utf8');
    if (f === 'data.enc.js') { if (/ลิ้มบางปะหัน|AR00C|สตาร์ ?แก๊ส|ผู้แจ้งซ่อม/.test(t)) leaks.push(f + ': พบข้อความไทยที่อ่านได้ในไฟล์เข้ารหัส'); continue; }
    if (/ลิ้มบางปะหัน|AR00C-|IV26\d{8}|78\.83 ล้าน|PO26\d{8}|app\.clickup\.com\/t\/[a-z0-9]{6,}|ปรับปรุงสาขาบางบาล/.test(t)) leaks.push(f + ': พบข้อมูลจริง');
    if (/(client_secret|BEGIN [A-Z ]*PRIVATE KEY|passkey\s*[:=]\s*['"][^'"]{8,})/i.test(t)) leaks.push(f + ': พบความลับ');
  }
  ok(leaks.length === 0, 'ไฟล์ที่ขึ้น GitHub Pages ไม่มีข้อมูลจริงหรือความลับแบบอ่านได้', leaks.join(' · '));

  // 2) หน้า login
  await p.goto('http://localhost:8099/'); await p.waitForTimeout(1200);
  const lock = await p.evaluate(() => ({ lock: !document.getElementById('lock').hidden, dash: document.getElementById('dash-root').hidden, robots: !!document.querySelector('meta[name=robots]') }));
  ok(lock.lock && lock.dash, 'ยังไม่ login: แสดงหน้าเข้าสู่ระบบ ไม่แสดง Dashboard');
  ok(lock.robots, 'มี meta robots กันการเก็บดัชนี');
  if (shots) await p.screenshot({ path: path.join(shots, 'site_login.png') });

  // 3) กุญแจผิดต้องถอดรหัสไม่ได้
  const bad = await p.evaluate(async () => { try { const k = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)), 'AES-GCM', false, ['decrypt']);
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Uint8Array.from(atob(DASH_ENC.i), c => c.charCodeAt(0)) }, k, Uint8Array.from(atob(DASH_ENC.c), c => c.charCodeAt(0))); return 'decrypted'; } catch (e) { return e.name; } });
  ok(bad === 'OperationError', 'กุญแจผิดถอดรหัสไม่ได้ (AES-GCM ตรวจความถูกต้อง)', bad);

  // 4) ถอดรหัสด้วยกุญแจทดสอบแล้วแสดงผล
  const key = fs.readFileSync(keyFile, 'utf8').trim();
  const info = await p.evaluate(async (k) => { const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(DASH_ENC.i) }, key, b64(DASH_ENC.c));
    const bundle = JSON.parse(new TextDecoder().decode(plain));
    document.getElementById('lock').hidden = true; document.getElementById('dash-root').hidden = false; DASHApp.start(bundle);
    await new Promise(r => setTimeout(r, 2000));
    const M = bundle.ds.model, U = M.units;
    const ids = new Set(M.lines.map(l => M.meta.companies[l[1]].code + '|' + l[12]));
    return { pages: Object.keys(bundle.ds.pages.pages), datasets: Object.keys(bundle.ds),
      lineKeyUnique: ids.size === M.lines.length, lines: M.lines.length,
      stations: new Set(U.map(u => u.company + '|' + u.station_id)).size, units: U.length,
      prodKeyHasCo: M.products.every(x => !!x.co), lpgFactor: (bundle.ds.lpg && bundle.ds.lpg.rows[0] || {}).factor }; }, key);
  ok(info.pages.length === PAGES.length, 'bundle มีครบ ' + PAGES.length + ' หน้า', info.pages.length + ' หน้า');
  ok(info.datasets.includes('ptbi'), 'bundle มีชุดข้อมูล ptbi (Power BI) แยกจากชุดข้อมูล TRCloud', info.datasets.join(','));
  ok(info.lineKeyUnique, 'key ข้ามบริษัทไม่ชน: บริษัท+item_id ไม่ซ้ำทั้ง ' + info.lines + ' บรรทัด');
  ok(info.stations < info.units, 'สถานีหลายธุรกิจไม่ถูกนับเป็นสถานีใหม่', info.stations + ' สถานี · ' + info.units + ' หน่วยธุรกิจ');
  ok(info.prodKeyHasCo, 'รหัสสินค้ามี company code ร่วมใน key เสมอ');
  ok(info.lpgFactor > 0, 'มีค่าแปลงหน่วย LPG พร้อมวันที่มีผล (config/lpg_factor.csv)', String(info.lpgFactor));

  // 5) ทุกหน้าแสดงผลได้ ไม่มี NaN/undefined และเมนู 7 หมวดครบ
  for (const f of PAGES) {
    await p.evaluate(h => { location.hash = '#/' + h; }, f); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const t = document.getElementById('dc-root').innerText;
      return { len: t.length, bad: /NaN|undefined|Infinity/.test(t), groups: [...document.querySelectorAll('#dc-root nav > div:first-child a')].map(a => a.textContent.trim()) }; });
    ok(r.len > 900 && !r.bad, 'หน้า ' + f + ' แสดงผลได้ ไม่มี NaN/undefined', r.len + ' ตัวอักษร' + (r.bad ? ' · พบ NaN' : ''));
    if (f === 'Main') ok(GROUPS.every((g, i) => r.groups[i] === g), 'เมนูหลัก 7 หมวดตามกรอบผู้บริหาร', r.groups.join(' / '));
  }

  // 6) หน้าที่ยังไม่มีข้อมูลต้องบอกตรง ๆ ไม่แสดงศูนย์
  await p.evaluate(() => { location.hash = '#/Project'; }); await p.waitForTimeout(700);
  const proj = await p.evaluate(() => document.getElementById('dc-root').innerText);
  ok(/ClickUp ดึง/.test(proj) && /TRCloud \(เอกสารจัดซื้อ\) STG/.test(proj) && /TWP \d/.test(proj), 'หน้าโครงการแสดงวันที่ดึง ClickUp และวันที่ข้อมูล TRCloud แยกตามบริษัท');
  ok(/โครงการยืนยันแล้ว[\s\S]{0,40}โครงการ/.test(proj) && /งานเกินกำหนด[\s\S]{0,40}งาน/.test(proj), 'KPI หน้าโครงการระบุหน่วย "โครงการ" / "งาน"');
  ok(!/POS PT|API SYSTEM|Star Schema/.test(proj) && /POS SYSTEM\s*56 งาน/.test(proj), 'งาน IT (POS SYSTEM, Questionnaire, EDC) ถูกตัดออกและแสดงเหตุผลในส่วนความครอบคลุม');
  await p.click('section[aria-label="ทะเบียนโครงการ"] tbody tr'); await p.waitForTimeout(400);
  const pjd = await p.evaluate(() => (document.querySelector('section[aria-label="รายละเอียดโครงการ"]') || {}).innerText || '');
  ok(/Resource Utilization\s*ข้อมูลไม่พอ/.test(pjd) && /ยอดบันทึกบัญชี AP/.test(pjd), 'รายละเอียดโครงการแยกฐานเงิน และ Resource Utilization = ข้อมูลไม่พอ');
  const pjPick = async (i, v) => { const el = (await p.$$('#dc-root select'))[i]; await el.selectOption(v); await p.waitForTimeout(400); };
  await pjPick(2, ''); await pjPick(0, 'STP');
  const stpRows = await p.evaluate(() => [...document.querySelectorAll('section[aria-label="ทะเบียนโครงการ"] tbody tr')].map(r => r.cells[1].innerText.split('\n')[0]));
  ok(stpRows.length > 0 && stpRows.every(c => /STP/.test(c)), 'ตัวกรองบริษัท STP แสดงเฉพาะรายการของ STP', stpRows.join(','));
  await pjPick(0, ''); await pjPick(2, 'โครงการ');
  await p.evaluate(() => { location.hash = '#/Strategy'; }); await p.waitForTimeout(700);
  const strat = await p.evaluate(() => document.getElementById('dc-root').innerText);
  ok(/Customer Lifetime Value \(CLV\)[\s\S]{0,40}ไม่คำนวณ/.test(strat), 'หน้ากลยุทธ์ระบุว่าไม่คำนวณ CLV พร้อมเหตุผล');
  ok(/เทียบเท่าลิตร/.test(strat), 'หน้ากลยุทธ์แสดงปริมาณ LPG เทียบเท่าลิตรพร้อม factor ที่ใช้');
  const bio = await p.evaluate(async () => { const S = STAR, q = l => 'section[aria-label="' + l + '"]', root = document.querySelector(q('กลยุทธ์ B20 และ E20')); if (!root) return {}; const t = () => root.isConnected ? root.innerText : document.querySelector(q('กลยุทธ์ B20 และ E20')).innerText, pol = document.querySelector(q('นโยบายรัฐเรื่อง B20 และ E20'));
    const r = { links: [...pol.querySelectorAll('a')].every(a => /^https:\/\//.test(a.href) && a.rel.includes('noopener')) && pol.querySelectorAll('a').length === S.data.biofuel.items.length + 2, checked: /ตรวจนโยบายล่าสุด/.test(t()), rows: document.querySelectorAll(q('แผน B20 และ E20 รายสาขา') + ' tbody tr').length };
    const kpi = t().split('เรื่องที่ควรทำ')[0]; S.S.preset = 'm2026-08'; S.fire(); await new Promise(z => setTimeout(z, 900)); r.fixed = t().split('เรื่องที่ควรทำ')[0] === kpi; S.S.preset = 'lastmonth'; S.fire(); return r; });
  ok(bio.links && bio.checked && bio.rows > 0, 'กลยุทธ์ B20/E20: นโยบายทุกข้อมีลิงก์แหล่งข่าวและวันที่ตรวจ', JSON.stringify(bio));
  ok(bio.fixed, 'กลยุทธ์ B20/E20: ตัวเลขใช้เดือนที่จบแล้ว ไม่เปลี่ยนตามตัวกรองช่วงเวลา');
  await p.evaluate(() => { location.hash = '#/Maint'; }); await p.waitForTimeout(900);
  const mt = await p.evaluate(() => document.getElementById('dc-root').innerText);
  ok(/ใบงานค้างอยู่/.test(mt) && /เกิน SLA/.test(mt), 'หน้าซ่อมบำรุงแสดงใบงานค้างและงานเกิน SLA จากระบบ Factorium');
  ok(/ไม่คำนวณ Resource Utilization/.test(mt), 'หน้าซ่อมบำรุงระบุว่าไม่คำนวณ Resource Utilization จากจำนวนใบงาน');

  // 6.5) ตัวกรองช่วงวันที่ของหน้าปฏิบัติการ: คิดยอดใหม่จากยอดรายวันจริง ไม่ใช่เฉลี่ยเอง
  await p.evaluate(() => { location.hash = '#/Ops'; }); await p.waitForTimeout(900);
  const opsDay = await p.evaluate(async () => {
    const d = [...document.querySelectorAll('#dc-root input[type=date]')];
    if (d.length !== 2) return { err: 'ไม่พบช่อง ตั้งแต่/ถึง บนหน้า Operation' };
    const lim = { min: d[0].min, max: d[0].max };
    const rows = window.STAR.data.ops.branches.filter(b => (b.daily || []).length);
    const b0 = rows[0], expect = b0.daily.slice(0, 3).reduce((a, c) => a + c, 0);
    const S = window.STAR; S.S.opsFrom = S.dayOf(lim.min); S.S.opsTo = S.dayOf(lim.min) + 2;
    const out = window.STAR_OPS_DAYS({ rows: [['x', b0.name, b0.co, b0.kind, b0.unit, b0.target, b0.mtd, b0.days,
      0, 0, 0, 0, 0.1, 0.2, 'TRCloud', false, b0.daily, b0.tAmt, 0, b0.tgtDay]] }).rows[0];
    return { lim, got: out[6], expect, days: out[7], mom: out[12], yoy: out[13], partial: window.STAR_OPS_PARTIAL };
  });
  ok(!opsDay.err && opsDay.got === opsDay.expect && opsDay.days === 3 && opsDay.mom === null && opsDay.yoy === null && opsDay.partial === true,
    'หน้าปฏิบัติการกรองช่วงวันได้ และคิดยอดจากยอดรายวันจริง (MoM/YoY ตัดออกเมื่อเลือกบางช่วง)', opsDay.err || JSON.stringify(opsDay));

  // 6.6) ตัวกรองช่วงวันที่ของหน้าซ่อมบำรุง: ขอบเขตตรงกับช่วงวันในไฟล์ Factorium
  await p.evaluate(() => { location.hash = '#/Maint'; }); await p.waitForTimeout(900);
  const mtDay = await p.evaluate(() => {
    const d = [...document.querySelectorAll('#dc-root input[type=date]')], D = window.STAR.data.maint;
    if (d.length !== 2) return { err: 'ไม่พบช่อง ตั้งแต่/ถึง บนหน้าซ่อมบำรุง' };
    return { min: d[0].min, max: d[1].max, from: D.from, to: D.to };
  });
  ok(!mtDay.err && mtDay.min === mtDay.from && mtDay.max === mtDay.to,
    'หน้าซ่อมบำรุงกรองช่วงวันได้ ภายในช่วงวันที่ไฟล์ Factorium ครอบคลุม', mtDay.err || JSON.stringify(mtDay));


  // 6.7) PT Business Intelligence: เมนูย่อยใต้การขาย · รวมแบบถ่วงน้ำหนัก · ไม่บวกต่างประเภท · ไม่มีชื่อ/เลขบัตรสมาชิก · drill-down
  await p.evaluate(() => { location.hash = '#/PTBusinessIntelligence'; }); await p.waitForTimeout(1200);
  const pbPick = async (i, v) => { const el = (await p.$$('#dc-root select'))[i]; await el.selectOption(v); await p.waitForTimeout(500); };
  await p.waitForTimeout(900);
  const pbF = await p.evaluate(() => {
    const sec = document.querySelector('#dc-root section[aria-label="ตัวกรอง"]');
    return { chips: [...sec.querySelectorAll('[role="group"][aria-label="บริษัท"] button')].map(b => b.textContent.trim()), dates: sec.querySelectorAll('input[type="date"]').length,
      period: sec.querySelector('select').value, sel: sec.querySelectorAll('select').length, note: sec.innerText, t: document.getElementById('dc-root').innerText };
  });
  const pbAll = await p.evaluate(() => { const D = window.STAR.data.ptbi; let g = 0;
    D.branches.filter(x => x.ok).forEach(x => x.monthly.forEach(m => { if (m[1] == null) return; if (m[0] === x.complete.slice(0, 7)) x.daily.forEach(r => { if (r[0].slice(0, 7) === m[0] && r[0] <= x.complete) g += r[1]; }); else if (m[0] < x.complete.slice(0, 7)) g += m[1]; })); return g; });
  const allTxt = (pbF.t.match(/ยอดขายก่อนส่วนลด\s*([\d.,]+)\s*ล้านบาท/) || [])[1];
  ok(pbF.chips.join(',') === 'STG,STP' && pbF.sel === 5 && pbF.period === 'all' && /ช่วงที่เลือก .* เดือน.*เทียบช่วงก่อนหน้า/.test(pbF.note) && allTxt && Math.abs(parseFloat(allTxt.replace(/,/g, '')) - pbAll / 1e6) < 0.006,
    'ตัวกรอง PT BI: ช่วงเวลา · ตั้งแต่เดือน/ถึงเดือน · ชิป STG/STP · ไม่เลือกช่วง = ยอดทุกเดือนที่มีข้อมูล', allTxt + ' vs ' + (pbAll / 1e6).toFixed(2));
  await pbPick(0, 'mtd');
  const pb = await p.evaluate(() => {
    const root = document.getElementById('dc-root'), t = root.innerText, D = window.STAR.data.ptbi;
    const subs = [...root.querySelectorAll('nav [aria-label="หน้าย่อย"] a')].map(a => a.textContent.trim());
    const cur = [...root.querySelectorAll('nav a[aria-current="page"]')].map(a => a.textContent.trim());
    const asof = D.meta.asof, ym = asof.slice(0, 7);
    let g = 0, b = 0, mt = 0;
    D.branches.filter(x => x.ok).forEach(x => x.daily.forEach(r => { if (r[0].slice(0, 7) === ym && r[0] <= x.complete) { g += r[1]; b += r[4]; mt += r[5] || 0; } }));
    const hasCard = D.branches.some(x => JSON.stringify(x).match(/CARD_NO|CUSTOMER_NAME|\b\d{16}\b/));
    return { subs, cur, t, g, b, mt, n: D.branches.length, ok: D.meta.models_ok, hasCard, rows: root.querySelectorAll('section[aria-label="B · จัดอันดับสาขา"] tbody tr').length };
  });
  ok(pb.subs.join('|') === 'ธุรกิจและสินค้า|บริษัทและสถานี|ลูกค้าค้าส่ง|PT Business Intelligence|Café Amazon' && pb.cur.includes('การขาย') && pb.cur.includes('PT Business Intelligence'),
    'PT Business Intelligence และ Café Amazon เป็นเมนูย่อยใต้หมวดการขาย (ไม่เพิ่มเมนูหลัก)', pb.subs.join(' / '));
  const mtxt = (pb.t.match(/ยอดขายก่อนส่วนลด\s*([\d.,]+)\s*ล้านบาท/) || [])[1];
  ok(mtxt && Math.abs(parseFloat(mtxt) - pb.g / 1e6) < 0.006, 'ยอดรวมกลุ่ม = ผลรวมยอดรายวันทุกสาขาถึงวันที่ข้อมูลครบ', mtxt + ' vs ' + (pb.g / 1e6).toFixed(2));
  const pen = (pb.t.match(/สัดส่วนรายการสมาชิก\s*([\d.]+)%/) || [])[1];
  ok(pen && Math.abs(parseFloat(pen) - pb.mt / pb.b * 100) < 0.06, 'สัดส่วนสมาชิกของกลุ่ม = Σรายการสมาชิก ÷ Σบิล (ไม่เฉลี่ย % ข้ามสาขา)', pen + ' vs ' + (pb.mt / pb.b * 100).toFixed(1));
  ok(/ปริมาณ LPG[\s\S]{0,40}ล\./.test(pb.t) && /ปริมาณน้ำมัน[\s\S]{0,40}ล\./.test(pb.t) && !/ปริมาณรวม/.test(pb.t), 'ปริมาณ LPG และน้ำมันแสดงแยกกัน ไม่บวกรวม');
  ok(/บัตร Active\s*รายสาขา/.test(pb.t) && !pb.hasCard, 'ไม่รวมบัตรสมาชิกข้ามสาขา และไม่มีเลขบัตร/ชื่อสมาชิกในชุดข้อมูล');
  ok(/สถานะข้อมูล Power BI/.test(pb.t) && new RegExp('Semantic Model ที่ดึงสำเร็จ\\s*' + pb.ok + '/' + pb.n).test(pb.t) && /วันที่ข้อมูลครบวันล่าสุด/.test(pb.t), 'แสดงแหล่งข้อมูล วันที่ข้อมูล เวลาดึง และจำนวน Model ที่ดึงสำเร็จ/ไม่สำเร็จ');
  ok(pb.rows === pb.n, 'ตารางจัดอันดับแสดงทุกสาขา (รวมสาขาที่ไม่มีข้อมูลพร้อมเหตุผล)', pb.rows + '/' + pb.n);
  await p.click('section[aria-label="B · จัดอันดับสาขา"] tbody tr button'); await p.waitForTimeout(700);
  const pb1 = await p.evaluate(() => ({ br: window.STAR.S.pbBr, rows: document.querySelectorAll('section[aria-label="B · จัดอันดับสาขา"] tbody tr').length, t: document.getElementById('dc-root').innerText }));
  ok(pb1.br && pb1.rows === 1 && !/NaN|undefined|Infinity/.test(pb1.t), 'คลิกชื่อสาขาแล้วทั้งหน้าแสดงเฉพาะสาขานั้น', pb1.br + ' · ' + pb1.rows + ' แถว');
  await pbPick(4, ''); await pbPick(3, 'OIL');
  const pb2 = await p.evaluate(() => ({ t: document.getElementById('dc-root').innerText, types: [...document.querySelectorAll('section[aria-label="B · จัดอันดับสาขา"] tbody tr')].map(r => r.cells[0].innerText.split('\n')[1]) }));
  ok(pb2.types.length > 0 && pb2.types.every(x => /น้ำมัน/.test(x)) && /ปริมาณ LPG[^\d]{0,40}N\/A/.test(pb2.t), 'ตัวกรองประเภทธุรกิจ = น้ำมัน แสดงเฉพาะสถานีน้ำมัน และ LPG เป็น N/A (ไม่ใช่ 0)', pb2.types.join(','));
  const months = await p.evaluate(() => [...document.querySelectorAll('#dc-root select')][1].options.length);
  await pbPick(3, ''); await pbPick(0, 'last');
  const pb3 = await p.evaluate(() => document.getElementById('dc-root').innerText);
  ok(months > 1 && /ทำได้ตามเป้า/.test(pb3) && /เดือนจบแล้ว = ยอดจริง/.test(pb3) && !/NaN|undefined|Infinity/.test(pb3), 'เลือกเดือนที่จบแล้ว: แสดง % ทำได้ตามเป้า (ไม่ใช้ Pace)', months + ' เดือนให้เลือก');
  // เลือกช่วงหลายเดือน (เช่น Low Season พ.ค.–ต.ค.) = รวมยอดรายเดือนของช่วงนั้น
  await pbPick(1, '2026-05'); await pbPick(2, '2026-10');
  const pb4 = await p.evaluate(() => { const D = window.STAR.data.ptbi; let g = 0;
    D.branches.filter(x => x.ok).forEach(x => x.monthly.forEach(m => { if (m[1] != null && m[0] >= '2026-05' && m[0] <= '2026-10') g += m[1]; }));
    const t = document.getElementById('dc-root').innerText; return { g, t, rows: document.querySelectorAll('section[aria-label="B · จัดอันดับสาขา"] tbody tr').length }; });
  const rTxt = (pb4.t.match(/ยอดขายก่อนส่วนลด\s*([\d.,]+)\s*ล้านบาท/) || [])[1];
  ok(/พ\.ค\. 69 – ต\.ค\. 69/.test(pb4.t) && rTxt && Math.abs(parseFloat(rTxt.replace(/,/g, '')) - pb4.g / 1e6) < 0.006 && /เทียบช่วงก่อนหน้า/.test(pb4.t) && !/NaN|undefined|Infinity/.test(pb4.t),
    'เลือกช่วงเดือน พ.ค.–ต.ค. 69 แล้วยอดรวม = ผลรวมรายเดือนของช่วง และเทียบช่วงก่อนหน้าได้', rTxt + ' vs ' + (pb4.g / 1e6).toFixed(2));
  await pbPick(1, '2025-12'); await pbPick(2, '2026-01');
  const pb4b = await p.evaluate(() => document.getElementById('dc-root').innerText);
  ok(/ธ\.ค\. 68 – ม\.ค\. 69/.test(pb4b) && !/NaN|undefined|Infinity/.test(pb4b), 'เลือกช่วงข้ามปี ธ.ค. 68 – ม.ค. 69 ได้', '');
  // ปุ่ม "ตาราง" ของกราฟ: แสดงข้อมูลเดียวกับกราฟเป็นตาราง
  const tbBtns = await p.$$('section[aria-label="C · แนวโน้มรายเดือน"] button');
  await tbBtns[tbBtns.length - 1].click(); await p.waitForTimeout(600);
  const pbT = await p.evaluate(() => { const sec = document.querySelector('section[aria-label="C · แนวโน้มรายเดือน"]');
    const bars = sec.querySelectorAll('div[title]').length, rows = sec.querySelectorAll('table tbody tr').length, btns = [...sec.querySelectorAll('button')].map(b => b.textContent.trim());
    return { bars, rows, btns, n: document.querySelectorAll('#dc-root button[aria-pressed]').length }; });
  ok(pbT.rows > 0 && pbT.rows === pbT.bars && pbT.btns.includes('ซ่อนตาราง') && pbT.btns.includes('CSV') && pbT.n >= 6, 'กราฟมีปุ่ม "ตาราง" แสดงข้อมูลชุดเดียวกันเป็นตาราง พร้อมส่งออก CSV', pbT.rows + ' แถว / ' + pbT.bars + ' แท่ง · ' + pbT.n + ' กราฟมีปุ่ม');
  await tbBtns[tbBtns.length - 1].click(); await p.waitForTimeout(400);
  // ปิดชิป STP เหลือเฉพาะ STG
  await p.click('#dc-root [role="group"][aria-label="บริษัท"] button:nth-child(2)'); await p.waitForTimeout(600);
  const pb5 = await p.evaluate(() => [...document.querySelectorAll('section[aria-label="B · จัดอันดับสาขา"] tbody tr')].map(r => r.cells[0].innerText.split(' ')[0].trim()));
  ok(pb5.length > 0 && pb5.every(x => x === 'STG'), 'ปิดชิป STP แล้วตารางเหลือเฉพาะสาขา STG', pb5.length + ' สาขา');
  await p.click('#dc-root [role="group"][aria-label="บริษัท"] button:nth-child(2)'); await p.waitForTimeout(400);
  await pbPick(0, 'last');

  // 7) ตัวกรองใช้ร่วมกันทุกหน้า
  await p.evaluate(() => { location.hash = '#/Products'; }); await p.waitForTimeout(800);
  const filt = await p.evaluate(async () => {
    const btn = [...document.querySelectorAll('#dc-root button')].find(b => b.textContent.trim() === 'TWP');
    if (!btn) return { err: 'ไม่พบปุ่มบริษัท TWP' };
    btn.click(); await new Promise(r => setTimeout(r, 600));
    const before = JSON.parse(sessionStorage.getItem('star-filters-v1')).cos;
    location.hash = '#/Stations'; await new Promise(r => setTimeout(r, 900));
    const after = JSON.parse(sessionStorage.getItem('star-filters-v1')).cos;
    const chip = [...document.querySelectorAll('#dc-root button')].find(b => b.textContent.trim() === 'TWP');
    return { before, after, pressed: chip && chip.getAttribute('aria-pressed') };
  });
  ok(!filt.err && JSON.stringify(filt.before) === JSON.stringify(filt.after) && filt.pressed === String(filt.after.includes('TWP')),
    'ตัวกรองบริษัทใช้ร่วมกันข้ามหน้า', filt.err || JSON.stringify(filt));

  // 8) ธีมสามโหมด
  await p.evaluate(() => { location.hash = '#/PTBusinessIntelligence'; }); await p.waitForTimeout(900);
  for (const t of ['auto', 'light', 'dark']) {
    const r = await p.evaluate(async (th) => { const names = { auto: 'ปกติ', light: 'สว่าง', dark: 'มืด' };
      const btn = [...document.querySelectorAll('#dc-root button')].find(b => b.textContent.trim() === names[th]);
      if (!btn) return { err: 'ไม่พบปุ่มธีม ' + names[th] }; btn.click(); await new Promise(r => setTimeout(r, 400));
      return { pref: localStorage.getItem('star-theme'), cls: document.querySelector('#dc-root > div').className }; }, t);
    ok(!r.err && r.pref === t && /th-(light|dark)/.test(r.cls), 'ธีม ' + t + ' ใช้งานได้และจำค่าที่เลือก (หน้า PT Business Intelligence)', r.err || JSON.stringify(r));
    if (shots) await p.screenshot({ path: path.join(shots, 'ptbi_' + t + '.png'), fullPage: false });
  }

  /* หน้า การเงิน > รายงานการเงิน: ตัวเลขบนหน้า = ผลรวมจาก TRCloud ใน fin.json (ไม่ใช่ไฟล์บัญชี) */
  await p.evaluate(() => { location.hash = '#/Finance'; }); await p.waitForTimeout(1200);
  const fin = await p.evaluate(() => { const D = window.STAR.data.fin, txt = document.getElementById('dc-root').innerText;
    const ok = D.months.filter(m => !D.flags[m]), m = ok[ok.length - 1];
    const inc = ['STG', 'STP', 'TWP'].reduce((t, c) => t + D.pl[c].income[m], 0);
    const accSum = ['STG', 'STP', 'TWP'].reduce((t, c) => t + D.accounts[c].filter(x => ['sales', 'service', 'rentinc', 'other'].indexOf(x.line) >= 0).reduce((s, x) => s + (x.m[m] || 0), 0), 0);
    return { m, inc, accSum, shown: (inc / 1e6).toFixed(2), has: txt.indexOf((inc / 1e6).toFixed(2)) >= 0, tabs: document.querySelectorAll('#dc-root [role=tab]').length }; });
  ok(fin.has && fin.tabs === 4, 'หน้ารายงานการเงิน: แสดงรายได้รวมเดือนล่าสุดจาก TRCloud ' + fin.shown + ' ล้าน และมี 4 แท็บ', JSON.stringify(fin));
  ok(Math.abs(fin.inc - fin.accSum) < 1, 'รายได้รวม = ผลรวมบัญชีหมวด 4 รายบัญชี (TRCloud)', JSON.stringify(fin));
  for (const i of [1, 2, 3]) { const tb = await p.$$('#dc-root [role=tab]'); await tb[i].click(); await p.waitForTimeout(700); }
  const recTxt = await p.evaluate(() => document.getElementById('dc-root').innerText.indexOf('รายบัญชีที่ตัวเลขต่างกัน') >= 0);
  ok(recTxt, 'แท็บกระทบยอดกับไฟล์บัญชีแสดงรายบัญชีที่ต่าง');

  // 12) ตัวเลขที่ผู้บริหารใช้ตัดสินใจ: ไม่มีข้อความ/ตัวเลขค้างจากไฟล์ดีไซน์ · กำไรตรงกันข้ามหน้า · เตือนเมื่อเอกสารขาด · ข้ามปีไม่ปนเดือน
  let stale = [];
  for (const f of PAGES) { await p.evaluate(h => { location.hash = '#/' + h; }, f); await p.waitForTimeout(700);
    const t = await p.evaluate(() => document.getElementById('dc-root').innerText);
    if (/12 พ\.ย\.|13 พ\.ย\. 2569|บทวิเคราะห์ (?:ณ|เดือน)|\{\{/.test(t)) stale.push(f); }
  ok(stale.length === 0, 'ไม่มีข้อความหรือตัวเลขค้างจากบทวิเคราะห์เดือน พ.ย. ในหน้าใด', stale.join(','));
  const pf = await p.evaluate(() => { const D = STAR.data, sp = D.station_pl, m = sp.months; let worst = 0;
    m.forEach(x => STAR.CO.forEach(c => { const s = sp.rows.filter(r => r.co === c && r.month === x).reduce((a, r) => a + r.contrib, 0); worst = Math.max(worst, Math.abs(s - (D.fin.pl[c].ebitda[x] || 0))); }));
    return { worst, n: m.length }; });
  ok(pf.worst < 1 && pf.n >= 11, 'กำไรรายสถานีรวมกันเท่ากับ EBITDA หน้าการเงิน ทุกบริษัททุกเดือน (' + pf.n + ' เดือน)', String(pf.worst));
  const gp = await p.evaluate(() => { const S = STAR, keep = S.S.preset; S.S.preset = 'mtd'; const c = S.ctx(), g = S.gapInfo(c);
    let miss = 0; g.units.forEach(u => { miss += S.unitGaps(u.ui, c.a, c.b).length; }); const r = { n: g.units.length, miss, note: S.F.note(), sum: g.units.reduce((a, u) => a + u.cur, 0) }; S.S.preset = keep; S.applyPreset(); return r; });
  ok(gp.miss === gp.sum && (gp.n === 0 || /ไม่มีเอกสารขายใน TRCloud/.test(gp.note)), 'ช่วงที่เอกสารขายขาดบางวัน มีคำเตือนรายหน่วยพร้อมผลเทียบเฉพาะวันที่ครบ', JSON.stringify(gp).slice(0, 200));
  const az = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), S = STAR; S.S.preset = 'lastmonth'; S.S.azBr = ''; location.hash = '#/CafeAmazon'; await wait(1500);
    const U = S.U, on = l => U[l[2]].unit_name === 'Café Amazon' && S.P[l[3]].include && l[0] >= S.S.from && l[0] <= S.S.to, t = () => document.getElementById('dc-root').innerText;
    const all = S.L.filter(on).reduce((a, l) => a + l[7], 0), one = U.find(u => u.unit_name === 'Café Amazon').station_id, v = S.L.filter(l => on(l) && U[l[2]].station_id === one).reduce((a, l) => a + l[7], 0);
    const r = { all: t().includes(S.fmt(all / 1e6, 2)), wait: (() => { const all4 = U.filter(u => u.unit_name === 'Café Amazon').every(u => { const l = S.data.orpos.rows.filter(r => r.co === u.company && r.dept === u.dept_code); return l.length > 1 && l.every(r => r.items && r.daily && r.chan && r.menu_cost); }), sec = document.querySelector('section[aria-label="รอข้อมูล"]'); return all4 ? !sec && !!document.querySelector('section[aria-label="กำไรแยกช่องทาง"]') : !!sec; })(), pos: await (async () => { const rs = S.data.orpos.rows, sec = document.querySelector('section[aria-label="ข้อมูลจากเครื่อง POS"]'); if (!rs.length) return !!sec && /ยังไม่มีไฟล์/.test(sec.innerText); const ym = rs.map(r => r.ym).sort().pop(), h = rs.filter(r => r.ym === ym), cups = h.reduce((a, r) => a + r.items.filter(i => i.k === 'brew').reduce((b, i) => b + i.q, 0), 0), bills = h.reduce((a, r) => a + (r.daily || []).reduce((b, d) => b + d[2], 0), 0), x = sec.innerText; return x.includes(S.fmt(cups) + ' แก้ว') && (!bills || x.includes(S.fmt(bills) + ' บิล')) && /TRCloud/.test(x); })(), ins: document.querySelectorAll('section[aria-label="Insight"] article').length };
    S.S.azBr = one; S.fire(); await wait(1200); r.one = t().includes(S.fmt(v)); r.heads = document.querySelectorAll('section[aria-label="เทียบสาขา"] thead th').length; S.S.azBr = ''; S.fire(); return r; });
  ok(az.all && az.one && az.heads === 2 && az.ins >= 3, 'หน้า Café Amazon: ยอดเท่ากับบรรทัดขายของหน่วย Café Amazon และกรองรายสาขาได้', JSON.stringify(az));
  ok(az.pos, 'หน้า Café Amazon: จำนวนแก้วและบิลตรงกับไฟล์ POS และบอกผลเทียบกับ TRCloud');
  ok(az.wait, 'หน้า Café Amazon บอกคำถามที่ยังตอบไม่ได้แทนการประมาณตัวเลข และไม่ขึ้นเมื่อไฟล์ครบทุกสาขา');
  const exT = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); location.hash = '#/PTBusinessIntelligence'; await wait(1500);
    let miss = 0; const cos = STAR.data.ptbi.branches, from = '2026-01', el = document.querySelectorAll('#dc-root select')[1];
    el.value = from; el.dispatchEvent(new Event('change', { bubbles: true })); await wait(1500);
    cos.forEach(b => (b.monthly || []).forEach(r => { if (r[0] >= from && r[0] <= b.complete.slice(0, 7) && r[9] && r[1] == null) miss += r[9]; }));
    const t = document.getElementById('dc-root').innerText, m = t.match(/ไม่รวมเป้า ([\d.,]+(?: ล้าน)?)/); return { exp: miss ? STAR.mb(miss) : null, got: m ? m[1] : null, black: /ขีดดำ/.test(t) }; });
  ok(exT.exp === exT.got && !exT.black, 'เกจเทียบเป้าบอกเป้าที่ไม่ได้นับ (เดือนที่ Power BI ไม่มียอดขาย)', JSON.stringify(exT));
  const cl = await p.evaluate(async () => { const S = STAR, out = []; location.hash = '#/Main'; const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(600);
    for (const x of ['mtd', 'lastmonth', 'm2026-09', 'm2026-05']) { S.S.preset = x; S.fire(); await wait(1500); const c = S.ctx();
      const e = [...document.querySelectorAll('#dc-root span')].find(e => /^[+−][\d.,]+ ล้านบาท$/.test(e.innerText.trim()) && getComputedStyle(e).fontSize === '32px');
      const m = e && getComputedStyle(e).color.match(/\d+/g).map(Number); out.push(!!m && (c.tc >= c.tp ? m[1] > m[0] : m[0] > m[1])); }
    S.S.preset = 'lastmonth'; S.fire(); return out; });
  ok(cl.every(Boolean), 'ผลต่างยอดขายหน้า Executive: ติดลบเป็นสีแดง เพิ่มเป็นสีเขียว', JSON.stringify(cl));
  const ry = await p.evaluate(() => { const S = STAR, ds = S.data, M = ds.model, day = S.dayOf('2026-12-01');
    const extra = M.lines.filter(l => l[0] >= day && l[0] <= day + 9).map(l => { const x = l.slice(); x[0] += 31; return x; });   // จำลองข้อมูลขึ้นปี 2570
    const jan = extra.filter(l => M.products[l[3]].include).reduce((a, l) => a + l[7], 0), jan26 = M.lines.filter(l => l[0] < 31 && M.products[l[3]].include).reduce((a, l) => a + l[7], 0);
    try { sessionStorage.clear(); } catch (e) {}
    S.init(Object.assign({}, ds, { model: Object.assign({}, M, { lines: M.lines.concat(extra) }) })); S.S.preset = 'mtd'; const c = S.ctx(), mo = S.monthly(null, []);
    const r = { n: mo.length, last: mo[mo.length - 1].total, first: mo[0].full, jan, jan26, tc: c.tc, cmp: S.iso(c.cp[0]) }; try { sessionStorage.clear(); } catch (e) {} S.init(ds); return r; });
  ok(ry.n === 12 && Math.abs(ry.last - ry.jan) < 1 && Math.abs(ry.tc - ry.jan) < 1 && ry.cmp === '2026-12-01' && /ก\.พ\./.test(ry.first), 'ขึ้นปีใหม่แล้ว ม.ค. 2570 ไม่ปนกับ ม.ค. 2569 และ MTD เทียบ ธ.ค. 2569', JSON.stringify(ry));

  if (shots) { await p.evaluate(() => { location.hash = '#/Main'; }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(shots, 'site_dashboard.png') }); }
  ok(errs.length === 0, 'ไม่มี JavaScript error', errs.slice(0, 3).join(' · '));

  console.log('\nผ่าน ' + pass + ' ข้อ' + (fails.length ? ' · ไม่ผ่าน ' + fails.length + ' ข้อ:\n- ' + fails.join('\n- ') : ''));
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
