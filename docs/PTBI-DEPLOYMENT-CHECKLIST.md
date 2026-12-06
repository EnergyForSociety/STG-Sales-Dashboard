# Deployment Checklist

ก่อน deploy (ผู้ดูแลระบบ)

- [ ] อ่าน PTBI-SECURITY-REPORT.md ข้อ SF-1 และยืนยันรายชื่อผู้มีสิทธิ์อ่านไฟล์กุญแจใน SharePoint
- [ ] `python3 scripts/import_ptbi.py` ไม่มีข้อความ `!` · ดูสาขาที่ล่าช้า/ไม่สำเร็จ
- [ ] `python3 scripts/validate_ptbi.py` ผ่าน
- [ ] `python3 design/patch_pages.py` → `node scripts/build_pages.js`
- [ ] `node scripts/build-static.js --key C:\mcp\keys\stg-dash-key.txt` (กุญแจเดิม — ห้ามสร้างใหม่)
- [ ] `node scripts/site_test.js site C:\mcp\keys\stg-dash-key.txt` ผ่านทุกข้อ
- [ ] GitHub Desktop: ตรวจรายการไฟล์ — ต้องไม่มี `data/`, `raw/`, `design/`, ไฟล์กุญแจ
- [ ] ข้อความ commit สื่อความหมาย (เช่น "เพิ่มหน้า PT Business Intelligence")
- [ ] Push → รอ GitHub Pages เผยแพร่

หลัง deploy

- [ ] เปิด URL production → login → การขาย › PT Business Intelligence
- [ ] ทำ UAT ข้อ 1–5, 13, 18, 19 (PTBI-UAT-CHECKLIST.md)
- [ ] ตรวจ Console ไม่มี error
