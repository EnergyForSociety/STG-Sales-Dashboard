// เก็บข้อความที่แสดงจริงบนทุกหน้าหลัง animation จบ ในหลายตัวกรอง — ใช้คู่กับ scripts/audit_numbers.py
// ผลลัพธ์มีตัวเลขธุรกิจ: เขียนไว้นอก repository เท่านั้น
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [site, keyFile, outFile, shots] = process.argv.slice(2);
if (!outFile) { console.error('ใช้: node scripts/audit_dump.js <site_dir> <test_key_file> <out.json> [screenshot_dir]'); process.exit(2); }
const key = fs.readFileSync(keyFile, 'utf8').trim();
const srv=http.createServer((q,r)=>{const f=path.join(site,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();}else{const t={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};r.writeHead(200,{'Content-Type':t[path.extname(f)]||'application/octet-stream'});r.end(d);}});});
srv.listen(8098,async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.goto('http://localhost:8098/');await p.waitForTimeout(800);
 await p.evaluate(async k=>{const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));const kk=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);const pl=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(DASH_ENC.i)},kk,b64(DASH_ENC.c));document.getElementById('lock').hidden=true;document.getElementById('dash-root').hidden=false;DASHApp.start(JSON.parse(new TextDecoder().decode(pl)));},key);
 const out={}; const go=async(pg,tag,fn)=>{await p.evaluate(h=>{location.hash='#/'+h;},pg);await p.waitForTimeout(500);if(fn){await p.evaluate(fn);await p.waitForTimeout(500);}await p.waitForTimeout(1900);
  out[pg+'|'+tag]=await p.evaluate(()=>{const ss=[...document.querySelectorAll('#dc-root select,#dc-root nav')];ss.forEach(e=>e.style.display='none');const t=document.getElementById('dc-root').innerText;ss.forEach(e=>e.style.display='');return t;});if (shots) await p.screenshot({path:path.join(shots,'a_'+pg+'_'+tag+'.png'),fullPage:true});};
 if (shots) fs.mkdirSync(shots,{recursive:true});
 for(const g of ['Main','Products','Stations','Wholesale','Profit','Cash','Strategy','Ops','Maint','Issues','Project','Finance','PTBusinessIntelligence','CafeAmazon']) await go(g,'def');
 await go('Main','mtd',"STAR.S.preset='mtd';STAR.fire()"); await go('Wholesale','mtd'); await go('Main','ytd',"STAR.S.preset='ytd';STAR.fire()"); await go('Stations','ytd'); await go('Products','ytd');
 await go('Main','sep',"STAR.S.preset='m2026-09';STAR.fire()"); await p.evaluate("STAR.S.preset='lastmonth';STAR.fire()");
 await go('Profit','oct',"STAR.S.plMonth='2026-10';STAR.fire()"); await go('Profit','octSTP',"STAR.S.plCo='STP';STAR.fire()");
 fs.writeFileSync(outFile,JSON.stringify(out)); console.log(Object.keys(out).length,'errs',errs);await b.close();srv.close();});
