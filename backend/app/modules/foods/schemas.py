from typing import Literal, Optional
from pydantic import BaseModel, Field


class FoodCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    category: str = Field(default="custom", max_length=50)
    region: str = Field(default="Pan-Indian", max_length=50)
    dietary_type: Literal["vegetarian", "eggetarian", "non_vegetarian"] = "vegetarian"
    serving_unit: str = Field(default="g", max_length=40)
    serving_quantity: float = Field(gt=0, le=5000)
    calories: float = Field(ge=0, le=5000)
    protein_g: float = Field(ge=0, le=500)
    carbs_g: float = Field(ge=0, le=500)
    fat_g: float = Field(ge=0, le=500)
    fibre_g: float = Field(default=0.0, ge=0, le=200)
    source: str = Field(default="User Custom Entry", max_length=160)


class FoodOut(BaseModel):
    id: str
    name: str
    category: str
    region: str
    dietary_type: str
    serving_unit: str
    serving_quantity: float
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fibre_g: float
    source: str
    data_confidence: str
    is_custom: bool

    model_config = {"from_attributes": True}
