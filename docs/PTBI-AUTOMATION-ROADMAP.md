# Future Automation Roadmap (Phase 2 — เสนอหลัง CEO ทดลองใช้)

| ลำดับ | งาน | รายละเอียด | เงื่อนไข |
|---|---|---|---|
| 1 | Scheduled extraction | ใช้ Power BI REST API `executeQueries` ด้วย Service Principal (Entra app ที่มีสิทธิ์อ่าน workspace เท่านั้น) รันชุด DAX เดิมจาก `scripts/ptbi_queries.py` | ผู้ดูแล M365 อนุมัติ app + เปิด tenant setting "Service principals can use Power BI APIs" |
| 2 | Automated processing & validation | รัน `import_ptbi.py` + `validate_ptbi.py` + ตรวจ Stale/วันหาย อัตโนมัติ | |
| 3 | Automated encryption & deploy | GitHub Actions หรือ runner ในองค์กร: build ด้วยกุญแจจาก secret store แล้ว push `site/` | ต้องย้ายกุญแจไป secret store ที่จำกัดสิทธิ์ (ไม่ใช่ repo) |
| 4 | Error notification & audit log | แจ้ง Teams/อีเมลเมื่อดึงไม่สำเร็จหรือ validation ไม่ผ่าน · เก็บ log รอบดึง | |
| 5 | ข้อมูลเพิ่มเติม | สมาชิกใหม่/กลับมา/รักษาไว้ (ให้ Power BI คำนวณเป็นยอดรวม), ลูกค้าองค์กร, Oil margin/ROP, มิเตอร์, ของแถม, การชำระเงิน | ยืนยันนิยามกับเจ้าของรายงาน |
| 6 | แยกสิทธิ์ตามกลุ่มผู้ใช้ | bundle/กุญแจแยกสำหรับหน้าที่อ่อนไหว (SF-1) | |
| 7 | Area/Region | เมื่อมีทะเบียนพื้นที่ที่ยืนยันแล้ว | |

คงใช้ GitHub Pages เป็น hosting เดิม เว้นแต่ผู้ดูแลอนุมัติการเปลี่ยนแปลง · ไม่มี backend ใหม่ใน Phase 1
