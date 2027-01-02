"""MESDB Pydantic 요청/응답 스키마 정의."""
from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, model_validator


# ---------- 투입계획 (InputPlan) ----------
class InputPlanSaveRequest(BaseModel):
    PlanID: int = 0
    PlanDate: date = Field(default_factory=date.today)
    Management: str = Field(..., min_length=1, max_length=50)
    PlanQty: int = Field(..., gt=0)
    EventUser: str = Field("SYSTEM", max_length=50)


class LotCreateRequest(BaseModel):
    PlanID: int = Field(..., gt=0)
    Factory: int = Field(..., gt=0)
    Line: int = Field(..., gt=0)
    MaxLotQty: int = Field(1, gt=0, le=100)
    EventUser: str = Field("SYSTEM", max_length=50)


# ---------- LOT 공정 실적 및 중지/해제 ----------
class DefectEntry(BaseModel):
    Defect: str = Field(..., max_length=50)
    Qty: int = Field(..., ge=0)


class LotProcessRunRequest(BaseModel):
    Lot: str = Field(..., max_length=50)
    RoutingNo: int = Field(..., gt=0)
    Machine: str = Field("", max_length=50)
    Defects: list[DefectEntry] = Field(default_factory=list)
    EventUser: str = Field("SYSTEM", max_length=50)


class LotStopRequest(BaseModel):
    Lot: str = Field(..., max_length=50)
    Seq: int = Field(..., gt=0)
    Alarm: str = Field(..., max_length=50)
    StopReason: str = Field(..., min_length=5, max_length=4000)
    EventUser: str = Field("SYSTEM", max_length=50)


class LotReleaseRequest(BaseModel):
    StopID: int = Field(..., gt=0)
    ReleaseReason: str = Field(..., min_length=1, max_length=4000)
    EventUser: str = Field("SYSTEM", max_length=50)


class SpecEntry(BaseModel):
    Spec: int = Field(..., gt=0)
    Result: str = Field(..., max_length=50)
    Judgment: str = Field(..., pattern="^(OK|NG)$")


class SpecResultSaveRequest(BaseModel):
    Lot: str = Field(..., max_length=50)
    Seq: int = Field(..., gt=0)
    Specs: list[SpecEntry] = Field(..., min_length=1)
    EventUser: str = Field("SYSTEM", max_length=50)


# ---------- 자동 생산 처리 ----------
class AutoProductionStartRequest(BaseModel):
    """자동 생산 처리 설정. 시간 단위는 모두 분이다."""
    MinMinutes: float = Field(2, ge=0.1, le=1440)
    MaxMinutes: float = Field(5, ge=0.1, le=1440)
    DefectRate: float = Field(2, ge=0, le=100)  # 제품 1개가 공정에서 불량이 될 확률(%)
    FailureEnabled: bool = True
    FailureMinMinutes: float = Field(10, ge=0.1, le=1440)  # 고장 발생 간격
    FailureMaxMinutes: float = Field(30, ge=0.1, le=1440)
    RepairMinMinutes: float = Field(3, ge=0.1, le=1440)  # 고장 발생부터 해제까지
    RepairMaxMinutes: float = Field(10, ge=0.1, le=1440)

    @model_validator(mode="after")
    def check_range(self):
        for name, low, high in (
            ("시작~완료", self.MinMinutes, self.MaxMinutes),
            ("고장 간격", self.FailureMinMinutes, self.FailureMaxMinutes),
            ("고장 복구", self.RepairMinMinutes, self.RepairMaxMinutes),
        ):
            if low > high:
                raise ValueError(f"{name} 최소 시간은 최대 시간보다 클 수 없습니다.")
        return self


# ---------- 설비 중지/해제 ----------
class MachineStopRequest(BaseModel):
    Machine: str = Field(..., max_length=50)
    StopCode: str = Field(..., max_length=50)  # '설비고장', '설비보전'
    StopReason: str = Field(..., min_length=5, max_length=4000)
    EventUser: str = Field("SYSTEM", max_length=50)


class MachineReleaseRequest(BaseModel):
    StopID: int = Field(..., gt=0)
    ReleaseReason: str = Field(..., min_length=1, max_length=4000)
    EventUser: str = Field("SYSTEM", max_length=50)


# ---------- 공정 관리 (dbo.Process) ----------
class ProcessSaveRequest(BaseModel):
    Process: int = Field(..., ge=1, le=32767)
    Name: str = Field(..., min_length=1, max_length=50)
    Work: str = Field(..., min_length=1, max_length=50)
    Type: str = Field(..., min_length=1, max_length=50)
    MachineFlag: str = Field("N", pattern="^[YN]$")
    EventUser: str = Field("SYSTEM", max_length=50)


