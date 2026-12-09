from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, new_uuid, utc_now


class TrainingProgramme(Base):
    __tablename__ = "training_programmes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )  # Null = built-in system programme
    slug: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    goal: Mapped[str] = mapped_column(String(40), nullable=False)
    experience_level: Mapped[str] = mapped_column(String(30), nullable=False)
    duration_weeks: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    days_per_week: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    session_minutes: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    equipment_required: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    schedule: Mapped[list] = mapped_column(JSON, default=list, nullable=False)  # list of day templates
    is_built_in: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class ProgrammeAssignment(Base):
    __tablename__ = "programme_assignments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    programme_id: Mapped[str] = mapped_column(String(36), ForeignKey("training_programmes.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)  # active | paused | completed
    current_week: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    completed_workouts_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_planned_workouts: Mapped[int] = mapped_column(Integer, default=24, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
