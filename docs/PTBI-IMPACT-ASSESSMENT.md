# Existing System Impact Assessment

## ระบบเดิมที่ตรวจ

| ส่วน | สิ่งที่พบ | ผลกระทบจากงานนี้ |
|---|---|---|
| Navigation | เมนูหลัก 7 หมวด + เมนูย่อย สร้างจาก `GROUPS` ใน `design/patch_pages.py` · เส้นทางเป็น hash ตามชื่อไฟล์หน้า (`#/<ชื่อ>`) | เพิ่มหน้าย่อยลำดับที่ 4 ใต้ "การขาย" เท่านั้น · ไม่เพิ่มเมนูหลัก ไม่มี Sidebar · Route `#/PTBusinessIntelligence` ทำงานกับ router เดิมโดยไม่แก้ app.js ส่วน routing |
| โครงหน้า / ธีม | หน้าใหม่สร้างด้วย `make_page()` จากโครงหน้าเดิม (helmet, header, ปุ่มธีม 3 โหมด) | ใช้ CSS variables เดิมทั้งหมด (`--brand`, `--card`, `--line` …) · ไม่ใช้สีเขียวของ PT · ทดสอบปกติ/มืด/สว่างผ่าน |
| ตัวกรอง | `data-star-filters` + `S.mountFilters` เก็บค่าใน sessionStorage | ใช้กลไกเดิม เพิ่มคีย์ `pbCo / pbType / pbBr / pbYm` ไม่กระทบตัวกรองหน้าอื่น |
| ข้อมูล | `scripts/build_pages.js` รวม dataset → `build-static.js` เข้ารหัส AES-256-GCM → `site/data.enc.js` · `gate.js` login M365 แล้วดึงกุญแจจาก SharePoint | เพิ่ม dataset `ptbi` ในรายการเดิม (build_pages `extra`, app.js, serve.js) · ใช้การเข้ารหัสเดิมโดยไม่แก้ |
| Source of truth | TRCloud = การเงิน · ClickUp = โครงการ | Power BI = ยอดขาย POS เป็นชุดข้อมูลแยก **ไม่บวกกับ TRCloud** · หน้าเดิมไม่ได้อ่าน `ptbi` |
| ขนาด bundle | ~6.8 MB เข้ารหัส | เพิ่มราว 80 KB (ก่อนเข้ารหัส) |
| Deploy | GitHub Desktop → GitHub Pages | ไม่เปลี่ยน · ผู้ดูแลเป็นคน commit/push |

## ความเสี่ยงต่อระบบเดิมและการป้องกัน

| ความเสี่ยง | การป้องกัน |
|---|---|
| หน้าเดิมเสีย | `scripts/site_test.js` ทดสอบทุกหน้า 12 หน้า (เดิม 11) ไม่มี NaN/undefined/JS error — ผ่าน 49/49 |
| ข้อมูล Power BI ไม่มีในรอบ build | `build_pages.js` หยุดพร้อมข้อความ ถ้าไม่มี `data/ptbi.json` (เหมือน dataset อื่น) · หน้า PT BI แสดงข้อความแทนตัวเลขถ้าไม่มีข้อมูล |
| ยอดซ้ำกับ TRCloud | ไม่มีโค้ดใดรวม `ptbi` กับ `model` · หน้า PT BI ระบุแหล่งข้อมูลชัดเจนทุกจุด |
| Fabric IQ เป็นบริการ Preview | ใช้เฉพาะตอนผู้ดูแลดึงข้อมูล (Phase 1) ไม่ใช่ runtime ของเว็บ — CEO เปิดดู snapshot ได้โดยไม่ต้องเปิด Claude/Power BI |