class ProcessBulkSaveRequest(BaseModel):
    rows: list[ProcessSaveRequest]


# ---------- 공장 관리 (dbo.Factory) ----------
class FactorySaveRequest(BaseModel):
    Factory: int = Field(..., ge=1, le=32767)
    Name: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class FactoryBulkSaveRequest(BaseModel):
    rows: list[FactorySaveRequest]


# ---------- 직원 관리 (dbo.Employee) ----------
class EmployeeSaveRequest(BaseModel):
    Employee: int = Field(..., ge=0, le=32767)
    Name: str = Field(..., min_length=1, max_length=50)
    Process: int = Field(..., ge=0, le=32767)
    Status: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class EmployeeBulkSaveRequest(BaseModel):
    rows: list[EmployeeSaveRequest]


# ---------- 라인 관리 (dbo.Line) ----------
class LineSaveRequest(BaseModel):
    Line: int = Field(..., ge=1, le=32767)
    Factory: int = Field(..., ge=1, le=32767)
    Name: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class LineBulkSaveRequest(BaseModel):
    rows: list[LineSaveRequest]


# ---------- 관리번호 (dbo.Management) ----------
class ManagementSaveRequest(BaseModel):
    Management: str = Field("", max_length=50)  # 신규 시 공백 허용(Management_Create 자동채번)
    Name: str = Field(..., min_length=1, max_length=50)
    Routing: int = Field(..., ge=1)
    Customer: str = Field(..., min_length=1, max_length=50)
    Memory: str = Field("", max_length=50)
    PCB: str = Field("", max_length=50)
    Lens: str = Field("", max_length=50)
    Battery: str = Field("", max_length=50)
    CPU: str = Field("", max_length=50)
    Screen: str = Field("", max_length=50)
    LotSize: int = Field(..., ge=1, le=1000)
    EventUser: str = Field("SYSTEM", max_length=50)


class ManagementBulkSaveRequest(BaseModel):
    rows: list[ManagementSaveRequest]


# ---------- 불량코드 (dbo.Defect) ----------
class DefectSaveRequest(BaseModel):
    Defect: str = Field(..., min_length=1, max_length=50)
    Name: str = Field(..., min_length=1, max_length=50)
    Process: Optional[int] = Field(None, ge=0, le=32767)
    SortSeq: int = Field(0, ge=0, le=32767)
    EventUser: str = Field("SYSTEM", max_length=50)


class DefectBulkSaveRequest(BaseModel):
    rows: list[DefectSaveRequest]


# ---------- 알람코드 (dbo.Alarm) ----------
class AlarmSaveRequest(BaseModel):
    Alarm: str = Field(..., min_length=1, max_length=50)
    Name: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class AlarmBulkSaveRequest(BaseModel):
    rows: list[AlarmSaveRequest]


# ---------- 자재 기준정보 (dbo.Material) ----------
class MaterialSaveRequest(BaseModel):
    Material: str = Field(..., min_length=1, max_length=50)
    Name: str = Field(..., min_length=1, max_length=50)
    Type: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class MaterialBulkSaveRequest(BaseModel):
    rows: list[MaterialSaveRequest]


