from typing import List
from sqlalchemy import Boolean, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class EducationArticle(Base):
    __tablename__ = "education_articles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), default="beginner", nullable=False)
    reading_time_minutes: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    is_beginner_path: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    content_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    references: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    related_exercise_slugs: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
