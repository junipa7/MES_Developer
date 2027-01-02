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
     - `dbo.MaterialInventory_Create` (입고처리)
   - `DB_TYPE=sqlite`로 전환하면 동일한 흐름을 Python으로 모사해 MSSQL 없이도 빠르게 UI/API를 테스트할 수 있습니다.

## 추가된 기능

### 공통 UI

- **Siemens iX 스타일**: 전체 화면에 적용했으며, 오른쪽 위 버튼으로 라이트/다크 테마를 바꿉니다.
- **메뉴 숨기기**: 왼쪽 위 버튼으로 메뉴를 숨기거나 표시합니다.
- **Source Download**: 헤더의 버튼을 누르면 GitHub 저장소로 이동합니다.
- **컬럼 정렬**: 스프레드시트의 컬럼 제목을 누를 때마다 오름차순 → 내림차순 → 원래 순서로 바뀝니다. BOM은 트리 구조를 유지하도록 같은 상위 자재 안에서만 정렬합니다.
- **대시보드**: 기종별 일별 투입량과 공정별 일별 생산실적을 최근 일자부터 표시합니다.

### 추가된 화면

| 메뉴 | 내용 |
|---|---|
| 품질 > 불량율 조회 | 기간·공장·라인·공정·관리번호별 투입수, 양품수, 불량수, 불량율 |
| 설비 > 설비 중지 조회 | 기간·공장·라인·공정·설비별 중지사유와 중지시간. 해제되지 않은 중지는 현재시간 기준으로 계산 |
| 설비 > 기준정보 > 설비 관리 | `dbo.Machine` 조회(공장·라인·공정), 추가, 저장, 삭제, Excel Upload |
| 자재 > 입고처리 | 기종의 BOM 원자재를 통합창고에 입고 |
| 시스템 > 자동 생산 처리 | 투입된 LOT의 공정실적을 서버가 자동으로 처리 |

**설비 관리**
- 상태(Status)는 실적 처리와 설비 중지/해제에서만 바뀌므로 읽기 전용입니다.
- 대기(WAIT) 상태가 아니거나 공정실적·중지 이력이 있는 설비는 삭제할 수 없습니다.

**입고처리**
- 창고 관리에 이름이 `통합창고`이고 유형이 `원자재창고`인 창고가 있어야 합니다.
- 기종과 수량을 입력하면 자재별 필요 수량(BOM 소요량 × 수량)이 계산되며, 직접 수정할 수도 있습니다. 원자재(ROH)만 표시합니다.
- `재고와의 차이만 입고`와 `전체 수량 입고` 중에서 선택합니다. 한 자재라도 실패하면 전체가 취소됩니다.

### 자동 생산 처리

> **주의**: 시작하면 생성·진행 상태의 모든 LOT에 실적이 저장되고 설비가 임의로 중지/해제됩니다. 실제 운영 데이터에는 사용하지 마세요.

| 설정 | 기본값 | 설명 |
|---|---|---|
| 시작 ~ 완료 | 2 ~ 5분 | LOT의 작업 시작과 완료 사이의 시간 |
| 불량율 | 2% | 완료 작업에서 제품마다 불량이 될 확률. 불량코드가 등록된 공정에만 적용 |
| 설비 고장 발생 | 켜짐 | 임의의 설비를 고장(중지)낸 뒤 해제 |
| 고장 간격 | 10 ~ 30분 | 공장 전체 기준의 고장 발생 간격 |
| 복구 시간 | 3 ~ 10분 | 고장 발생부터 해제까지의 시간 |

- 검사공정은 기종별 사양의 기준값을 그대로 입력하고 OK로 저장합니다. 이미 입력된 검사실적은 바꾸지 않습니다.
- 검사공정에 기종별 사양이 등록되어 있지 않으면 `검사 실적을 먼저 입력하세요` 오류가 납니다. **기종별 사양입력**에서 먼저 등록하세요.
- 자동으로 저장한 실적과 설비 중지의 작업자는 `AUTO`입니다.
- 사용자가 직접 중지한 설비는 해제하지 않습니다. 자동 처리를 중지하면 자동으로 낸 고장은 모두 해제됩니다.
- 서버를 재시작하면 중지 상태가 되며 설정도 기본값으로 돌아갑니다. 화면에서 다시 시작하세요.
- 서버 프로세스 안에서 실행되므로 서버는 워커 1개로 실행해야 합니다.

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

## 공정 삭제 SQL

[`database/maintenance/remove_processes.sql`](database/maintenance/remove_processes.sql)은 공정 21, 31, 32, 33, 41, 61, 71, 72를 삭제하고 라우팅, LOT, 설비, 기종별 사양을 함께 정리합니다.

1. MES 서버를 중지하고 DB를 백업합니다.
2. 그대로 실행하면(`@DryRun = 1`) 결과만 보여주고 모두 되돌립니다.
3. 결과를 확인한 뒤 `@DryRun = 0`으로 바꿔 실행하면 실제로 반영됩니다. 변경 전 데이터는 `dbo.BK_ProcRemove_*` 테이블에 남습니다.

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
17. 매뉴 숨기기 기능을 만들어줘
18. Siemens iX 스타일로 전체를 고쳐줘
19. MESDB Core HTML5 · Python · MSSQL 옆에 "Source Download" 버튼을 만들고 누르면 https://github.com/junipa7/MES_Developer 로 연결
20. 품질 그룹 밑에 불량율 조회 UI를 생성 - 기간, 공장, 라인, 공정, 관리번호를 조회 옵션으로 적용 - 투입수, 양품수, 불량수 불량율 표시
21. 설비 그룹 밑에 설비 중지 조회 UI를 생성 - 기간, 공장, 라인, 공정, 설비를 조회 옵션으로 적용 - 중지사유, 중지시간 표시(해제되지 않은 중지는 현재시간 기준으로 계산)
22. 매뉴의 마지막에 시스템 그룹을 만들고 투입된 Lot에 대하여 생산 실적을 자동으로 처리하는 기능을 만들어줘. - Lot의 시작과 완료사이에는 2분 ~ 5분 사이의 시간 차이를 주고 UI에서 설정할수 있도록 만듬.
23. 불량율 설정도 추가해주고 설비도 랜덤하게 고장이 발생했다가 해제하게 해줘
24. Database에서 dbo.Machine 테이블을 읽어서 spreadsheet 형태로 표시하고 추가, 삭제, Excel Upload 버튼을 만들어 기능을 구현
25. 대시보드에서 "기종별 일별 투입량"과 "공정별 일별 생산실적"의 일자를 역순으로 표시
26. 자재 그룹 밑에 입고처리 UI를 생성 - 입고는 통합창고만 가능 - 기종을 선택하면 BOM의 자재를 표시 - 수량을 지정하면 자재별 수량에 반영 - 기존 재고와 차이만 입고할것인지 전체를 모두 입고할것인지 선택 - 선택후 저장을 누르면 통합창고에 입고처리
27. 설비 관리에 공장, 라인, 공정 조회 옵션 추가
28. 모든 SpreadSheet는 컬럼을 마우스로 누르면 Sorting기능 추가
29. 자동 생산 처리에서 검사실적을 입력해야 하는 경우 모두 OK가 되도록 기준값을 그대로 다시 입력
30. 21, 31, 32, 33, 41, 61, 71, 72 공정을 삭제하기위한 관련된 테이블에 대한 수정 SQL을 만들어줘
