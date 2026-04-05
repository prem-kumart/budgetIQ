from pydantic import BaseModel
from typing import Optional, List, Any


class VizDataPoint(BaseModel):
    name: str
    value: Optional[float] = None
    model_config = {"extra": "allow"}  # allows dynamic series keys for grouped_bar


class VizPayload(BaseModel):
    viz_type: str                        # "bar" | "pie" | "grouped_bar"
    title: str
    unit: str                            # "dollars" | "count"
    data: List[Any]
    x_label: Optional[str] = None
    y_label: Optional[str] = None
    series: Optional[List[str]] = None  # only for grouped_bar


class AskRequest(BaseModel):
    question: str
    dataset: str                         # "capital" | "expense" | "both"


class SourceRecord(BaseModel):
    text: str
    metadata: dict
    score: float


class AskResponse(BaseModel):
    answer: str
    sources: List[SourceRecord]
    viz: Optional[VizPayload] = None
    dataset_used: str


class IngestResponse(BaseModel):
    capital_records: int
    expense_records: int
    status: str


class StatusResponse(BaseModel):
    capital_records: int
    expense_records: int
    capital_agencies: int
    expense_agencies: int
    capital_total_fy1: float
    expense_total_adopted: float
