# ขั้นตอนอัปเดตข้อมูล (ใช้ในแชท Claude โปรเจกต์ TR-CLOUD)
อ่านอย่างเดียวทุกแหล่ง ห้ามสร้าง/แก้/ลบ/อนุมัติเอกสารใน TRCloud, ClickUp หรือ Power BI · ไฟล์ใน raw/ data/ design/ ไม่ขึ้น Git

## 1) ดึงข้อมูล
| แหล่ง | เครื่องมือ | บันทึกเป็น |
|---|---|---|
| ยอดขาย / ใบลดหนี้ (STG STP TWP) | `get_iv3_sales_report`, `get_cn3_credit_note_report` ตั้งแต่ 1 ม.ค. ของปี ครั้งละ 5,000 แถวจนหน้าสุดท้ายไม่เต็ม | `raw/<co>_iv3_<ปี>_p<N>.json`, `raw/<co>_cn3_<ปี>_p<N>.json` |
| ลูกหนี้ / เจ้าหนี้ | `get_receivable_due`, `get_payable_due` | `raw/<co>_ar_<วันที่>.json`, `raw/<co>_ap_<วันที่>.json` |
| งบทดลองรายเดือน | `get_trial_balance_live` ทีละเดือน ทีละบริษัท | `raw/finance/tb/<CO>_<จาก>_<ถึง>.json` |
| **งบกำไรขาดทุนแยกแผนก** | `get_profit_and_loss_live group_by=department` ทีละเดือน ทีละบริษัท | `raw/finance/pl_dept/<CO>_<จาก>_<ถึง>.json` |
| งานซ่อม | ไฟล์ส่งออกจาก Factorium | `raw/factorium_STG_<วันที่>.xlsx` |
| โครงการ | ClickUp + เอกสารจัดซื้อ TRCloud | `raw/clickup_STG_<วันที่>.json`, `raw/trcloud_project_docs_<วันที่>.json` |
| Power BI | Semantic Model 20 สาขา (อ่านอย่างเดียว) | `raw/ptbi/<รหัสสาขา>.json` |
| Café Amazon จาก POS ของ OR | ผู้ใช้ Export จาก Back Office สาขาละ 3 ไฟล์ต่อเดือน: ① Sale Mix Report By Hour เลือก **Sales** ② รายงานตามประเภทการขาย แสดงรายบิล ③ รายงานเดียวกัน แสดงรายสินค้า ④ รายงานต้นทุนตามสินค้า (ใช้คิดกำไรต่อแก้วและกำไรแยกช่องทาง) | `raw/or_pos/*.xlsx` ชื่ออะไรก็ได้ เก็บไฟล์เดือนเก่าไว้ด้วย |
| ค่าคอมมิชชัน Grab / LINE MAN / Shopee | `get_x3_expense_report` ของ STG บัญชี 5201000 เจ้าหนี้ 6134, 6274, 6151 ตั้งแต่ 1 ม.ค. | `raw/stg_delivery_fee_<ปี>.json` |
| นโยบาย B20/E20 และราคาหน้าปั๊ม | ค้นข่าวล่าสุด: ภาษีสรรพสามิต B20/E20, โครงการเปลี่ยนอุปกรณ์รถ, แผนเลิกแก๊สโซฮอล์ 91, ราคาขายปลีก ปตท. | แก้ `config/policy_biofuel.json` และช่อง `checked` ทุกครั้ง · ใส่ลิงก์ข่าวทุกข้อ · ห้ามใส่ตัวเลขของบริษัท |

- งบทดลองกับงบแยกแผนกของเดือนเดียวกันต้องดึงติดกัน ถ้ามีคนลงบัญชีระหว่างดึง ขั้นตอนสร้างข้อมูลจะหยุดและบอกบัญชีที่ต่าง ให้ดึงทั้งคู่ใหม่
- เดือนเก่าที่บัญชีแก้ย้อนหลังต้องดึงใหม่ด้วย
- บริษัทใดดึงไม่สำเร็จ ให้คงไฟล์ชุดเดิมไว้และรายงาน

## 2) สร้างข้อมูล (ลำดับมีผล)
```
python3 scripts/build_model.py
python3 scripts/validate.py
python3 scripts/build_wc.py
python3 scripts/build_stock.py
python3 scripts/build_lpg.py
python3 scripts/import_maintenance.py raw/factorium_STG_<วันที่>.xlsx
python3 scripts/import_projects.py
python3 scripts/import_ptbi.py
python3 scripts/validate_ptbi.py
python3 scripts/import_or_pos.py         # เมนู แก้ว บิล ช่วงเวลาของ Café Amazon — หยุดเองถ้ารวมไม่เท่ายอดท้ายรายงาน
python3 scripts/build_fin.py --tb raw/finance/tb --acct <ไฟล์บัญชีกลุ่ม> --prior <ไฟล์บัญชี TWP>
python3 scripts/build_station_pl.py      # กำไรรายสถานี — หยุดเองถ้าผลรวมไม่เท่าหน้าการเงิน
python3 scripts/build_monthly.py         # ตาราง MoM/YoY · ผลงานเทียบเป้า · ประเด็นข้อมูล
python3 design/patch_pages.py
node scripts/build_pages.js
```

## 3) ตรวจก่อนเผยแพร่ (ต้องผ่านทั้งสอง)
```
node scripts/build-static.js --key <กุญแจทดสอบนอก repo> --out <โฟลเดอร์ชั่วคราว>
node scripts/site_test.js <โฟลเดอร์ชั่วคราว> <กุญแจทดสอบ>
node scripts/audit_dump.js <โฟลเดอร์ชั่วคราว> <กุญแจทดสอบ> <ไฟล์นอก repo>.json
python3 scripts/audit_numbers.py <ไฟล์นอก repo>.json
```
`audit_numbers.py` คำนวณใหม่จากไฟล์ดิบโดยไม่ใช้โค้ดของ dashboard แล้วเทียบกับตัวเลขที่ขึ้นบนจอ ถ้าไม่ตรงแม้ข้อเดียวห้ามเผยแพร่

## 4) เผยแพร่
`node scripts/build-static.js --key <ไฟล์กุญแจนอก repo> --out site` แล้ว commit เฉพาะ `site/` และโค้ด
