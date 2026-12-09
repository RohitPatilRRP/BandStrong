from typing import List
from sqlalchemy import ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class MuscleGroup(Base):
    __tablename__ = "muscle_groups"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    body_region: Mapped[str] = mapped_column(String(20), nullable=False)  # upper | core | lower
    svg_view: Mapped[str] = mapped_column(String(20), nullable=False)  # front | back | both
    primary_muscles: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    secondary_muscles: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    recommended_weekly_frequency: Mapped[str] = mapped_column(String(50), nullable=False)
    recommended_weekly_sets: Mapped[str] = mapped_column(String(50), nullable=False)
    recovery_hours: Mapped[int] = mapped_column(Integer, default=48, nullable=False)
    recovery_info: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    muscles = relationship("Muscle", back_populates="group", cascade="all, delete-orphan")


class Muscle(Base):
    __tablename__ = "muscles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    group_id: Mapped[str] = mapped_column(String(36), ForeignKey("muscle_groups.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    anatomical_region: Mapped[str] = mapped_column(String(80), nullable=False)

    group = relationship("MuscleGroup", back_populates="muscles")
