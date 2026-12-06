# Power BI Data Adapter

## ส่วนประกอบ

| ไฟล์ | หน้าที่ |
|---|---|
| `scripts/ptbi_queries.py` | สร้างชุด DAX มาตรฐาน 4 query ต่อ Model (`LPG` หรือ `OIL`) สำหรับ Fabric IQ `ExecuteQuery` |
| `raw/ptbi/<CODE>.json` | ผลดิบต่อสาขา (ไม่ขึ้น Git) |
| `raw/powerbi_inventory_<วันที่>.json` | รายการ Model/Report จาก `DiscoverArtifacts` (ไม่ขึ้น Git) |
| `scripts/import_ptbi.py` | แปลงไฟล์ดิบ → `data/ptbi.json` · ตัดวันที่ refresh ระหว่างวัน · ตรวจรหัสสาขาไม่ปน · ไม่แทนค่าว่างด้วย 0 |
| `scripts/validate_ptbi.py` | ทดสอบ Pilot เทียบค่าอ้างอิง (อ่านจาก `raw/ptbi_reference.json`) |
| `config/ptbi_thresholds.json` | เกณฑ์สถานะ (ไม่มีข้อมูลธุรกิจ) |

## ชุด DAX (อ่านอย่างเดียว ไม่แก้ Semantic Model)

1. **รายเดือน** ตั้งแต่ ม.ค. 2568: ยอดก่อนส่วนลด, ส่วนลด, VAT, ปริมาณ, บิล, วันขาย, รายการสมาชิก, บัตร Active, เป้า
2. **รายวัน** ตั้งแต่วันที่กำหนด (เดือนก่อน + เดือนปัจจุบัน): ยอด, ส่วนลด, ปริมาณ, บิล, รายการสมาชิก
3. **รายละเอียด**: ยอด/ปริมาณรายสินค้า, ยอดหล่อลื่นรวม (น้ำมัน), ยอดรายชั่วโมง, รหัสสาขาใน Branch / Target_Update / ธุรกรรม
4. **Meta**: เวลา refresh (`INFO.PARTITIONS`), ค่าแปลง กก.→ลิตร, ต้นทุน/กก., ขั้นต่ำผู้ขาย (เฉพาะ LPG)

ทุก query คืนแถวเดียวด้วย `CONCATENATEX` เพื่อให้เก็บผลได้ครบในรอบเดียว · ใช้คอลัมน์ดิบ + เงื่อนไขเดียวกับ Measure เดิม (`Sales_Net`, `Bills_Count`, `TC_MEMBER`, `TargetMonth`) เพื่อให้ทำงานได้แม้ชื่อ Measure ต่างกันในบาง Model และตรวจซ้ำได้

## ขั้นตอนดึงข้อมูล (Phase 1 · ทำโดยผู้ดูแล)

```
python3 scripts/ptbi_queries.py LPG 2026-11-01   # ได้ JSON 4 query
# ใน Claude Desktop: Fabric IQ ExecuteQuery(artifactId=<Model ของสาขา>, daxQueries=<4 query>)
# บันทึกผลเป็น raw/ptbi/STG02.json (คีย์ตามชื่อคอลัมน์ผล + name, model_id)
python3 scripts/import_ptbi.py
python3 scripts/validate_ptbi.py
```
