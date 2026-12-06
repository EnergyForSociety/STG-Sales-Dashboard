# PT Business Intelligence — Semantic Model Inventory

สำรวจด้วย Microsoft Fabric IQ MCP (`DiscoverArtifacts` + `GetSemanticModelSchema` + `ExecuteQuery`, อ่านอย่างเดียว) เมื่อ 2026-12-06 · Workspace **PT Business BI**

> รหัส Model/Report และลิงก์รายงานจริงอยู่ใน `raw/powerbi_inventory_2026-12-06.json` (ไม่ขึ้น Git) และในชุดข้อมูลที่เข้ารหัส — เอกสารนี้ไม่บันทึกตัวเลขธุรกิจ

## สรุป

| รายการ | จำนวน |
|---|---:|
| Semantic Model ใน Workspace | 21 |
| Model สถานี (ชื่อรูปแบบ `STxNN_PT_<สาขา>`) | 20 |
| Model ที่ไม่ใช่สถานี (ไม่นำมาใช้) | 1 — CustomerSurvey |
| Report คู่กับ Model (1:1 ชื่อเดียวกัน) | 21 |
| ดึงข้อมูลสำเร็จรอบนี้ | 20/20 |

## โครงสร้าง Model (ตรวจละเอียดที่ Pilot STG02 และยืนยันด้วยชุด DAX เดียวกันทุก Model)

- 52 ตาราง · 290 Measures · 73 Relationships (53 active)
- ตารางหลักที่ใช้: `S_Transaction_Detail` (รายการขาย), `Bill_Header` (สถานะบิล), `S_Transaction_Point` (สมาชิก/แต้ม), `Target_Update` (เป้า), `Product`, `Calendar`, `Branch`, `LPG_VendorMin` (เฉพาะ LPG)
- Relationship ที่ใช้: `Calendar[Date] → S_Transaction_Detail[CreateDate]`, `Calendar[Date] → S_Transaction_Point[Business_Date]`, `Bill_Header[Sale_ID] → S_Transaction_Detail[Sale_ID]`, `Product[PRODUCT_CODE] → S_Transaction_Detail[Ref_t_Product_Code]`
- `Target_Update` ไม่มี relationship กับ Calendar — Measure `TargetMonth` ใช้ `TREATAS(ปี, เดือน)` · ชุด DAX ของเราทำแบบเดียวกัน
- พารามิเตอร์ What-if (ไม่มี relationship): `ParamLitrePerKg`, `ParamCostPerKg`, `ParamFillPct`, `ParamLeadTime`, `ParamTankCount`, ค่าแรงกะดึก ฯลฯ — ค่าเหล่านี้เป็นสมมติฐานของรายงาน ไม่ใช่ข้อมูลจริง
- Measure แบบ HTML (`Exec_KPI_HTML`, `*_Insight_HTML`) **ไม่นำมาแสดง** — หน้า Dashboard สร้าง UI เองจากตัวเลขโครงสร้าง

## รายการ Model สถานี

| สาขา | บริษัท | ประเภท | ดึงสำเร็จ | ข้อมูลยอดขายเริ่ม | ข้อมูลครบวันถึง | Power BI refresh (เวลาไทย) |
|---|---|---|---|---|---|---|
| STG-02 | STG | LPG | ✓ | 2025-10 | 2026-12-05 | 2026-12-06 06:19 |
| STG-03 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:15 |
| STG-04 | STG | LPG | ✓ | 2026-07 | 2026-12-05 | 2026-12-06 06:17 |
| STG-05 | STG | LPG | ✓ | 2026-09 | 2026-12-05 | 2026-12-06 06:44 |
| STG-06 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:18 |
| STG-07 | STG | LPG | ✓ | 2025-10 | 2026-12-05 | 2026-12-06 06:18 |
| STG-11 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:44 |
| STG-12 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:18 |
| STG-13 | STG | LPG | ✓ | 2025-10 | 2026-12-05 | 2026-12-06 06:47 |
| STG-14 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:24 |
| STG-15 | STG | LPG | ✓ | 2026-07 | 2026-12-05 | 2026-12-06 06:45 |
| STG-17 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 05:43 |
| STG-19 | STG | LPG | ✓ | 2025-10 | 2026-12-05 | 2026-12-06 06:44 |
| STG-24 | STG | LPG | ✓ | 2026-06 | 2026-12-05 | 2026-12-06 06:46 |
| STG-25 | STG | LPG | ✓ | 2025-10 | 2026-12-05 | 2026-12-06 06:46 |
| STP-01 | STP | น้ำมัน | ✓ | 2025-01 | 2026-12-05 | 2026-12-06 06:17 |
| STP-02 | STP | น้ำมัน | ✓ | 2025-01 | 2026-12-05 | 2026-12-06 06:20 |
| STP-04 | STP | น้ำมัน | ✓ | 2025-08 | 2026-12-05 | 2026-12-06 06:17 |
| STP-05 | STP | น้ำมัน | ✓ | 2025-08 | 2026-12-05 | 2026-12-06 08:46 |
| STP-07 | STP | น้ำมัน | ✓ | 2025-01 | 2026-12-05 | 2026-12-06 07:10 |

## ข้อสังเกต

- STP-03, STP-06 (ขายกิจการแล้ว) และ STG-18 (ปิดแล้ว) ไม่มี Model — สอดคล้องกับ `config/stations.csv`
- ไม่มี Model ของสถานี STG ที่ขายน้ำมัน PTT (พระราม 5, พิบูลสงคราม) และ TWP (NGV) — อยู่นอกขอบเขต PT Business BI
- Model ส่วนใหญ่ refresh ตอนเช้ามืดของวันถัดไป · บาง Model refresh ระหว่างวัน ทำให้วันสุดท้ายมีข้อมูลไม่ครบวัน → ระบบตัดวันนั้นออกอัตโนมัติ (ดู PTBI-KPI-DICTIONARY.md)
- `RefreshedTime` จาก `INFO.PARTITIONS()` เป็น UTC — แปลงเป็นเวลาไทย (+7) ก่อนแสดง
