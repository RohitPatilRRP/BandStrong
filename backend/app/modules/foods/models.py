from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, new_uuid, utc_now


class Food(Base):
    __tablename__ = "foods"

    id: Mapped[str] = mapped_column(String(80), primary_key=True, default=new_uuid)
    user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(140), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    region: Mapped[str] = mapped_column(String(50), default="Pan-Indian", nullable=False)
    dietary_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)  # vegetarian | eggetarian | non_vegetarian
    serving_unit: Mapped[str] = mapped_column(String(40), nullable=False)
    serving_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    calories: Mapped[float] = mapped_column(Float, nullable=False)
    protein_g: Mapped[float] = mapped_column(Float, nullable=False)
    carbs_g: Mapped[float] = mapped_column(Float, nullable=False)
    fat_g: Mapped[float] = mapped_column(Float, nullable=False)
    fibre_g: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    source: Mapped[str] = mapped_column(String(160), nullable=False)
    data_confidence: Mapped[str] = mapped_column(String(40), nullable=False)  # verified_ifct | usda_reference | standard_estimate | user_custom
    is_custom: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
