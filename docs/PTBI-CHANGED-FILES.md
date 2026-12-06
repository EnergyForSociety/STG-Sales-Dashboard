# Changed Files Summary

| ไฟล์ | สถานะ | ขึ้น Git | การเปลี่ยนแปลง |
|---|---|---|---|
| `public/pages.js` | แก้ | ✓ | เพิ่มคลาส `PTBI` (คำนวณทุก KPI ของหน้าใหม่) และลงทะเบียน `PTBusinessIntelligence.dc.html` · ไม่แก้คลาสเดิม |
| `public/app.js` | แก้ | ✓ | โหลด dataset `ptbi` (โหมด dev) |
| `scripts/build_pages.js` | แก้ | ✓ | เพิ่ม `ptbi` ในรายการ dataset + ตรวจว่ามี `data/ptbi.json` |
| `scripts/serve.js` | แก้ | ✓ | อนุญาต `data/ptbi.json` ในเซิร์ฟเวอร์ทดสอบ |
| `scripts/site_test.js` | แก้ | ✓ | 12 หน้า + ทดสอบหน้า PT BI 11 ข้อ (เมนู, การรวมแบบถ่วงน้ำหนัก, หน่วย, สมาชิก, drill-down, ตัวกรอง, ธีม) |
| `scripts/import_ptbi.py` | ใหม่ | ✓ | แปลงไฟล์ดิบ → `data/ptbi.json` |
| `scripts/ptbi_queries.py` | ใหม่ | ✓ | ชุด DAX มาตรฐาน (Data Adapter) |
| `scripts/validate_ptbi.py` | ใหม่ | ✓ | ทดสอบ Pilot STG-02 |
| `config/ptbi_thresholds.json` | ใหม่ | ✓ | เกณฑ์สถานะ |
| `docs/PTBI-*.md` (16 ไฟล์) | ใหม่ | ✓ | เอกสารตามข้อกำหนด §24 (ไม่มีตัวเลขธุรกิจ) |
| `design/patch_pages.py` | แก้ | ✗ (`design/` อยู่ใน .gitignore) | เทมเพลต `PTBI_MAIN`, เมนูย่อย, สร้างหน้าใหม่ |
| `design/project_live/PTBusinessIntelligence.dc.html` | ใหม่ | ✗ | ผลจาก patch_pages.py |
| `data/ptbi.json`, `data/pages.json`, `data/_snapshot.json` | สร้างใหม่ | ✗ | |
| `raw/ptbi/*.json`, `raw/powerbi_inventory_*.json`, `raw/ptbi_reference.json`, `raw/ptbi_validation.md` | ใหม่ | ✗ | ข้อมูลดิบและผลทดสอบ |
| `site/data.enc.js`, `site/pages.js`, `site/app.js`, `site/index.html` | build ใหม่ | ✓ | ผลจาก build-static.js ด้วยกุญแจเดิม (ผู้ดูแลเป็นผู้ build/commit) |

ไม่ได้แก้: `public/gate.js`, `public/star.js`, `public/styles.css`, `scripts/build-static.js`, `.gitignore`, Power BI Semantic Model, ClickUp, TRCloud
