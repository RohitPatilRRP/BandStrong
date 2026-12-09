from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class WorkoutExerciseIn(BaseModel):
    exercise_id: str
    order_index: int = Field(ge=0)
    sets: int = Field(default=3, ge=1, le=20)
    target_reps: str = Field(default="10-12", min_length=1, max_length=30)
    rest_seconds: int = Field(default=60, ge=10, le=300)
    tempo: str = Field(default="2-1-2-0", max_length=30)
    band_resistance: Optional[str] = Field(default=None, max_length=80)
    notes: Optional[str] = Field(default=None, max_length=500)


class WorkoutExerciseOut(WorkoutExerciseIn):
    id: str
    model_config = {"from_attributes": True}


class WorkoutCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    is_template: bool = True
    scheduled_day: Optional[str] = Field(default=None, max_length=20)
    exercises: List[WorkoutExerciseIn] = Field(min_length=1)


class WorkoutOut(BaseModel):
    id: str
    user_id: Optional[str] = None
    slug: Optional[str] = None
    category: Optional[str] = None
    name: str
    description: Optional[str]
    is_template: bool
    is_sample: bool = False
    scheduled_day: Optional[str]
    estimated_duration_minutes: int
    created_at: datetime
    updated_at: datetime
    exercises: List[WorkoutExerciseOut]

    model_config = {"from_attributes": True}


class SessionStartRequest(BaseModel):
    workout_id: Optional[str] = None
    workout_name: Optional[str] = Field(default=None, max_length=120)
    planned_exercises: Optional[List[Dict[str, Any]]] = None


class LogSetRequest(BaseModel):
    exercise_id: str
    client_set_id: Optional[str] = None
    set_number: int = Field(ge=1, le=30)
    reps_completed: int = Field(ge=0, le=500)
    resistance_label: Optional[str] = Field(default=None, max_length=80)
    resistance_kg_est: Optional[float] = Field(default=None, ge=0, le=500)
    rpe: Optional[float] = Field(default=None, ge=1, le=10)
    notes: Optional[str] = Field(default=None, max_length=500)


class WorkoutSetLogOut(BaseModel):
    id: str
    session_id: str
    exercise_id: str
    client_set_id: str
    set_number: int
    reps_completed: int
    resistance_label: Optional[str]
    resistance_kg_est: Optional[float]
    rpe: Optional[float]
    notes: Optional[str]
    logged_at: datetime

    model_config = {"from_attributes": True}


class CompleteSessionRequest(BaseModel):
    duration_seconds: int = Field(ge=0, le=86400)
    notes: Optional[str] = Field(default=None, max_length=1000)


class WorkoutSessionOut(BaseModel):
    id: str
    user_id: str
    workout_id: Optional[str]
    workout_name: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime]
    duration_seconds: int
    notes: Optional[str]
    planned_exercises: List[Dict[str, Any]]
    set_logs: List[WorkoutSetLogOut] = []

    model_config = {"from_attributes": True}
