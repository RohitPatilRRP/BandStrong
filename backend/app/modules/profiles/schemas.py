from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class ProfileUpdate(BaseModel):
    age: Optional[int] = Field(default=None, ge=13, le=100)
    sex: Optional[Literal["male", "female", "other"]] = None
    height_cm: Optional[float] = Field(default=None, gt=80, lt=260)
    current_weight_kg: Optional[float] = Field(default=None, gt=25, lt=300)
    target_weight_kg: Optional[float] = Field(default=None, gt=25, lt=300)
    primary_goal: Optional[
        Literal["muscle_gain", "general_strength", "weight_gain", "muscle_endurance", "full_body_fitness"]
    ] = None
    experience_level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    activity_level: Optional[Literal["sedentary", "light", "moderate", "active", "very_active"]] = None
    training_days_per_week: Optional[int] = Field(default=None, ge=1, le=7)
    preferred_session_minutes: Optional[int] = Field(default=None, ge=15, le=180)
    dietary_preference: Optional[Literal["vegetarian", "eggetarian", "non_vegetarian"]] = None
    food_allergies: Optional[List[str]] = None
    food_restrictions: Optional[List[str]] = None
    available_equipment: Optional[List[str]] = None


class ProfileOut(BaseModel):
    id: str
    user_id: str
    age: Optional[int]
    sex: Optional[str]
    height_cm: Optional[float]
    current_weight_kg: Optional[float]
    target_weight_kg: Optional[float]
    primary_goal: str
    experience_level: str
    activity_level: str
    training_days_per_week: int
    preferred_session_minutes: int
    dietary_preference: str
    food_allergies: List[str]
    food_restrictions: List[str]
    available_equipment: List[str]

    model_config = {"from_attributes": True}


class SettingsUpdate(BaseModel):
    unit_weight: Optional[Literal["kg", "lb"]] = None
    unit_length: Optional[Literal["cm", "in"]] = None
    timezone: Optional[str] = Field(default=None, max_length=64)
    voice_guidance_enabled: Optional[bool] = None
    voice_rate: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    voice_name: Optional[str] = Field(default=None, max_length=120)
    sound_effects_enabled: Optional[bool] = None
    sound_volume: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    default_rest_seconds: Optional[int] = Field(default=None, ge=10, le=300)


class SettingsOut(BaseModel):
    id: str
    user_id: str
    unit_weight: str
    unit_length: str
    timezone: str
    voice_guidance_enabled: bool
    voice_rate: float
    voice_name: Optional[str]
    sound_effects_enabled: bool
    sound_volume: float
    default_rest_seconds: int

    model_config = {"from_attributes": True}
