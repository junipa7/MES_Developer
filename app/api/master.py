"""MESDB 기준정보 및 자재/BOM 조회 API."""
import csv
import io
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.mes_models import (
    Alarm,
    BillOfMaterial,
    Defect,
    Employee,
    Factory,
    Line,
    Management,
    ManagementSpec,
    Material,
    MaterialInventory,
    Process,
    Routing,
    RoutingProcess,
    Spec,
    WhereHouse,
)
from app.schemas.mes_schemas import (
    AlarmBulkSaveRequest,
    AlarmSaveRequest,
    BomBulkSaveRequest,
    BomSaveRequest,
    DefectBulkSaveRequest,
    DefectSaveRequest,
    EmployeeBulkSaveRequest,
    EmployeeSaveRequest,
    FactoryBulkSaveRequest,
    FactorySaveRequest,
    LineBulkSaveRequest,
    LineSaveRequest,
    MachineBulkSaveRequest,
    MachineSaveRequest,
    ManagementBulkSaveRequest,
    ManagementSaveRequest,
    ManagementSpecBulkSaveRequest,
    ManagementSpecSaveRequest,
    MaterialBulkSaveRequest,
    MaterialSaveRequest,
    MaterialInventoryBulkSaveRequest,
    MaterialInventorySaveRequest,
    MaterialMoveExecuteRequest,
    MaterialReceiptRequest,
    ProcessBulkSaveRequest,
    ProcessSaveRequest,
    RoutingBulkSaveRequest,
    RoutingProcessBulkSaveRequest,
    RoutingProcessSaveRequest,
    RoutingSaveRequest,
    SpecBulkSaveRequest,
    SpecSaveRequest,
    WhereHouseBulkSaveRequest,
    WhereHouseSaveRequest,
)
from app.services import mes_service

router = APIRouter(prefix="/api", tags=["Master Data"])


@router.get("/codes")
def list_codes(
    key_id: str = Query(..., description="dbo.Code.KeyID (예: Process.Type)"),
    include_all: bool = Query(False, description="앞에 '전체' 항목 추가 여부"),
    db: Session = Depends(get_db),
):
    return mes_service.list_codes(db, key_id=key_id, include_all=include_all)


@router.get("/factories")
def list_factories(db: Session = Depends(get_db)):
    return mes_service.list_factories(db)


@router.post("/factories")
def save_factory(payload: FactorySaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_factory(db, payload)


@router.post("/factories/bulk")
def save_factories_bulk(payload: FactoryBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_factory(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Factory": row.Factory, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Factory": row.Factory, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/factories/{factory_code}")
def delete_factory(factory_code: int, db: Session = Depends(get_db)):
    return mes_service.delete_factory(db, factory_code=factory_code)


@router.get("/factories/excel-template")
def download_factory_template():
    headers = ["Factory", "Name", "EventUser"]
    sample = [4, "인천1공장", "SYSTEM"]
    try:
        from openpyxl import Workbook

        wb = Workbook()
        ws = wb.active
        ws.title = "Factory"
        ws.append(headers)
        ws.append(sample)
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="factory_template.xlsx"'},
        )
    except ImportError:
        text_buf = io.StringIO()
        writer = csv.writer(text_buf)
        writer.writerow(headers)
        writer.writerow(sample)
        return StreamingResponse(
            io.BytesIO(text_buf.getvalue().encode("utf-8-sig")),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="factory_template.csv"'},
        )


def _normalize_factory_header(h: object) -> str:
    key = str(h or "").strip().lower().replace(" ", "")
    mapping = {
        "factory": "Factory",
        "공장": "Factory",
        "공장코드": "Factory",
        "name": "Name",
        "공장명": "Name",
        "이름": "Name",
        "eventuser": "EventUser",
        "작업자": "EventUser",
        "사용자": "EventUser",
    }
    return mapping.get(key, str(h or "").strip())


@router.post("/factories/excel-upload")
async def upload_factory_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    filename = (file.filename or "").lower()
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="빈 파일입니다.")

    parsed_rows: list[dict] = []
    if filename.endswith((".xlsx", ".xlsm")):
        try:
            from openpyxl import load_workbook
        except ImportError as exc:
            raise HTTPException(
                status_code=500,
                detail="서버에 openpyxl 패키지가 설치되어 있지 않습니다. `pip install openpyxl` 실행 후 다시 시도하세요.",
            ) from exc

        wb = load_workbook(io.BytesIO(raw), data_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            raise HTTPException(status_code=400, detail="엑셀 시트에 데이터가 없습니다.")
        headers = [_normalize_factory_header(h) for h in all_rows[0]]
        for r in all_rows[1:]:
            if not any(v is not None and str(v).strip() != "" for v in r):
                continue
            parsed_rows.append(dict(zip(headers, r)))
    elif filename.endswith(".csv"):
        text_content = raw.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text_content))
        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV 헤더가 없습니다.")
        for r in reader:
            if not any(v is not None and str(v).strip() != "" for v in r.values()):
                continue
            parsed_rows.append({_normalize_factory_header(k): v for k, v in r.items()})
    else:
        raise HTTPException(status_code=400, detail="지원하는 파일 형식은 .xlsx, .xlsm, .csv 입니다.")

    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            factory_val = int(float(str(row.get("Factory", "")).strip()))
            name_val = str(row.get("Name", "")).strip()
            user_val = str(row.get("EventUser") or event_user).strip() or event_user

            payload = FactorySaveRequest(
                Factory=factory_val,
                Name=name_val,
                EventUser=user_val,
            )
            mes_service.save_factory(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})

    return {
        "ok": len(errors) == 0,
        "total": len(parsed_rows),
        "saved": saved,
        "failed": len(errors),
        "errors": errors,
    }


