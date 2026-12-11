from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class GenerateProgrammeRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    goal: Literal["muscle_gain", "general_strength", "weight_gain", "muscle_endurance", "full_body_fitness"] = "muscle_gain"
    experience_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    available_equipment: List[str] = Field(default_factory=lambda: ["long_resistance_band", "resistance_loop_band", "bodyweight"])
    days_per_week: int = Field(default=4, ge=2, le=5)
    session_minutes: int = Field(default=45, ge=20, le=120)
    duration_weeks: int = Field(default=8, ge=2, le=24)
    target_muscles: Optional[List[str]] = None


class ProgrammeOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str
    goal: str
    experience_level: str
    duration_weeks: int
    days_per_week: int
    session_minutes: int
    equipment_required: List[str]
    schedule: List[Dict[str, Any]]
    is_built_in: bool

    model_config = {"from_attributes": True}


class AssignmentStatusUpdate(BaseModel):
    status: Literal["active", "paused", "completed", "restart"]


class AssignmentWeekUpdate(BaseModel):
    week: int = Field(ge=1)


class ProgrammeAssignmentOut(BaseModel):
    id: str
    user_id: str
    programme_id: str
    status: str
    current_week: int
    completed_workouts_count: int
    total_planned_workouts: int
    started_at: datetime
    programme: Optional[ProgrammeOut] = None

    model_config = {"from_attributes": True}
