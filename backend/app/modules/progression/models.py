from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, new_uuid, utc_now


class ResistanceBand(Base):
    __tablename__ = "resistance_bands"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    band_type: Mapped[str] = mapped_column(String(40), nullable=False)  # loop | long | tube_handle
    colour: Mapped[str] = mapped_column(String(40), nullable=False)
    manufacturer: Mapped[str] = mapped_column(String(80), default="User Specified", nullable=False)
    min_resistance_kg: Mapped[float] = mapped_column(Float, nullable=False)
    max_resistance_kg: Mapped[float] = mapped_column(Float, nullable=False)
    initial_length_cm: Mapped[float] = mapped_column(Float, default=104.0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class ProgressionRecommendation(Base):
    __tablename__ = "progression_recommendations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    exercise_id: Mapped[str] = mapped_column(String(36), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    recommendation_type: Mapped[str] = mapped_column(String(40), nullable=False)  # increase_reps | increase_resistance | increase_sets | harder_variation | recovery
    suggested_change: Mapped[str] = mapped_column(String(200), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)  # pending | accepted | rejected | modified
    user_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
