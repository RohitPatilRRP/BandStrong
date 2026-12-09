from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class WeightEntryCreate(BaseModel):
    weight_kg: float = Field(gt=20, lt=350)
    recorded_date: date
    notes: Optional[str] = Field(default=None, max_length=500)


class WeightEntryOut(WeightEntryCreate):
    id: str
    user_id: str
    created_at: datetime
    model_config = {"from_attributes": True}


class WeightSummaryOut(BaseModel):
    entries: List[WeightEntryOut]
    bmi: Optional[float]
    target_weight_kg: Optional[float]
    latest_weight_kg: Optional[float]
    weekly_average_kg: Optional[float]
    previous_weekly_average_kg: Optional[float]
    monthly_average_kg: Optional[float]
    weekly_trend_kg: Optional[float]
    trend_note: str


class MeasurementCreate(BaseModel):
    recorded_date: date
    chest_cm: Optional[float] = Field(default=None, gt=20, lt=250)
    waist_cm: Optional[float] = Field(default=None, gt=20, lt=250)
    hip_cm: Optional[float] = Field(default=None, gt=20, lt=250)
    biceps_cm: Optional[float] = Field(default=None, gt=10, lt=100)
    forearm_cm: Optional[float] = Field(default=None, gt=10, lt=100)
    thigh_cm: Optional[float] = Field(default=None, gt=15, lt=150)
    calf_cm: Optional[float] = Field(default=None, gt=10, lt=100)
    shoulder_cm: Optional[float] = Field(default=None, gt=30, lt=250)
    notes: Optional[str] = Field(default=None, max_length=500)


class MeasurementOut(MeasurementCreate):
    id: str
    user_id: str
    created_at: datetime
    model_config = {"from_attributes": True}


class ProgressPhotoOut(BaseModel):
    id: str
    recorded_date: date
    pose_label: str
    consent_given: bool
    notes: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}
