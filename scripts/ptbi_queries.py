"""PT Business Intelligence — ชุด DAX มาตรฐาน (Power BI Data Adapter, Phase 1)

ใช้กับ Microsoft Fabric IQ MCP · ExecuteQuery (อ่านอย่างเดียว ไม่แก้ Semantic Model) ทีละ Model ต่อสาขา ส่งได้ไม่เกิน 4 query ต่อครั้ง
ผลแต่ละ query เป็นแถวเดียว (CONCATENATEX) เพื่อให้คัดลอกเก็บเป็น raw/ptbi/<CODE>.json ได้ครบ ไม่ตกหล่น

ใช้: python3 scripts/ptbi_queries.py LPG 2026-11-01   → พิมพ์ JSON array ของ 4 query สำหรับสถานี LPG (STG)
     python3 scripts/ptbi_queries.py OIL 2026-11-01   → สำหรับสถานีน้ำมัน (STP): ปริมาณนับเฉพาะเชื้อเพลิง + แยกยอดหล่อลื่น
     วันที่ = วันแรกของหน้าต่างข้อมูลรายวัน (แนะนำ: วันที่ 1 ของเดือนก่อนหน้า เพื่อเทียบช่วงวันเดียวกัน)

รูปแบบผลที่ต้องเก็บใน raw/ptbi/<CODE>.json (คีย์ตามชื่อคอลัมน์ของผล):
  last, m (รายเดือน: ym|gross|disc|vat|qty|bills|days|member_tc|member_cards|target), d (รายวัน: MMdd|gross|disc|qty|bills|member_tc),
  p (สินค้า: ym|code|desc|type|unit|gross|qty), ln (ยอดสินค้า N รายเดือน — สถานีน้ำมัน), h (ชั่วโมง: hour|gross|bills),
  br, tb, sb (รหัสสาขาเพื่อตรวจว่า Model ไม่ปนสาขาอื่น), refreshed (UTC), lpk, cpk, vm (เฉพาะ LPG)
แล้วรัน python3 scripts/import_ptbi.py
"""
import json, sys

ST = "'Bill_Header'[Bill_Status] <> \"0002\""          # ไม่นับบิลยกเลิก (ตาม Measure Sales_Net / TC ในรายงานเดิม)
ON = "'S_Transaction_Detail'[ItemType] IN {\"O\",\"N\"}"  # สินค้าที่ขายจริง (ไม่รวมของแถม F/CF)


def measures(oil):
    qf = ", 'Product'[PRODUCT_TYPE] = \"O\"" if oil else ''   # น้ำมัน: ปริมาณเฉพาะเชื้อเพลิง ไม่รวมหล่อลื่น (หน่วยขวด/กระป๋อง)
    return {
        'g': f"CALCULATE(SUM('S_Transaction_Detail'[Goods_Amt]), {ST})",
        'd': f"CALCULATE(SUM('S_Transaction_Detail'[Disc_Amt]), {ST})",
        'v': f"CALCULATE(SUM('S_Transaction_Detail'[Tax_Amt]), {ST})",
        'q': f"CALCULATE(SUM('S_Transaction_Detail'[Sell_Qty]), {ST}, {ON}{qf})",
        'b': f"CALCULATE(DISTINCTCOUNT('S_Transaction_Detail'[Sale_ID]), {ST}, {ON})",
        'n': f"CALCULATE(DISTINCTCOUNT('S_Transaction_Detail'[CreateDate]), {ST}, {ON})",
        'mt': "CALCULATE(DISTINCTCOUNT('S_Transaction_Point'[S_Point_ID]), 'S_Transaction_Point'[Point_Status] = \"I00\")",
        'mc': "CALCULATE(DISTINCTCOUNT('S_Transaction_Point'[CARD_NO]), 'S_Transaction_Point'[Point_Status] = \"I00\")",
    }


def f2(x):
    return 'FORMAT(%s, "0.##")' % x


