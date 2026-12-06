# Rollback Plan

| สถานการณ์ | วิธีย้อนกลับ | เวลา |
|---|---|---|
| หน้า PT BI แสดงผิด แต่หน้าอื่นปกติ | ซ่อนเมนูชั่วคราว: ลบบรรทัด `('PTBusinessIntelligence.dc.html', …)` ใน `GROUPS` ของ `design/patch_pages.py` → patch → build → test → commit | ~10 นาที |
| ตัวเลข PT BI ผิดทั้งชุด | ใช้ไฟล์ดิบรอบก่อน (`raw/ptbi/` สำรองไว้) → import → build ใหม่ | ~10 นาที |
| ทั้งเว็บเสียหลัง deploy | GitHub Desktop → History → คลิกขวา commit ล่าสุด → **Revert changes in commit** → Push (GitHub Pages กลับเป็นรุ่นก่อน) | ~5 นาที |
| สงสัยกุญแจรั่ว | ทำตาม SECURITY-DEPLOY.md (เปลี่ยนกุญแจ, build ใหม่, ถอนสิทธิ์) — ไม่เกี่ยวกับงานนี้โดยตรง | |

ก่อน deploy ให้จด commit hash ล่าสุดที่ทำงานปกติไว้ · งานนี้ไม่เปลี่ยนโครงสร้างข้อมูลของหน้าเดิม การ revert จึงไม่กระทบข้อมูลอื่น