@router.get("/lines")
def list_lines(factory: Optional[int] = Query(None), db: Session = Depends(get_db)):
    factories = {row.Factory: row.Name for row in db.query(Factory).all()}
    query = db.query(Line)
    if factory is not None:
        query = query.filter(Line.Factory == factory)
    return [
        {"Line": ln.Line, "Factory": ln.Factory, "FactoryName": factories.get(ln.Factory, str(ln.Factory)), "Name": ln.Name,
         "EventTime": ln.EventTime.isoformat() if ln.EventTime else None, "EventUser": ln.EventUser}
        for ln in query.order_by(Line.Factory.asc(), Line.Line.asc()).all()
    ]


@router.post("/lines")
def save_line(payload: LineSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_line(db, payload)


@router.post("/lines/bulk")
def save_lines_bulk(payload: LineBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_line(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Factory": row.Factory, "Line": row.Line, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Factory": row.Factory, "Line": row.Line, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/lines/{line_code}")
def delete_line(line_code: int, db: Session = Depends(get_db)):
    return mes_service.delete_line(db, line_code=line_code)


@router.get("/lines/excel-template")
def download_line_template():
    return _build_excel_template("Line", "line_template", ["Line", "Factory", "Name", "EventUser"],
                                 [1, 1, "조립1라인", "SYSTEM"])


_LINE_HEADER_MAP = {
    "line": "Line", "라인": "Line", "라인코드": "Line",
    "factory": "Factory", "공장": "Factory", "공장코드": "Factory",
    "name": "Name", "이름": "Name", "라인명": "Name",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.post("/lines/excel-upload")
async def upload_line_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _LINE_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = LineSaveRequest(
                Line=int(float(_cell_str(row, "Line"))),
                Factory=int(float(_cell_str(row, "Factory"))),
                Name=_cell_str(row, "Name"),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_line(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved,
            "failed": len(errors), "errors": errors}


@router.get("/processes")
def list_processes(
    gubun: str = Query("전체", description="dbo.Process_Select @Gubun"),
    db: Session = Depends(get_db),
):
    return mes_service.select_processes(db, gubun=gubun)


@router.post("/processes")
def save_process(payload: ProcessSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_process(db, payload)


@router.post("/processes/bulk")
def save_processes_bulk(payload: ProcessBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_process(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Process": row.Process, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Process": row.Process, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/processes/{process_code}")
def delete_process(process_code: int, db: Session = Depends(get_db)):
    return mes_service.delete_process(db, process_code=process_code)


@router.get("/processes/excel-template")
def download_process_template():
    headers = ["Process", "Name", "Work", "Type", "MachineFlag", "EventUser"]
    sample = [110, "샘플공정", "완료", "작업공정", "Y", "SYSTEM"]
    try:
        from openpyxl import Workbook

        wb = Workbook()
        ws = wb.active
        ws.title = "Process"
        ws.append(headers)
        ws.append(sample)
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="process_template.xlsx"'},
        )
    except ImportError:
        text_buf = io.StringIO()
        writer = csv.writer(text_buf)
        writer.writerow(headers)
        writer.writerow(sample)
        return StreamingResponse(
            io.BytesIO(text_buf.getvalue().encode("utf-8-sig")),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="process_template.csv"'},
        )


def _normalize_header(h: object) -> str:
    key = str(h or "").strip().lower().replace(" ", "")
    mapping = {
        "process": "Process",
        "공정": "Process",
        "공정코드": "Process",
        "name": "Name",
        "공정명": "Name",
        "work": "Work",
        "작업": "Work",
        "작업구분": "Work",
        "type": "Type",
        "유형": "Type",
        "공정유형": "Type",
        "machineflag": "MachineFlag",
        "설비": "MachineFlag",
        "설비사용": "MachineFlag",
        "설비플래그": "MachineFlag",
        "eventuser": "EventUser",
        "작업자": "EventUser",
        "사용자": "EventUser",
    }
    return mapping.get(key, str(h or "").strip())


@router.post("/processes/excel-upload")
async def upload_process_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    filename = (file.filename or "").lower()
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="빈 파일입니다.")

    parsed_rows: list[dict] = []
    if filename.endswith((".xlsx", ".xlsm")):
        try:
            from openpyxl import load_workbook
        except ImportError as exc:
            raise HTTPException(
                status_code=500,
                detail="서버에 openpyxl 패키지가 설치되어 있지 않습니다. `pip install openpyxl` 실행 후 다시 시도하세요.",
            ) from exc

        wb = load_workbook(io.BytesIO(raw), data_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            raise HTTPException(status_code=400, detail="엑셀 시트에 데이터가 없습니다.")
        headers = [_normalize_header(h) for h in all_rows[0]]
        for r in all_rows[1:]:
            if not any(v is not None and str(v).strip() != "" for v in r):
                continue
            parsed_rows.append(dict(zip(headers, r)))
    elif filename.endswith(".csv"):
        text_content = raw.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text_content))
        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV 헤더가 없습니다.")
        for r in reader:
            if not any(v is not None and str(v).strip() != "" for v in r.values()):
                continue
            parsed_rows.append({_normalize_header(k): v for k, v in r.items()})
    else:
        raise HTTPException(status_code=400, detail="지원하는 파일 형식은 .xlsx, .xlsm, .csv 입니다.")

    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            process_val = int(float(str(row.get("Process", "")).strip()))
            name_val = str(row.get("Name", "")).strip()
            work_val = str(row.get("Work", "")).strip()
            type_val = str(row.get("Type", "")).strip()
            flag_raw = str(row.get("MachineFlag", "N")).strip().upper()
            flag_val = "Y" if flag_raw in ("Y", "YES", "1", "TRUE") else "N"
            user_val = str(row.get("EventUser") or event_user).strip() or event_user

            payload = ProcessSaveRequest(
                Process=process_val,
                Name=name_val,
                Work=work_val,
                Type=type_val,
                MachineFlag=flag_val,
                EventUser=user_val,
            )
            mes_service.save_process(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})

    return {
        "ok": len(errors) == 0,
        "total": len(parsed_rows),
        "saved": saved,
        "failed": len(errors),
        "errors": errors,
    }


@router.get("/routings")
def list_routings(db: Session = Depends(get_db)):
    return mes_service.list_routings(db)


@router.post("/routings/bulk")
def save_routings_bulk(payload: RoutingBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_routing(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Routing": row.Routing, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Routing": row.Routing, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_ROUTING_HEADER_MAP = {
    "routing": "Routing", "라우팅": "Routing", "라우팅코드": "Routing", "라우팅번호": "Routing",
    "name": "Name", "라우팅명": "Name", "이름": "Name",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/routings/excel-template")
def download_routing_template():
    return _build_excel_template("Routing", "routing_template", ["Routing", "Name", "EventUser"], [200, "샘플 라우팅", "SYSTEM"])


@router.post("/routings/excel-upload")
async def upload_routing_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _ROUTING_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = RoutingSaveRequest(
                Routing=int(float(_cell_str(row, "Routing"))),
                Name=_cell_str(row, "Name"),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_routing(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/routings/{routing_code}")
def delete_routing(routing_code: int, db: Session = Depends(get_db)):
    return mes_service.delete_routing(db, routing_code=routing_code)


@router.get("/routing-processes")
def list_routing_processes(
    routing: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    if routing is not None:
        return mes_service.list_routing_processes(db, routing)
    procs = {p.Process: p.Name for p in db.query(Process).all()}
    routings = {r.Routing: r.Name for r in db.query(Routing).all()}
    q = db.query(RoutingProcess)
    rows = q.order_by(RoutingProcess.Routing.asc(), RoutingProcess.RoutingNo.asc()).all()
    return [
        {
            "RoutingNo": r.RoutingNo,
            "Routing": r.Routing,
            "RoutingName": routings.get(r.Routing, str(r.Routing)),
            "Process": r.Process,
            "ProcessName": procs.get(r.Process, str(r.Process)),
            "Work": r.Work,
            "PrevNo": r.PrevNo,
            "NextNo": r.NextNo,
            "ReworkNo": r.ReworkNo,
            "PlanLeadTime": r.PlanLeadTime,
            "EventTime": r.EventTime.isoformat() if r.EventTime else None,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


@router.post("/routing-processes/bulk")
def save_routing_processes_bulk(payload: RoutingProcessBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_routing_process(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "RoutingNo": row.RoutingNo, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "RoutingNo": row.RoutingNo, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_ROUTING_PROCESS_HEADER_MAP = {
    "routingno": "RoutingNo", "라우팅공정번호": "RoutingNo", "순번": "RoutingNo",
    "process": "Process", "공정": "Process", "공정코드": "Process",
    "work": "Work", "작업": "Work", "작업구분": "Work",
    "prevno": "PrevNo", "이전라우팅공정번호": "PrevNo", "이전번호": "PrevNo",
    "nextno": "NextNo", "다음라우팅공정번호": "NextNo", "다음번호": "NextNo",
    "reworkno": "ReworkNo", "재작업라우팅공정번호": "ReworkNo", "재작업번호": "ReworkNo",
    "planleadtime": "PlanLeadTime", "표준시간": "PlanLeadTime", "계획리드타임": "PlanLeadTime",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/routing-processes/excel-template")
def download_routing_process_template():
    headers = ["RoutingNo", "Process", "Work", "PrevNo", "NextNo", "ReworkNo", "PlanLeadTime", "EventUser"]
    sample = [0, 10, "시작", 0, 0, 0, 0, "SYSTEM"]
    return _build_excel_template("RoutingProcess", "routing_process_template", headers, sample)


@router.post("/routing-processes/excel-upload")
async def upload_routing_process_excel(
    routing: int = Query(..., ge=1),
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _ROUTING_PROCESS_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = RoutingProcessSaveRequest(
                RoutingNo=int(float(_cell_str(row, "RoutingNo", "0") or "0")),
                Routing=routing,
                Process=int(float(_cell_str(row, "Process"))),
                Work=_cell_str(row, "Work"),
                PrevNo=int(float(_cell_str(row, "PrevNo", "0") or "0")),
                NextNo=int(float(_cell_str(row, "NextNo", "0") or "0")),
                ReworkNo=int(float(_cell_str(row, "ReworkNo", "0") or "0")),
                PlanLeadTime=int(float(_cell_str(row, "PlanLeadTime", "0") or "0")),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_routing_process(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/routing-processes/{routing_code}/{routing_no}")
def delete_routing_process(routing_code: int, routing_no: int, db: Session = Depends(get_db)):
    return mes_service.delete_routing_process(db, routing_no=routing_no, routing_code=routing_code)


def _build_excel_template(sheet_name: str, filename_stem: str, headers: list[str], sample: list):
    try:
        from openpyxl import Workbook

        wb = Workbook()
        ws = wb.active
        ws.title = sheet_name
        ws.append(headers)
        ws.append(sample)
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename_stem}.xlsx"'},
        )
    except ImportError:
        text_buf = io.StringIO()
        writer = csv.writer(text_buf)
        writer.writerow(headers)
        writer.writerow(sample)
        return StreamingResponse(
            io.BytesIO(text_buf.getvalue().encode("utf-8-sig")),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{filename_stem}.csv"'},
        )


def _parse_upload_rows(filename: str, raw: bytes, header_map: dict[str, str]) -> list[dict]:
    if not raw:
        raise HTTPException(status_code=400, detail="빈 파일입니다.")

    def norm(h: object) -> str:
        key = str(h or "").strip().lower().replace(" ", "")
        return header_map.get(key, str(h or "").strip())

    parsed_rows: list[dict] = []
    fname = (filename or "").lower()
    if fname.endswith((".xlsx", ".xlsm")):
        try:
            from openpyxl import load_workbook
        except ImportError as exc:
            raise HTTPException(
                status_code=500,
                detail="서버에 openpyxl 패키지가 설치되어 있지 않습니다. `pip install openpyxl` 실행 후 다시 시도하세요.",
            ) from exc

        wb = load_workbook(io.BytesIO(raw), data_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            raise HTTPException(status_code=400, detail="엑셀 시트에 데이터가 없습니다.")
        headers = [norm(h) for h in all_rows[0]]
        for r in all_rows[1:]:
            if not any(v is not None and str(v).strip() != "" for v in r):
                continue
            parsed_rows.append(dict(zip(headers, r)))
    elif fname.endswith(".csv"):
        text_content = raw.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text_content))
        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV 헤더가 없습니다.")
        for r in reader:
            if not any(v is not None and str(v).strip() != "" for v in r.values()):
                continue
            parsed_rows.append({norm(k): v for k, v in r.items()})
    else:
        raise HTTPException(status_code=400, detail="지원하는 파일 형식은 .xlsx, .xlsm, .csv 입니다.")
    return parsed_rows


def _cell_str(row: dict, key: str, default: str = "") -> str:
    val = row.get(key)
    if val is None:
        return default
    return str(val).strip()


# ---------- 관리번호 (dbo.Management) ----------
_MGMT_HEADER_MAP = {
    "management": "Management", "관리번호": "Management",
    "name": "Name", "제품명": "Name", "품목명": "Name",
    "routing": "Routing", "라우팅": "Routing",
    "customer": "Customer", "고객": "Customer", "고객사": "Customer", "고객명": "Customer",
    "memory": "Memory", "메모리": "Memory",
    "pcb": "PCB",
    "lens": "Lens", "렌즈": "Lens",
    "battery": "Battery", "배터리": "Battery",
    "cpu": "CPU",
    "screen": "Screen", "화면": "Screen", "디스플레이": "Screen",
    "lotsize": "LotSize", "로트사이즈": "LotSize", "lot크기": "LotSize",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/managements")
def list_managements(
    management: str = Query("전체", description="dbo.Management_Select @Management"),
    db: Session = Depends(get_db),
):
    return mes_service.select_managements(db, management=management)


@router.post("/managements")
def save_management(payload: ManagementSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_management(db, payload)


@router.post("/managements/bulk")
def save_managements_bulk(payload: ManagementBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_management(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Management": row.Management, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Management": row.Management, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/managements/excel-template")
def download_management_template():
    headers = ["Management", "Name", "Routing", "Customer", "Memory", "PCB", "Lens", "Battery", "CPU", "Screen", "LotSize", "EventUser"]
    sample = ["", "샘플스마트폰", 100, "삼성", "256G", "HDI", "DUAL", "4000mAh", "Snapdragon", "6.1", 100, "SYSTEM"]
    return _build_excel_template("Management", "management_template", headers, sample)


@router.post("/managements/excel-upload")
async def upload_management_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    parsed_rows = _parse_upload_rows(file.filename or "", raw, _MGMT_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            routing_raw = _cell_str(row, "Routing")
            lot_raw = _cell_str(row, "LotSize", "100")
            payload = ManagementSaveRequest(
                Management=_cell_str(row, "Management"),
                Name=_cell_str(row, "Name"),
                Routing=int(float(routing_raw)),
                Customer=_cell_str(row, "Customer"),
                Memory=_cell_str(row, "Memory"),
                PCB=_cell_str(row, "PCB"),
                Lens=_cell_str(row, "Lens"),
                Battery=_cell_str(row, "Battery"),
                CPU=_cell_str(row, "CPU"),
                Screen=_cell_str(row, "Screen"),
                LotSize=int(float(lot_raw)),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_management(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/managements/{management_code}")
def delete_management(management_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_management(db, management_code=management_code)


@router.get("/employees")
def list_employees(db: Session = Depends(get_db)):
    return [
        {"Employee": e.Employee, "Name": e.Name, "Process": e.Process, "Status": e.Status,
         "EventTime": e.EventTime.isoformat() if e.EventTime else None, "EventUser": e.EventUser}
        for e in db.query(Employee).order_by(Employee.Employee.asc()).all()
    ]


@router.post("/employees/bulk")
def save_employees_bulk(payload: EmployeeBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            employee = db.query(Employee).filter(Employee.Employee == row.Employee).first()
            if employee is None:
                employee = Employee(Employee=row.Employee)
                db.add(employee)
            employee.Name = row.Name.strip()
            employee.Process = row.Process
            employee.Status = row.Status.strip()
            employee.EventTime = datetime.now()
            employee.EventUser = row.EventUser.strip() or "SYSTEM"
            db.commit()
            saved += 1
        except Exception as exc:
            db.rollback()
            errors.append({"row": idx, "Employee": row.Employee, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/employees/excel-template")
def download_employee_template():
    return _build_excel_template("Employee", "employee_template",
                                 ["Employee", "Name", "Process", "Status", "EventUser"],
                                 [5, "홍길동", 0, "정상", "SYSTEM"])


_EMPLOYEE_HEADER_MAP = {
    "employee": "Employee", "직원": "Employee", "직원코드": "Employee", "사원번호": "Employee",
    "name": "Name", "이름": "Name", "직원명": "Name", "사원명": "Name",
    "process": "Process", "공정": "Process", "공정코드": "Process",
    "status": "Status", "상태": "Status",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.post("/employees/excel-upload")
async def upload_employee_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _EMPLOYEE_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = EmployeeSaveRequest(
                Employee=int(float(_cell_str(row, "Employee"))),
                Name=_cell_str(row, "Name"),
                Process=int(float(_cell_str(row, "Process", "0"))),
                Status=_cell_str(row, "Status", "정상") or "정상",
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            employee = db.query(Employee).filter(Employee.Employee == payload.Employee).first()
            if employee is None:
                employee = Employee(Employee=payload.Employee)
                db.add(employee)
            employee.Name = payload.Name.strip()
            employee.Process = payload.Process
            employee.Status = payload.Status.strip()
            employee.EventTime = datetime.now()
            employee.EventUser = payload.EventUser.strip() or "SYSTEM"
            db.commit()
            saved += 1
        except HTTPException as exc:
            db.rollback()
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            db.rollback()
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved,
            "failed": len(errors), "errors": errors}


@router.delete("/employees/{employee_code}")
def delete_employee(employee_code: int, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(Employee.Employee == employee_code).first()
    if employee is None:
        raise HTTPException(status_code=404, detail=f"직원 코드가 존재하지 않습니다: {employee_code}")
    db.delete(employee)
    db.commit()
    return {"ok": True, "message": f"직원 {employee_code}가 삭제되었습니다."}


# ---------- 불량코드 (dbo.Defect) ----------
_DEFECT_HEADER_MAP = {
    "defect": "Defect", "불량": "Defect", "불량코드": "Defect",
    "name": "Name", "불량명": "Name", "이름": "Name",
    "process": "Process", "공정": "Process", "공정코드": "Process",
    "sortseq": "SortSeq", "순서": "SortSeq", "정렬순서": "SortSeq",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/defects")
def list_defects(
    process: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    return mes_service.list_defects(db, process=process)


@router.post("/defects")
def save_defect(payload: DefectSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_defect(db, payload)


@router.post("/defects/bulk")
def save_defects_bulk(payload: DefectBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_defect(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Defect": row.Defect, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Defect": row.Defect, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/defects/excel-template")
def download_defect_template():
    headers = ["Defect", "Name", "Process", "SortSeq", "EventUser"]
    sample = ["D999", "샘플 불량", 20, 99, "SYSTEM"]
    return _build_excel_template("Defect", "defect_template", headers, sample)


@router.post("/defects/excel-upload")
async def upload_defect_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    parsed_rows = _parse_upload_rows(file.filename or "", raw, _DEFECT_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            proc_raw = _cell_str(row, "Process")
            proc_val = int(float(proc_raw)) if proc_raw != "" else None
            seq_raw = _cell_str(row, "SortSeq", "0")
            payload = DefectSaveRequest(
                Defect=_cell_str(row, "Defect"),
                Name=_cell_str(row, "Name"),
                Process=proc_val,
                SortSeq=int(float(seq_raw)) if seq_raw != "" else 0,
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_defect(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/defects/{defect_code}")
def delete_defect(defect_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_defect(db, defect_code=defect_code)


# ---------- 알람코드 (dbo.Alarm) ----------
_ALARM_HEADER_MAP = {
    "alarm": "Alarm", "알람": "Alarm", "알람코드": "Alarm",
    "name": "Name", "알람명": "Name", "이름": "Name",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/alarms")
def list_alarms(db: Session = Depends(get_db)):
    return mes_service.list_alarms(db)


@router.post("/alarms")
def save_alarm(payload: AlarmSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_alarm(db, payload)


@router.post("/alarms/bulk")
def save_alarms_bulk(payload: AlarmBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_alarm(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Alarm": row.Alarm, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Alarm": row.Alarm, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/alarms/excel-template")
def download_alarm_template():
    headers = ["Alarm", "Name", "EventUser"]
    sample = ["A999", "샘플 알람", "SYSTEM"]
    return _build_excel_template("Alarm", "alarm_template", headers, sample)


@router.post("/alarms/excel-upload")
async def upload_alarm_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    parsed_rows = _parse_upload_rows(file.filename or "", raw, _ALARM_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = AlarmSaveRequest(
                Alarm=_cell_str(row, "Alarm"),
                Name=_cell_str(row, "Name"),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_alarm(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/alarms/{alarm_code}")
def delete_alarm(alarm_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_alarm(db, alarm_code=alarm_code)


@router.get("/specs")
def list_specs(db: Session = Depends(get_db)):
    return mes_service.list_specs(db)


@router.post("/specs/bulk")
def save_specs_bulk(payload: SpecBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_spec(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Spec": row.Spec, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Spec": row.Spec, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_SPEC_HEADER_MAP = {
    "spec": "Spec", "사양": "Spec", "사양코드": "Spec", "사양번호": "Spec",
    "name": "Name", "사양명": "Name", "이름": "Name",
    "type": "Type", "형식": "Type", "유형": "Type", "타입": "Type",
    "combo": "COMBO", "콤보": "COMBO", "선택값": "COMBO", "선택목록": "COMBO",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/specs/excel-template")
def download_spec_template():
    headers = ["Spec", "Name", "Type", "COMBO", "EventUser"]
    sample = [5, "샘플 사양", "문자", "없음", "SYSTEM"]
    return _build_excel_template("Spec", "spec_template", headers, sample)


@router.post("/specs/excel-upload")
async def upload_spec_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _SPEC_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = SpecSaveRequest(
                Spec=int(float(_cell_str(row, "Spec"))),
                Name=_cell_str(row, "Name"),
                Type=_cell_str(row, "Type"),
                COMBO=_cell_str(row, "COMBO", "없음") or "없음",
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_spec(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/specs/{spec_code}")
def delete_spec(spec_code: int, db: Session = Depends(get_db)):
    return mes_service.delete_spec(db, spec_code=spec_code)


@router.get("/management-specs")
def list_management_specs(
    management: str = Query(...),
    process: Optional[int] = Query(None),
    include_template: bool = Query(False),
    db: Session = Depends(get_db),
):
    return mes_service.list_management_specs(
        db,
        management=management,
        process=process,
        include_template=include_template,
    )


@router.post("/management-specs")
def save_management_spec(payload: ManagementSpecSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_management_spec(db, payload)


@router.post("/management-specs/bulk")
def save_management_specs_bulk(payload: ManagementSpecBulkSaveRequest, db: Session = Depends(get_db)):
    spec_codes = {row.Spec for row in payload.rows}
    specs = {
        spec.Spec: spec
        for spec in db.query(Spec).filter(Spec.Spec.in_(spec_codes)).all()
    } if spec_codes else {}
    for row in payload.rows:
        mes_service.validate_management_spec_value(specs.get(row.Spec), row.Value, row.Spec)

    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_management_spec(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({
                "row": idx,
                "Management": row.Management,
                "Process": row.Process,
                "Spec": row.Spec,
                "error": str(exc.detail),
            })
        except Exception as exc:
            errors.append({
                "row": idx,
                "Management": row.Management,
                "Process": row.Process,
                "Spec": row.Spec,
                "error": str(exc),
            })
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/management-specs/{management}/{process}/{spec}")
def delete_management_spec(management: str, process: int, spec: int, db: Session = Depends(get_db)):
    return mes_service.delete_management_spec(db, management=management, process=process, spec=spec)


@router.get("/warehouses")
def list_warehouses(db: Session = Depends(get_db)):
    return mes_service.list_warehouses(db)


@router.post("/warehouses/bulk")
def save_warehouses_bulk(payload: WhereHouseBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_warehouse(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "WhereHouse": row.WhereHouse, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "WhereHouse": row.WhereHouse, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_WAREHOUSE_HEADER_MAP = {
    "wherehouse": "WhereHouse", "warehouse": "WhereHouse", "창고": "WhereHouse", "창고코드": "WhereHouse",
    "name": "Name", "창고명": "Name", "이름": "Name",
    "type": "Type", "창고유형": "Type", "유형": "Type", "구분": "Type",
    "factory": "Factory", "공장": "Factory", "공장코드": "Factory",
    "line": "Line", "라인": "Line", "라인코드": "Line",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/warehouses/excel-template")
def download_warehouse_template():
    headers = ["WhereHouse", "Name", "Type", "Factory", "Line", "EventUser"]
    sample = ["W99", "샘플 창고", "원자재창고", 0, 0, "SYSTEM"]
    return _build_excel_template("WhereHouse", "warehouse_template", headers, sample)


@router.post("/warehouses/excel-upload")
async def upload_warehouse_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _WAREHOUSE_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = WhereHouseSaveRequest(
                WhereHouse=_cell_str(row, "WhereHouse"),
                Name=_cell_str(row, "Name"),
                Type=_cell_str(row, "Type"),
                Factory=int(float(_cell_str(row, "Factory", "0") or "0")),
                Line=int(float(_cell_str(row, "Line", "0") or "0")),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_warehouse(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/warehouses/{warehouse_code}")
def delete_warehouse(warehouse_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_warehouse(db, warehouse_code=warehouse_code)


# ---------- 설비 기준정보 (dbo.Machine) · 조회는 production.py의 GET /machines ----------
@router.post("/machines/bulk")
def save_machines_bulk(payload: MachineBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_machine(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Machine": row.Machine, "error": str(exc.detail)})
        except Exception as exc:
            db.rollback()  # DB 오류 후에도 다음 행을 계속 저장할 수 있게 한다.
            errors.append({"row": idx, "Machine": row.Machine, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_MACHINE_HEADER_MAP = {
    "machine": "Machine", "설비": "Machine", "설비코드": "Machine",
    "name": "Name", "설비명": "Name", "이름": "Name",
    "factory": "Factory", "공장": "Factory", "공장코드": "Factory",
    "line": "Line", "라인": "Line", "라인코드": "Line",
    "process": "Process", "공정": "Process", "공정코드": "Process",
    "cycletype": "CycleType", "주기유형": "CycleType",
    "cycle": "Cycle", "주기": "Cycle",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/machines/excel-template")
def download_machine_template():
    headers = ["Machine", "Name", "Factory", "Line", "Process", "CycleType", "Cycle", "EventUser"]
    sample = ["M9999", "샘플 설비", 1, 11, 30, "w", 1, "SYSTEM"]
    return _build_excel_template("Machine", "machine_template", headers, sample)


@router.post("/machines/excel-upload")
async def upload_machine_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _MACHINE_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            missing = [key for key in ("Machine", "Name", "Factory", "Line", "Process", "CycleType", "Cycle")
                       if not _cell_str(row, key)]
            if missing:
                raise HTTPException(status_code=400, detail=f"{idx}행 필수값이 없습니다: {', '.join(missing)}")
            payload = MachineSaveRequest(
                Machine=_cell_str(row, "Machine"),
                Name=_cell_str(row, "Name"),
                Factory=int(float(_cell_str(row, "Factory"))),
                Line=int(float(_cell_str(row, "Line"))),
                Process=int(float(_cell_str(row, "Process"))),
                CycleType=_cell_str(row, "CycleType"),
                Cycle=int(float(_cell_str(row, "Cycle"))),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_machine(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            db.rollback()
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/machines/{machine_code}")
def delete_machine(machine_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_machine(db, machine_code=machine_code)


@router.get("/materials")
def list_materials(db: Session = Depends(get_db)):
    return mes_service.list_materials(db)


@router.post("/materials/bulk")
def save_materials_bulk(payload: MaterialBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_material(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Material": row.Material, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Material": row.Material, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


_MATERIAL_HEADER_MAP = {
    "material": "Material", "자재": "Material", "자재코드": "Material", "자재번호": "Material",
    "name": "Name", "자재명": "Name", "이름": "Name",
    "type": "Type", "유형": "Type", "자재유형": "Type", "구분": "Type",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/materials/excel-template")
def download_material_template():
    return _build_excel_template("Material", "material_template", ["Material", "Name", "Type", "EventUser"], ["M1001", "샘플 자재", "원자재", "SYSTEM"])


@router.post("/materials/excel-upload")
async def upload_material_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    parsed_rows = _parse_upload_rows(file.filename or "", await file.read(), _MATERIAL_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            payload = MaterialSaveRequest(
                Material=_cell_str(row, "Material"),
                Name=_cell_str(row, "Name"),
                Type=_cell_str(row, "Type"),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_material(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/materials/{material_code}")
def delete_material(material_code: str, db: Session = Depends(get_db)):
    return mes_service.delete_material(db, material_code=material_code)


# ---------- 창고별 자재재고 (dbo.MaterialInventory) ----------
_INV_HEADER_MAP = {
    "wherehouse": "WhereHouse", "warehouse": "WhereHouse", "창고": "WhereHouse", "창고코드": "WhereHouse",
    "material": "Material", "자재": "Material", "자재코드": "Material",
    "status": "Status", "상태": "Status", "재고상태": "Status",
    "qty": "Qty", "수량": "Qty", "재고수량": "Qty",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/inventory")
def list_inventory(
    where_house: str = Query("전체", description="전체 또는 특정 창고코드"),
    db: Session = Depends(get_db),
):
    return mes_service.list_inventory(db, where_house=where_house)


@router.post("/inventory")
def save_inventory(payload: MaterialInventorySaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_inventory(db, payload)


@router.post("/inventory/bulk")
def save_inventory_bulk(payload: MaterialInventoryBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_inventory(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "WhereHouse": row.WhereHouse, "Material": row.Material, "Status": row.Status, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "WhereHouse": row.WhereHouse, "Material": row.Material, "Status": row.Status, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/inventory/excel-template")
def download_inventory_template():
    headers = ["WhereHouse", "Material", "Status", "Qty", "EventUser"]
    sample = ["W00", "MEM0001", "정상", 100, "SYSTEM"]
    return _build_excel_template("MaterialInventory", "inventory_template", headers, sample)


@router.post("/inventory/excel-upload")
async def upload_inventory_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    parsed_rows = _parse_upload_rows(file.filename or "", raw, _INV_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            qty_raw = _cell_str(row, "Qty", "0")
            payload = MaterialInventorySaveRequest(
                WhereHouse=_cell_str(row, "WhereHouse"),
                Material=_cell_str(row, "Material"),
                Status=_cell_str(row, "Status", "정상") or "정상",
                Qty=int(float(qty_raw)),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_inventory(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/inventory/{where_house}/{material}/{status}")
def delete_inventory(where_house: str, material: str, status: str, db: Session = Depends(get_db)):
    return mes_service.delete_inventory(db, where_house=where_house, material=material, status=status)


# ---------- 관리번호별 BOM (dbo.BillOfMaterial) ----------
_BOM_HEADER_MAP = {
    "management": "Management", "관리번호": "Management",
    "seq": "Seq", "순번": "Seq",
    "level": "Level", "레벨": "Level", "lv": "Level",
    "parents": "Parents", "parent": "Parents", "상위": "Parents", "상위코드": "Parents", "모품목": "Parents",
    "material": "Material", "자재": "Material", "자재코드": "Material", "자품목": "Material",
    "process": "Process", "공정": "Process", "공정코드": "Process",
    "qty": "Qty", "소요량": "Qty", "수량": "Qty",
    "eventuser": "EventUser", "작업자": "EventUser", "사용자": "EventUser",
}


@router.get("/bom")
def list_bom(
    management: str = Query("전체", description="전체 또는 특정 관리번호"),
    db: Session = Depends(get_db),
):
    return mes_service.list_bom(db, management=management)


@router.post("/bom")
def save_bom(payload: BomSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_bom(db, payload)


@router.post("/bom/bulk")
def save_bom_bulk(payload: BomBulkSaveRequest, db: Session = Depends(get_db)):
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(payload.rows, start=1):
        try:
            mes_service.save_bom(db, row)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "Management": row.Management, "Seq": row.Seq, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "Management": row.Management, "Seq": row.Seq, "error": str(exc)})
    return {"ok": len(errors) == 0, "saved": saved, "failed": len(errors), "errors": errors}


@router.get("/bom/excel-template")
def download_bom_template():
    headers = ["Management", "Seq", "Level", "Parents", "Material", "Process", "Qty", "EventUser"]
    sample = ["HP0001", 99, 3, "ASSY0001", "MEM0001", 10, 1, "SYSTEM"]
    return _build_excel_template("BillOfMaterial", "bom_template", headers, sample)


@router.post("/bom/excel-upload")
async def upload_bom_excel(
    file: UploadFile = File(...),
    event_user: str = Query("SYSTEM"),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    parsed_rows = _parse_upload_rows(file.filename or "", raw, _BOM_HEADER_MAP)
    saved = 0
    errors: list[dict] = []
    for idx, row in enumerate(parsed_rows, start=2):
        try:
            proc_raw = _cell_str(row, "Process", "0")
            payload = BomSaveRequest(
                Management=_cell_str(row, "Management"),
                Seq=int(float(_cell_str(row, "Seq"))),
                Level=int(float(_cell_str(row, "Level", "1"))),
                Parents=_cell_str(row, "Parents"),
                Material=_cell_str(row, "Material"),
                Process=int(float(proc_raw)) if proc_raw != "" else 0,
                Qty=int(float(_cell_str(row, "Qty", "1"))),
                EventUser=_cell_str(row, "EventUser", event_user) or event_user,
            )
            mes_service.save_bom(db, payload)
            saved += 1
        except HTTPException as exc:
            errors.append({"row": idx, "data": row, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"row": idx, "data": row, "error": str(exc)})
    return {"ok": len(errors) == 0, "total": len(parsed_rows), "saved": saved, "failed": len(errors), "errors": errors}


@router.delete("/bom/{management}/{seq}")
def delete_bom(management: str, seq: int, db: Session = Depends(get_db)):
    return mes_service.delete_bom(db, management=management, seq=seq)


# ---------- 자재이동 (dbo.MaterialMove) ----------
@router.get("/material-moves/bom-materials")
def get_bom_materials_for_move(
    where_house: str = Query(..., description="이동전 창고코드"),
    move_house: str = Query(..., description="이동후 창고코드"),
    management: str = Query(..., description="대상기종 (관리번호)"),
    status: str = Query("정상"),
    db: Session = Depends(get_db),
):
    return mes_service.get_bom_materials_for_move(
        db,
        where_house=where_house,
        move_house=move_house,
        management=management,
        status=status,
    )


@router.post("/material-moves/execute")
def execute_material_moves(
    payload: MaterialMoveExecuteRequest,
    db: Session = Depends(get_db),
):
    return mes_service.execute_material_moves(db, payload)


# ---------- 입고처리 (통합창고) ----------
@router.get("/material-receipts/bom-materials")
def get_receipt_materials(
    management: str = Query(..., description="기종 (관리번호)"),
    db: Session = Depends(get_db),
):
    return mes_service.get_receipt_materials(db, management=management)


@router.post("/material-receipts")
def receive_materials(payload: MaterialReceiptRequest, db: Session = Depends(get_db)):
    return mes_service.receive_materials(db, payload)


@router.get("/material-moves")
def list_material_moves(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    return mes_service.list_material_moves(db, limit=limit)