# ---------- 라우팅 기준정보 (dbo.Routing) ----------
class RoutingSaveRequest(BaseModel):
    Routing: int = Field(..., ge=1, le=2147483647)
    Name: str = Field(..., min_length=1, max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class RoutingBulkSaveRequest(BaseModel):
    rows: list[RoutingSaveRequest]


# ---------- 라우팅 공정 (dbo.RoutingProcess) ----------
class RoutingProcessSaveRequest(BaseModel):
    RoutingNo: int = Field(0, ge=0, le=2147483647)
    Routing: int = Field(..., ge=1, le=2147483647)
    Process: int = Field(..., ge=0, le=32767)
    Work: str = Field(..., min_length=1, max_length=50)
    PrevNo: int = Field(0, ge=0, le=2147483647)
    NextNo: int = Field(0, ge=0, le=2147483647)
    ReworkNo: int = Field(0, ge=0, le=2147483647)
    PlanLeadTime: int = Field(0, ge=0, le=2147483647)
    EventUser: str = Field("SYSTEM", max_length=50)


class RoutingProcessBulkSaveRequest(BaseModel):
    rows: list[RoutingProcessSaveRequest]


# ---------- 사양 기준정보 (dbo.Spec) ----------
class SpecSaveRequest(BaseModel):
    Spec: int = Field(..., ge=1, le=32767)
    Name: str = Field(..., min_length=1, max_length=50)
    Type: str = Field(..., min_length=1, max_length=50)
    COMBO: str = Field("없음", max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)


class SpecBulkSaveRequest(BaseModel):
    rows: list[SpecSaveRequest]


# ---------- 창고 기준정보 (dbo.WhereHouse) ----------
class WhereHouseSaveRequest(BaseModel):
    WhereHouse: str = Field(..., min_length=1, max_length=50)
    Name: str = Field(..., min_length=1, max_length=50)
    Type: str = Field(..., min_length=1, max_length=50)
    Factory: int = Field(0, ge=0, le=32767)
    Line: int = Field(0, ge=0, le=32767)
    EventUser: str = Field("SYSTEM", max_length=50)


class WhereHouseBulkSaveRequest(BaseModel):
    rows: list[WhereHouseSaveRequest]


# ---------- 설비 기준정보 (dbo.Machine) ----------
class MachineSaveRequest(BaseModel):
    """Status와 StopID는 실적 처리와 설비 중지/해제가 관리하므로 받지 않는다."""
    Machine: str = Field(..., min_length=1, max_length=50)
    Name: str = Field(..., min_length=1, max_length=50)
    Factory: int = Field(..., ge=0, le=32767)
    Line: int = Field(..., ge=0, le=32767)
    Process: int = Field(..., ge=0, le=32767)
    CycleType: str = Field(..., min_length=1, max_length=50)
    Cycle: int = Field(..., ge=0, le=32767)
    EventUser: str = Field("SYSTEM", max_length=50)


class MachineBulkSaveRequest(BaseModel):
    rows: list[MachineSaveRequest]


# ---------- 창고별 자재재고 (dbo.MaterialInventory) ----------
class MaterialInventorySaveRequest(BaseModel):
    WhereHouse: str = Field(..., min_length=1, max_length=50)
    Material: str = Field(..., min_length=1, max_length=50)
    Status: str = Field(..., min_length=1, max_length=50)
    Qty: int = Field(...)
    EventUser: str = Field("SYSTEM", max_length=50)


class MaterialInventoryBulkSaveRequest(BaseModel):
    rows: list[MaterialInventorySaveRequest]


# ---------- 관리번호별 BOM (dbo.BillOfMaterial) ----------
class BomSaveRequest(BaseModel):
    Management: str = Field(..., min_length=1, max_length=50)
    Seq: int = Field(..., ge=1, le=32767)
    Level: int = Field(1, ge=1, le=32767)
    Parents: str = Field(..., min_length=1, max_length=50)
    Material: str = Field(..., min_length=1, max_length=50)
    Process: int = Field(0, ge=0, le=32767)
    Qty: int = Field(1, ge=0, le=32767)
    EventUser: str = Field("SYSTEM", max_length=50)


class BomBulkSaveRequest(BaseModel):
    rows: list[BomSaveRequest]


# ---------- 자재이동 (dbo.MaterialMove) ----------
class MaterialMoveItem(BaseModel):
    Material: str = Field(..., min_length=1, max_length=50)
    Qty: int = Field(..., gt=0)


class MaterialMoveExecuteRequest(BaseModel):
    WhereHouse: str = Field(..., min_length=1, max_length=50)
    MoveHouse: str = Field(..., min_length=1, max_length=50)
    Management: str = Field(..., min_length=1, max_length=50)
    Status: str = Field("정상", max_length=50)
    MoveStatus: str = Field("정상", max_length=50)
    EventUser: str = Field("SYSTEM", max_length=50)
    items: list[MaterialMoveItem] = Field(..., min_length=1)


# ---------- 입고처리 (통합창고) ----------
class MaterialReceiptItem(BaseModel):
    Material: str = Field(..., min_length=1, max_length=50)
    Qty: int = Field(..., ge=0, le=100_000_000)  # 필요 수량


class MaterialReceiptRequest(BaseModel):
    Management: str = Field(..., min_length=1, max_length=50)
    Mode: Literal["차이", "전체"]  # 차이: 필요 수량 - 현재 재고, 전체: 필요 수량 그대로
    EventUser: str = Field("SYSTEM", max_length=50)
    items: list[MaterialReceiptItem] = Field(..., min_length=1)


# ---------- 기종별 사양입력 (dbo.ManagementSpec) ----------
class ManagementSpecSaveRequest(BaseModel):
    Management: str = Field(..., min_length=1, max_length=50)
    Process: int = Field(..., ge=1, le=32767)
    Spec: int = Field(..., ge=1, le=32767)
    Value: str = Field("", max_length=50)
    Min: float = Field(0)
    Max: float = Field(0)
    EventUser: str = Field("SYSTEM", max_length=50)


class ManagementSpecBulkSaveRequest(BaseModel):
    rows: list[ManagementSpecSaveRequest]