def build(kind, start):
    oil = kind.upper() == 'OIL'
    M = measures(oil)
    y, m, d = [int(x) for x in start.split('-')]
    s = 'DATE(%d,%d,%d)' % (y, m, d)
    last = "VAR _last = CALCULATE(MAX('S_Transaction_Detail'[CreateDate]), ALL('Calendar'))"
    monthly = (f"DEFINE {last}\nVAR _ym = SUMMARIZE(FILTER(ALL('Calendar'), 'Calendar'[Date] >= DATE(2025,1,1) && 'Calendar'[Date] <= EOMONTH(_last, 0)), 'Calendar'[Year], 'Calendar'[Month])\n"
               "VAR _t = ADDCOLUMNS(_ym, " + ', '.join('"%s", %s' % (k, M[k]) for k in ('g', 'd', 'v', 'q', 'b', 'n', 'mt', 'mc')) + ",\n"
               "  \"tg\", VAR y = 'Calendar'[Year] VAR mo = 'Calendar'[Month] RETURN CALCULATE(SUM('Target_Update'[Target]), 'Target_Update'[Year] = y, 'Target_Update'[Month] = mo))\n"
               "EVALUATE ROW(\"last\", FORMAT(_last, \"yyyy-MM-dd\"), \"m\", CONCATENATEX(FILTER(_t, NOT ISBLANK([g]) || NOT ISBLANK([tg])), [Year] & \"-\" & FORMAT([Month], \"00\") & \"|\" & "
               + ' & "|" & '.join([f2('[g]'), f2('[d]'), f2('[v]'), f2('[q]'), '[b]', '[n]', '[mt]', '[mc]', f2('[tg]')]) + ", \";\", [Year], ASC, [Month], ASC))")
    daily = (f"DEFINE {last}\nVAR _d = FILTER(VALUES('Calendar'[Date]), 'Calendar'[Date] >= {s} && 'Calendar'[Date] <= _last)\n"
             "VAR _t = ADDCOLUMNS(_d, " + ', '.join('"%s", %s' % (k, M[k]) for k in ('g', 'd', 'q', 'b', 'mt')) + ")\n"
             "EVALUATE ROW(\"d\", CONCATENATEX(_t, FORMAT('Calendar'[Date], \"MMdd\") & \"|\" & " + ' & "|" & '.join([f2('[g]'), f2('[d]'), f2('[q]'), '[b]', '[mt]']) + ", \";\", 'Calendar'[Date], ASC))")
    pfilt = '[g] <> 0 && [PRODUCT_TYPE] = "O"' if oil else '[g] <> 0'
    ln = ("VAR _n = CALCULATETABLE(ADDCOLUMNS(SUMMARIZE('S_Transaction_Detail', 'Calendar'[Year], 'Calendar'[Month]), \"g\", CALCULATE(SUM('S_Transaction_Detail'[Goods_Amt]), " + ST + ", 'Product'[PRODUCT_TYPE] = \"N\")), _win)\n") if oil else ''
    lncol = ' "ln", CONCATENATEX(_n, [Year] & "-" & FORMAT([Month], "00") & "|" & FORMAT([g], "0.##"), ";"),\n' if oil else ''
    detail = (f"DEFINE {last}\nVAR _win = FILTER(ALL('Calendar'[Date]), 'Calendar'[Date] >= {s} && 'Calendar'[Date] <= _last)\n"
              "VAR _p = CALCULATETABLE(ADDCOLUMNS(SUMMARIZE('S_Transaction_Detail', 'Calendar'[Year], 'Calendar'[Month], 'Product'[PRODUCT_CODE], 'Product'[PRODUCT_DESC], 'Product'[PRODUCT_TYPE], 'Product'[UNITS]), "
              f"\"g\", {M['g']}, \"q\", CALCULATE(SUM('S_Transaction_Detail'[Sell_Qty]), {ST}, {ON})), _win)\n" + ln +
              f"VAR _h = CALCULATETABLE(ADDCOLUMNS(VALUES('S_Transaction_Detail'[SaleHour]), \"g\", {M['g']}, \"b\", {M['b']}), _win)\n"
              "EVALUATE ROW(\n \"p\", CONCATENATEX(FILTER(_p, " + pfilt + "), [Year] & \"-\" & FORMAT([Month], \"00\") & \"|\" & [PRODUCT_CODE] & \"|\" & [PRODUCT_DESC] & \"|\" & [PRODUCT_TYPE] & \"|\" & [UNITS] & \"|\" & "
              + f2('[g]') + ' & "|" & ' + f2('[q]') + ", \";\"),\n" + lncol +
              " \"h\", CONCATENATEX(FILTER(_h, [g] <> 0), [SaleHour] & \"|\" & " + f2('[g]') + " & \"|\" & [b], \";\", [SaleHour], ASC),\n"
              " \"br\", CONCATENATEX('Branch', [Branch_Code] & \"|\" & [Branch_Name] & \"|\" & [Company_Code], \";\"),\n"
              " \"tb\", CONCATENATEX(VALUES('Target_Update'[BranchCode]), [BranchCode], \",\"),\n"
              " \"sb\", CONCATENATEX(VALUES('S_Transaction_Detail'[BRANCH_CODE]), [BRANCH_CODE], \",\"))")
    meta = 'EVALUATE ROW("refreshed", FORMAT(MAXX(INFO.PARTITIONS(), [RefreshedTime]), "yyyy-MM-dd HH:mm")'
    meta += ')' if oil else ', "lpk", [LitrePerKg_Selected], "cpk", [CostPerKg_Selected], "vm", CONCATENATEX(\'LPG_VendorMin\', [Phase] & "|" & [VendorMinKg], ";"))'
    return [monthly, daily, detail, meta]


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1].upper() not in ('LPG', 'OIL'):
        sys.exit(__doc__)
    print(json.dumps(build(sys.argv[1], sys.argv[2]), ensure_ascii=False))
