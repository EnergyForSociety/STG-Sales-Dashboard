# PT Business Intelligence — เอกสารประกอบ (v1.0 · Phase 1)

หน้าใหม่ **การขาย › PT Business Intelligence** (`#/PTBusinessIntelligence`) รวมยอดขายหน้าสถานี PT จาก Power BI (POS) 20 สาขา เพื่อให้ CEO ดูภาพรวม เทียบสาขา ติดตามเป้า และเห็นความเสี่ยงได้ในเว็บเดียว โดยไม่ต้องเปิด Power BI ทีละรายงาน

| # | Deliverable | ไฟล์ |
|---|---|---|
| 1 | Existing System Impact Assessment | PTBI-IMPACT-ASSESSMENT.md |
| 2 | Semantic Model Inventory | PTBI-MODEL-INVENTORY.md |
| 3 | Branch Mapping Matrix | PTBI-BRANCH-MAPPING.md |
| 4 | KPI Data Dictionary | PTBI-KPI-DICTIONARY.md |
| 5 | Branch Capability Mapping | PTBI-BRANCH-CAPABILITY.md |
| 6 | Power BI Data Adapter | PTBI-DATA-ADAPTER.md · `scripts/ptbi_queries.py` · `scripts/import_ptbi.py` |
| 7 | Data Integration Architecture + รอบอัปเดตข้อมูล | PTBI-DATA-INTEGRATION.md |
| 8 | PT Business Intelligence UI | PTBI-UI.md |
| 9 | Executive Insight Module | PTBI-INSIGHT-MODULE.md |
| 10 | Data Validation Report | PTBI-VALIDATION-REPORT.md · `scripts/validate_ptbi.py` |
| 11 | Security Validation Report | PTBI-SECURITY-REPORT.md |
| 12 | UAT Checklist | PTBI-UAT-CHECKLIST.md |
| 13 | Changed Files Summary | PTBI-CHANGED-FILES.md |
| 14 | Deployment Checklist | PTBI-DEPLOYMENT-CHECKLIST.md |
| 15 | Rollback Plan | PTBI-ROLLBACK-PLAN.md |
| 16 | Future Automation Roadmap | PTBI-AUTOMATION-ROADMAP.md |

เอกสารทุกไฟล์ไม่มีตัวเลขยอดขาย กุญแจ หรือ Credentials · ตัวเลขจริงอยู่ใน `data/` และ `raw/` (ไม่ขึ้น Git) และใน `site/data.enc.js` (เข้ารหัส)
