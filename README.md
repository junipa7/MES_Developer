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

## Home위치에 .env 생성 방법

```powershell
# 애플리케이션 설정
APP_NAME=MES Core Framework
APP_ENV=development
APP_HOST=0.0.0.0
APP_PORT=8000

# 데이터베이스 설정
# 운영/실제 개발: mssql | 로컬 빠른 데모 테스트(MSSQL 미설치 시): sqlite
DB_TYPE=mssql

# MSSQL 연결 정보 (DB_TYPE=mssql 일 때 사용)
MSSQL_SERVER={Database Server Address}
MSSQL_PORT={Database Port number}
MSSQL_DATABASE={Database Name}
MSSQL_USER={Database Login ID}
MSSQL_PASSWORD={Databse Login Password}
MSSQL_DRIVER=ODBC Driver 18 for SQL Server
MSSQL_TRUST_CERT=yes

# SQLite 데모 DB 경로 (DB_TYPE=sqlite 일 때 사용)
SQLITE_PATH=./mes_dev.db

# CORS 허용 도메인 (쉼표 구분)
CORS_ORIGINS=*
```
## 실행 방법

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# .env 에서 MSSQL_SERVER, MSSQL_USER, MSSQL_PASSWORD 등을 환경에 맞게 수정
python run.py
```

- 웹 화면: `http://localhost:8000`
- Swagger API 문서: `http://localhost:8000/docs`
- DB 연결 점검: `http://localhost:8000/api/health`

## 소스제어 : https://github.com/junipa7/MES_Developer
## Prompt
1. UI는 html5 Application은 파이썬 DB는 mssql로 MES를 개발하기 위한 기본 프레임워크를 만들어줘
2. database 폴더 밑에 내용을 수정했습니다. 여기에 맞추어 프로그램을 수정해 주세요
3. Database에서 dbo.process 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
4. Database에서 dbo.Factory 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
   -> 취소
5. dbo.Factory 테이블을 스프레드시트 형태로 조회·편집하고, 추가 / 저장 / 삭제 / Excel Upload 기능을 사용할 수 있는 공장 관리 (공장 관리 (Factory)) 화면과 API를 구현하고 검색 옵션은 없이 항상 전체를 표시
6. 화면의 아래쪽에 실행된 log나 에러내용이 자세하게 표시되는 이력표시창을 추가해줘
7. 기준정보 매뉴의 관리번호/불량코드/알람코드를 새로만든 "공정 관리(Process)"매뉴처럼 각각의 매뉴로 각 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
8. 실행 이력/에러 로그 표시할때 Key가 되는 내용도 같이 표시해서 변경된 내용을 바로 알수 있도록 수정해줘.
9. 자재재고/BOM 매뉴의 창고별 자재재고/관리번호별 BOM을 각각 "공정 관리(Process)"매뉴처럼 각각의 매뉴로 각 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현