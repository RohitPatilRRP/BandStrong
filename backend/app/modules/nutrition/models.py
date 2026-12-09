from datetime import date, datetime
from typing import Optional

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, new_uuid, utc_now


class NutritionTarget(Base):
    __tablename__ = "nutrition_targets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    estimated_bmr: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_tdee: Mapped[float] = mapped_column(Float, nullable=False)
    calorie_surplus: Mapped[float] = mapped_column(Float, default=300.0, nullable=False)
    daily_calories: Mapped[float] = mapped_column(Float, nullable=False)
    protein_g: Mapped[float] = mapped_column(Float, nullable=False)
    carbs_g: Mapped[float] = mapped_column(Float, nullable=False)
    fat_g: Mapped[float] = mapped_column(Float, nullable=False)
    protein_g_per_kg: Mapped[float] = mapped_column(Float, default=1.8, nullable=False)
    estimation_method: Mapped[str] = mapped_column(String(100), default="Mifflin-St Jeor Equation (Estimate)", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class DailyNutritionLog(Base):
    __tablename__ = "daily_nutrition_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    log_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    meal_slot: Mapped[str] = mapped_column(String(30), nullable=False)  # breakfast | mid_morning_snack | lunch | evening_snack | dinner | before_bed
    food_id: Mapped[Optional[str]] = mapped_column(String(80), ForeignKey("foods.id", ondelete="SET NULL"), nullable=True)
    food_name: Mapped[str] = mapped_column(String(140), nullable=False)
    servings: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    calories: Mapped[float] = mapped_column(Float, nullable=False)
    protein_g: Mapped[float] = mapped_column(Float, nullable=False)
    carbs_g: Mapped[float] = mapped_column(Float, nullable=False)
    fat_g: Mapped[float] = mapped_column(Float, nullable=False)
    fibre_g: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class MealPlan(Base):
    __tablename__ = "meal_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    dietary_preference: Mapped[str] = mapped_column(String(30), default="vegetarian", nullable=False)
    days_count: Mapped[int] = mapped_column(Integer, default=7, nullable=False)
    items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
