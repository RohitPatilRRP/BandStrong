from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, new_uuid, utc_now


class Reminder(Base):
    __tablename__ = "reminders"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    reminder_type: Mapped[str] = mapped_column(String(40), nullable=False)  # workout | meal | hydration | weight | sleep | recovery
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    time_hhmm: Mapped[str] = mapped_column(String(5), nullable=False)  # e.g., "07:30"
    repeat_frequency: Mapped[str] = mapped_column(String(30), default="daily", nullable=False)  # daily | weekdays | weekends | custom
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    snoozed_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    web_push_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    in_app_reminders_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    push_endpoint: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
