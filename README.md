# MESDB Core Framework (HTML5 + Python + MSSQL)

`database/schema_mssql.sql` 및 `database/seed_mssql.sql`의 실제 **MESDB** 스키마·저장프로시저에 맞춰 구성된 HTML5 + Python(FastAPI) + MSSQL MES 프레임워크입니다.

## 주요 반영 사항

1. **DB 대상 변경**: 기본 `MSSQL_DATABASE=MESDB` (`.env.example`, `app/core/config.py`)
2. **ORM 모델 1:1 매핑** (`app/models/mes_models.py`):
   - 기준정보: `Factory`, `Line`, `Process`, `Routing`, `RoutingProcess`, `Management`, `ManagementSpec`, `Spec`, `Employee`, `Defect`, `Alarm`, `Code`
   - 생산/추적: `InputPlan`, `LastSerial`, `Lot`, `LotStop`, `ProcessResult`, `DefectResult`, `SpecResult`
   - 설비: `Machine`, `MachineStop`, `MachineLoss`
   - 자재/BOM: `Material`, `WhereHouse`, `MaterialInventory`, `BillOfMaterial`
3. **MSSQL 저장프로시저 연동** (`app/services/mes_service.py`):
   - `DB_TYPE=mssql`일 때 아래 저장프로시저를 직접 호출해 기존 트랜잭션·이력·자재소진·KPI 로직을 그대로 유지합니다.
     - `dbo.InputPlan_Save`
     - `dbo.Lot_Create`
     - `dbo.Lot_Process_Run`
     - `dbo.LotStop_Stop` / `dbo.LotStop_Release`
     - `dbo.MachineStop_Stop` / `dbo.MachineStop_Release`
     - `dbo.SpecResult_Save`
   - `DB_TYPE=sqlite`로 전환하면 동일한 흐름을 Python으로 모사해 MSSQL 없이도 빠르게 UI/API를 테스트할 수 있습니다.

## MSSQL Drive 확인
```powershell
.\.venv\Scripts\Activate.ps1                                                                                        
python -c "import pyodbc; print(pyodbc.drivers())"
```

## TESTDB SQL 구조 편집

TESTDB의 테이블 및 저장 프로시저 정의를 객체별 파일로 관리하려면 [`database/testdb_snapshot`](database/testdb_snapshot/README.md)을 사용합니다. 테이블은 `tables/<schema>/`, 저장 프로시저는 `stored_procedures/<schema>/`에 있으며, 다시 읽어 갱신할 때는 `.env`가 TESTDB를 가리키는지 확인한 뒤 다음 명령을 실행합니다.

```powershell
.\.venv\Scripts\python.exe database\export_testdb_schema.py
```

내보내기 스크립트는 TESTDB 메타데이터만 조회하며, DB 데이터나 스키마를 수정하지 않습니다.

## 최초 실행 방법

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# .env 에서 MSSQL_SERVER, MSSQL_USER, MSSQL_PASSWORD 등을 환경에 맞게 수정
python run.py
```
## 두번째 이후 실행 방법

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```

- 웹 화면: `http://localhost:8000`
- Swagger API 문서: `http://localhost:8000/docs`
- DB 연결 점검: `http://localhost:8000/api/health`

## 소스제어 : https://github.com/junipa7/MES_Developer
## Prompt
1. UI는 html5 Application은 파이썬 DB는 mssql로 MES를 개발하기 위한 기본 프레임워크를 만들어줘
2. database 폴더 밑에 내용을 수정했습니다. 여기에 맞추어 프로그램을 수정해 주세요
3. 매뉴를 선택하면 새로운 탭이 만들어져 UI가 탭에 표시가 되도록하고 최대 탭은 20개까지만 생성이 가능하도록 제한
4. Database에서 dbo.process 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
5. Database에서 dbo.Factory 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
   -> 취소
6. dbo.Factory 테이블을 스프레드시트 형태로 조회·편집하고, 추가 / 저장 / 삭제 / Excel Upload 기능을 사용할 수 있는 공장 관리 (공장 관리 (Factory)) 화면과 API를 구현하고 검색 옵션은 없이 항상 전체를 표시
7. 화면의 아래쪽에 실행된 log나 에러내용이 자세하게 표시되는 이력표시창을 추가해줘
8. 기준정보 매뉴의 관리번호/불량코드/알람코드를 새로만든 "공정 관리(Process)"매뉴처럼 각각의 매뉴로 각 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
9. 실행 이력/에러 로그 표시할때 Key가 되는 내용도 같이 표시해서 변경된 내용을 바로 알수 있도록 수정해줘.
10. 자재재고/BOM 매뉴의 창고별 자재재고/관리번호별 BOM을 각각 "공정 관리(Process)"매뉴처럼 각각의 매뉴로 각 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
11. 관리번호별 BOM의 조회회면 왼쪽에는 관리번호 사양을 종으로 표시하고 오른쪽 dbo.BillOfMaterial은 Tree구조로 표시하도록 수정해줘
12. 관리번호 (dbo.Management)매뉴에 "BOM"버튼을 추가하고 기종을 선택하고 "BOM" 버튼을 누르면 "관리번호별 BOM"매뉴로 관리번호가 전달되어 
13. dbo.BillOfMaterial Tree에서 관리번호와 Seq는 삭제하고 자재 종류표시 Lv자리에는 Level이 표시 되도록 수정 Level은 Root가 1이고 한단계씩 하위로 내려가면 1이 증가됨
14. 자재그룹 매뉴 밑에 자재이동 매뉴를 만들고 이동전 창고/이동후 창고/대상기종 콤보박스로 선택하면 BOM에 등록된 자재리스트를 보여주고 이동할 수량을 입력받아 저장버튼을 누르면 기능이 실행되도록 만들어줘
15. 자재이동 매뉴에서 BOM 자재 목록 · 이동 수량 입력에는 ROH만 나타나도록 수정하고 이동전 재고가 이동수량보다 작으면 에러표시
16. LOT 추적·실적에서 실적처리버튼을 누르면 검사실적을 입력하는 공정이면 검사실적을 먼저 입력할수 있도록 수정
