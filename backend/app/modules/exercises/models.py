from datetime import datetime
from typing import List, Optional

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, new_uuid, utc_now


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)  # compound | isolation | core | mobility
    difficulty: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # beginner | intermediate | advanced
    primary_muscle_group_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("muscle_groups.id"), index=True, nullable=False
    )
    equipment: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    goal_tags: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)

    starting_position: Mapped[str] = mapped_column(Text, nullable=False)
    steps: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    breathing: Mapped[str] = mapped_column(Text, nullable=False)
    tempo: Mapped[str] = mapped_column(String(30), default="2-1-2-0", nullable=False)
    recommended_reps: Mapped[str] = mapped_column(String(30), default="10-12", nullable=False)
    recommended_sets: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    rest_seconds: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    common_mistakes: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    safety_instructions: Mapped[str] = mapped_column(Text, nullable=False)
    easier_variation: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    harder_variation: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    related_exercise_slugs: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    illustration_key: Mapped[str] = mapped_column(String(80), nullable=False)
    video_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    muscle_activations = relationship("ExerciseMuscle", back_populates="exercise", cascade="all, delete-orphan")


class ExerciseMuscle(Base):
    __tablename__ = "exercise_muscles"
    __table_args__ = (UniqueConstraint("exercise_id", "muscle_group_id", name="uq_exercise_muscle_group"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    exercise_id: Mapped[str] = mapped_column(String(80), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    muscle_group_id: Mapped[str] = mapped_column(String(36), ForeignKey("muscle_groups.id", ondelete="CASCADE"), nullable=False)
    muscle_name: Mapped[str] = mapped_column(String(100), nullable=False)
    activation_level: Mapped[str] = mapped_column(String(20), nullable=False)  # primary | secondary | stabilising

    exercise = relationship("Exercise", back_populates="muscle_activations")


class FavouriteExercise(Base):
    __tablename__ = "favourite_exercises"
    __table_args__ = (UniqueConstraint("user_id", "exercise_id", name="uq_user_fav_exercise"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    exercise_id: Mapped[str] = mapped_column(String(80), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
