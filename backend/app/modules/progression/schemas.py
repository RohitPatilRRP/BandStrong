from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class ResistanceBandCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    band_type: Literal["loop", "long", "tube_handle"]
    colour: str = Field(min_length=2, max_length=40)
    manufacturer: str = Field(default="User Specified", max_length=80)
    min_resistance_kg: float = Field(ge=0, le=200)
    max_resistance_kg: float = Field(gt=0, le=300)
    initial_length_cm: float = Field(default=104.0, gt=10, le=400)


class ResistanceBandOut(ResistanceBandCreate):
    id: str
    user_id: str
    created_at: datetime
    model_config = {"from_attributes": True}


class BandCalcItem(BaseModel):
    name: str
    min_resistance_kg: float = Field(ge=0, le=200)
    max_resistance_kg: float = Field(gt=0, le=300)
    initial_length_cm: float = Field(default=104.0, gt=10, le=400)


class BandCalculateRequest(BaseModel):
    bands: List[BandCalcItem] = Field(min_length=1, max_length=5)
    stretch_percentage: float = Field(ge=0, le=250)


class ProgressionRecommendationOut(BaseModel):
    id: str
    exercise_id: str
    exercise_name: Optional[str] = None
    recommendation_type: str
    suggested_change: str
    reason: str
    status: str
    user_note: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}


class ProgressionRespondRequest(BaseModel):
    status: Literal["accepted", "rejected", "modified"]
    user_note: Optional[str] = Field(default=None, max_length=500)
