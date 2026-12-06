# Data Integration Architecture และรอบอัปเดตข้อมูล

## สถาปัตยกรรม Phase 1

```
Power BI Semantic Models (workspace "PT Business BI", 20 สถานี)
  → Microsoft Fabric IQ MCP (ExecuteQuery · อ่านอย่างเดียว · Preview)
  → Claude Desktop บนเครื่องผู้ดูแล → raw/ptbi/*.json            (ไม่ขึ้น Git)
  → scripts/import_ptbi.py → data/ptbi.json                         (ไม่ขึ้น Git)
  → scripts/validate_ptbi.py (Pilot) + scripts/site_test.js
  → node scripts/build_pages.js → build-static.js --key <กุญแจเดิม> → site/data.enc.js (เข้ารหัส)
  → ผู้ดูแลตรวจ → GitHub Desktop commit/push → GitHub Pages → Login M365 → ถอดรหัสในเบราว์เซอร์
```

- เว็บไม่เรียก Power BI หรือ Claude ตอนเปิดดู — CEO เห็น snapshot ล่าสุดที่ผ่านการตรวจแล้ว
- ข้อมูล Power BI เป็น dataset `ptbi` แยกจาก TRCloud (`model`) และ ClickUp (`projects`)
- เวลาแสดงบนหน้า: วันที่ข้อมูลครบวัน · เวลาที่ Claude ดึง · ช่วงเวลา Power BI refresh — แยกกันชัดเจน (เวลา deploy ดูได้จาก GitHub)

## รอบอัปเดต (แนะนำรายวันหรือรายสัปดาห์)

1. ตรวจว่า Power BI refresh เสร็จ (ดูคอลัมน์ refresh ในหน้า หรือ Power BI Service)
2. ดึงข้อมูล 20 Model ตาม PTBI-DATA-ADAPTER.md (ทำได้ทีละ 3–4 Model พร้อมกัน)
3. `python3 scripts/import_ptbi.py` — ตรวจข้อความ `!` (ปัญหา) และสาขาที่ล่าช้า
4. `python3 scripts/validate_ptbi.py` — ใช้ทดสอบเมื่อมีการเปลี่ยนชุด DAX หรือ Model
5. build ตามขั้นตอนเดิมใน SECURITY-DEPLOY.md (กุญแจจาก `C:\mcp\keys\…` ใช้แล้วไม่เก็บไว้ในโฟลเดอร์เว็บ)
6. `node scripts/site_test.js site <กุญแจ>` ต้องผ่านทุกข้อ แล้วจึง commit `site/` + โค้ดที่แก้

## เมื่อดึงบางสาขาไม่สำเร็จ

- **อย่าลบไฟล์ดิบเดิม** ของสาขานั้น — importer ใช้ไฟล์ล่าสุดที่มี หน้าเว็บแสดงวันที่ข้อมูลของสาขานั้นและสถานะ "ล่าช้า" (Stale) อัตโนมัติ
- ถ้าไม่มีไฟล์เลย สาขานั้นแสดง "ดึงข้อมูลไม่สำเร็จ" และไม่ถูกนับใน KPI (ไม่ใช้ 0)
- หน้าอื่นของ Dashboard ไม่ได้รับผลกระทบ
