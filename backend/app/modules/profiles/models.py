from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, new_uuid, utc_now


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    sex: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # male | female | other
    height_cm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    current_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    target_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    primary_goal: Mapped[str] = mapped_column(String(40), default="muscle_gain", nullable=False)
    experience_level: Mapped[str] = mapped_column(String(30), default="beginner", nullable=False)
    activity_level: Mapped[str] = mapped_column(String(30), default="moderate", nullable=False)
    training_days_per_week: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    preferred_session_minutes: Mapped[int] = mapped_column(Integer, default=45, nullable=False)

    dietary_preference: Mapped[str] = mapped_column(String(30), default="vegetarian", nullable=False)
    food_allergies: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    food_restrictions: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    available_equipment: Mapped[List[str]] = mapped_column(
        JSON, default=lambda: ["resistance_loop_band", "long_resistance_band", "bodyweight"], nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="profile")


class UserSettings(Base):
    __tablename__ = "user_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    unit_weight: Mapped[str] = mapped_column(String(10), default="kg", nullable=False)
    unit_length: Mapped[str] = mapped_column(String(10), default="cm", nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata", nullable=False)
    voice_guidance_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    voice_rate: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    voice_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    sound_effects_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sound_volume: Mapped[float] = mapped_column(Float, default=0.8, nullable=False)
    default_rest_seconds: Mapped[int] = mapped_column(Integer, default=60, nullable=False)

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="settings")
