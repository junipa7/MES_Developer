"""MESDB 실제 MSSQL 테이블과 1:1 매핑되는 SQLAlchemy ORM 모델."""
from datetime import datetime, date
from sqlalchemy import (
    CHAR,
    Column,
    Date,
    DateTime,
    Integer,
    Numeric,
    SmallInteger,
    String,
)
from app.core.database import Base


class Alarm(Base):
    __tablename__ = "Alarm"

    Alarm = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class BillOfMaterial(Base):
    __tablename__ = "BillOfMaterial"

    Management = Column(String(50), primary_key=True)
    Seq = Column(SmallInteger, primary_key=True)
    Level = Column(SmallInteger, nullable=False)
    Parents = Column(String(50), nullable=False)
    Material = Column(String(50), nullable=False)
    Process = Column(SmallInteger, nullable=False)
    Qty = Column(SmallInteger, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Code(Base):
    __tablename__ = "Code"

    KeyID = Column(String(50), primary_key=True)
    Code = Column(SmallInteger, nullable=False)
    Name = Column(String(50), primary_key=True)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Defect(Base):
    __tablename__ = "Defect"

    Defect = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    Process = Column(SmallInteger, nullable=True)
    SortSeq = Column(SmallInteger, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class DefectResult(Base):
    __tablename__ = "DefectResult"

    Lot = Column(String(50), primary_key=True)
    Seq = Column(SmallInteger, primary_key=True)
    Defect = Column(String(50), primary_key=True)
    Qty = Column(Integer, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Employee(Base):
    __tablename__ = "Employee"

    Employee = Column(SmallInteger, primary_key=True, autoincrement=False)
    Name = Column(String(50), nullable=False)
    Process = Column(SmallInteger, nullable=False)
    Status = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Factory(Base):
    __tablename__ = "Factory"

    Factory = Column(SmallInteger, primary_key=True, autoincrement=False)
    Name = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class InputPlan(Base):
    __tablename__ = "InputPlan"

    PlanID = Column(Integer, primary_key=True, autoincrement=True)
    PlanDate = Column(Date, nullable=False, default=date.today)
    Management = Column(String(50), nullable=False)
    Status = Column(String(50), nullable=False, default="계획수립")
    PlanQty = Column(Integer, nullable=False)
    ResultQty = Column(Integer, nullable=False, default=0)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class LastSerial(Base):
    __tablename__ = "LastSerial"

    YearMonth = Column(CHAR(6), primary_key=True)
    SerialType = Column(String(50), primary_key=True)
    MaxSerial = Column(SmallInteger, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Line(Base):
    __tablename__ = "Line"

    Line = Column(SmallInteger, primary_key=True, autoincrement=False)
    Factory = Column(SmallInteger, nullable=False)
    Name = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Lot(Base):
    __tablename__ = "Lot"

    Lot = Column(String(50), primary_key=True)
    Seq = Column(SmallInteger, nullable=False, default=1)
    Factory = Column(SmallInteger, nullable=False)
    Line = Column(SmallInteger, nullable=False)
    Management = Column(String(50), nullable=False)
    PlanID = Column(SmallInteger, nullable=False)
    RoutingNo = Column(Integer, nullable=False)
    LotStatus = Column(String(50), nullable=False, default="생성")
    StartTime = Column(DateTime, nullable=False, default=datetime.now)
    PlanTime = Column(DateTime, nullable=False, default=datetime.now)
    EndTime = Column(DateTime, nullable=False, default=datetime(1900, 1, 1))
    InputQty = Column(Integer, nullable=False)
    DefectQty = Column(Integer, nullable=False, default=0)
    CurrentQty = Column(Integer, nullable=False)
    PrevProcessTime = Column(DateTime, nullable=False, default=datetime.now)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class LotStop(Base):
    __tablename__ = "LotStop"

    StopID = Column(Integer, primary_key=True, autoincrement=True)
    Lot = Column(String(50), nullable=False)
    Seq = Column(SmallInteger, nullable=False)
    Alarm = Column(String(50), nullable=False)
    Status = Column(String(50), nullable=False, default="중지")
    StopTime = Column(DateTime, nullable=False, default=datetime.now)
    StopReason = Column(String(4000), nullable=False)
    StopWorker = Column(String(50), nullable=False)
    LotStatus = Column(String(50), nullable=False)
    ReleaseTime = Column(DateTime, nullable=False, default=datetime(1900, 1, 1))
    ReleaseReason = Column(String(4000), nullable=False, default="")
    ReleaseWorker = Column(String(50), nullable=False, default="")
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Machine(Base):
    __tablename__ = "Machine"

    Machine = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    Factory = Column(SmallInteger, nullable=False)
    Line = Column(SmallInteger, nullable=False)
    Process = Column(SmallInteger, nullable=False)
    CycleType = Column(String(50), nullable=False)
    Cycle = Column(SmallInteger, nullable=False)
    StopID = Column(Integer, nullable=False, default=0)
    Status = Column(String(50), nullable=False, default="WAIT")
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class MachineLoss(Base):
    __tablename__ = "MachineLoss"

    SumDate = Column(Date, primary_key=True)
    Machine = Column(String(50), primary_key=True)
    Loss = Column(String(50), primary_key=True)
    LossTime = Column(Integer, nullable=False, default=0)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class MachineStop(Base):
    __tablename__ = "MachineStop"

    StopID = Column(Integer, primary_key=True, autoincrement=True)
    Machine = Column(String(50), nullable=False)
    StopCode = Column(String(50), nullable=False)
    Status = Column(String(50), nullable=False, default="STOP")
    StopTime = Column(DateTime, nullable=False, default=datetime.now)
    StopReason = Column(String(4000), nullable=False)
    StopWorker = Column(String(50), nullable=False)
    PrevStatus = Column(String(50), nullable=False)
    ReleaseTime = Column(DateTime, nullable=False, default=datetime(1900, 1, 1))
    ReleaseReason = Column(String(4000), nullable=False, default="")
    ReleaseWorker = Column(String(50), nullable=False, default="")
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Management(Base):
    __tablename__ = "Management"

    Management = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    Routing = Column(Integer, nullable=False)
    Customer = Column(String(50), nullable=False)
    Memory = Column(String(50), nullable=False)
    PCB = Column(String(50), nullable=False)
    Lens = Column(String(50), nullable=False)
    Battery = Column(String(50), nullable=False)
    CPU = Column(String(50), nullable=False)
    Screen = Column(String(50), nullable=False)
    LotSize = Column(Integer, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class ManagementSpec(Base):
    __tablename__ = "ManagementSpec"

    Management = Column(String(50), primary_key=True)
    Process = Column(SmallInteger, primary_key=True)
    Spec = Column(SmallInteger, primary_key=True)
    Value = Column(String(50), nullable=False)
    Min = Column(Numeric(10, 3), nullable=False)
    Max = Column(Numeric(10, 3), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Material(Base):
    __tablename__ = "Material"

    Material = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    Type = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class MaterialInventory(Base):
    __tablename__ = "MaterialInventory"

    WhereHouse = Column(String(50), primary_key=True)
    Material = Column(String(50), primary_key=True)
    Status = Column(String(50), primary_key=True)
    Qty = Column(Integer, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class MaterialMove(Base):
    __tablename__ = "MaterialMove"

    MoveID = Column(Integer, primary_key=True, autoincrement=True)
    MoveTime = Column(DateTime, nullable=False, default=datetime.now)
    Material = Column(String(50), nullable=False)
    Qty = Column(String(50), nullable=False)
    WhereHouse = Column(String(50), nullable=False)
    Status = Column(String(50), nullable=False)
    MoveHouse = Column(String(50), nullable=False)
    MoveStatus = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Process(Base):
    __tablename__ = "Process"

    Process = Column(SmallInteger, primary_key=True)
    Name = Column(String(50), nullable=False)
    Work = Column(String(50), nullable=False)
    Type = Column(String(50), nullable=False)
    MachineFlag = Column(CHAR(1), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class ProcessResult(Base):
    __tablename__ = "ProcessResult"

    Lot = Column(String(50), primary_key=True)
    Seq = Column(SmallInteger, primary_key=True)
    RoutingNo = Column(Integer, nullable=False)
    Process = Column(SmallInteger, nullable=False)
    RepeatSeq = Column(SmallInteger, nullable=False)
    Work = Column(String(50), nullable=False)
    PlanTime = Column(DateTime, nullable=False)
    InputTime = Column(DateTime, nullable=False)
    FinishTime = Column(DateTime, nullable=False)
    InputQty = Column(Integer, nullable=False)
    DefectQty = Column(Integer, nullable=False)
    ResultQty = Column(Integer, nullable=False)
    Machine = Column(String(50), nullable=False)
    StopTime = Column(Integer, nullable=False, default=0)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Routing(Base):
    __tablename__ = "Routing"

    Routing = Column(Integer, primary_key=True)
    Name = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class RoutingProcess(Base):
    __tablename__ = "RoutingProcess"

    RoutingNo = Column(Integer, primary_key=True)
    Routing = Column(Integer, nullable=False)
    Process = Column(Integer, nullable=False)
    Work = Column(String(50), nullable=False)
    PrevNo = Column(Integer, nullable=False)
    NextNo = Column(Integer, nullable=False)
    ReworkNo = Column(Integer, nullable=False)
    PlanLeadTime = Column(Integer, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class Spec(Base):
    __tablename__ = "Spec"

    Spec = Column(SmallInteger, primary_key=True)
    Name = Column(String(50), nullable=False)
    Type = Column(String(50), nullable=False)
    COMBO = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class SpecResult(Base):
    __tablename__ = "SpecResult"

    Lot = Column(String(50), primary_key=True)
    Seq = Column(SmallInteger, primary_key=True)
    Spec = Column(SmallInteger, primary_key=True)
    Result = Column(String(50), nullable=False)
    Judgment = Column(String(50), nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")


class WhereHouse(Base):
    __tablename__ = "WhereHouse"

    WhereHouse = Column(String(50), primary_key=True)
    Name = Column(String(50), nullable=False)
    Type = Column(String(50), nullable=False)
    Factory = Column(SmallInteger, nullable=False)
    Line = Column(SmallInteger, nullable=False)
    EventTime = Column(DateTime, nullable=False, default=datetime.now)
    EventUser = Column(String(50), nullable=False, default="SYSTEM")
