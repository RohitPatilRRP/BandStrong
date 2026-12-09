from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class NutritionCalculateRequest(BaseModel):
    age: int = Field(ge=13, le=100)
    sex: Literal["male", "female", "other"] = "male"
    height_cm: float = Field(gt=80, lt=260)
    weight_kg: float = Field(gt=25, lt=300)
    activity_level: Literal["sedentary", "light", "moderate", "active", "very_active"] = "moderate"
    goal: Literal["muscle_gain", "general_strength", "weight_gain", "muscle_endurance", "full_body_fitness"] = "weight_gain"
    surplus_kcal: float = Field(default=300.0, ge=0, le=500)
    protein_g_per_kg: float = Field(default=1.8, ge=1.2, le=2.5)
    save_target: bool = True


class NutritionTargetOut(BaseModel):
    id: str
    estimated_bmr: float
    estimated_tdee: float
    calorie_surplus: float
    daily_calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    protein_g_per_kg: float
    estimation_method: str

    model_config = {"from_attributes": True}


class NutritionLogCreate(BaseModel):
    log_date: date
    meal_slot: Literal["breakfast", "mid_morning_snack", "lunch", "evening_snack", "dinner", "before_bed"]
    food_id: str
    servings: float = Field(gt=0, le=50)


class NutritionLogOut(BaseModel):
    id: str
    log_date: date
    meal_slot: str
    food_id: Optional[str]
    food_name: str
    servings: float
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fibre_g: float
    created_at: datetime

    model_config = {"from_attributes": True}


class DailyNutritionSummaryOut(BaseModel):
    log_date: date
    total_calories: float
    total_protein_g: float
    total_carbs_g: float
    total_fat_g: float
    total_fibre_g: float
    target: Optional[NutritionTargetOut]
    logs: List[NutritionLogOut]


class MealPlanItemIn(BaseModel):
    day_index: int = Field(ge=1, le=7)
    meal_slot: Literal["breakfast", "mid_morning_snack", "lunch", "evening_snack", "dinner", "before_bed"]
    food_id: str
    servings: float = Field(gt=0, le=20)


class MealPlanCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    dietary_preference: Literal["vegetarian", "eggetarian", "non_vegetarian"] = "vegetarian"
    days_count: int = Field(default=7, ge=1, le=7)
    items: List[MealPlanItemIn] = Field(min_length=1)


class MealPlanOut(BaseModel):
    id: str
    name: str
    dietary_preference: str
    days_count: int
    items: List[Dict[str, Any]]
    created_at: datetime

    model_config = {"from_attributes": True}
