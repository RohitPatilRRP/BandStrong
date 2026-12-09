from datetime import datetime, timedelta, timezone
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db, utc_now
from app.core.dependencies import get_current_user
from app.modules.reminders.models import NotificationPreference, Reminder
from app.modules.users.models import User

router = APIRouter(prefix="/reminders", tags=["reminders"])


class ReminderCreate(BaseModel):
    reminder_type: Literal["workout", "meal", "hydration", "weight", "sleep", "recovery"]
    title: str = Field(min_length=2, max_length=120)
    time_hhmm: str = Field(pattern=r"^\d{2}:\d{2}$")
    repeat_frequency: Literal["daily", "weekdays", "weekends", "custom"] = "daily"
    is_active: bool = True


class ReminderOut(ReminderCreate):
    id: str
    snoozed_until: Optional[datetime]
    last_completed_at: Optional[datetime]
    model_config = {"from_attributes": True}


class NotificationPrefUpdate(BaseModel):
    web_push_enabled: Optional[bool] = None
    in_app_reminders_enabled: Optional[bool] = None
    push_endpoint: Optional[str] = Field(default=None, max_length=500)


@router.get("", response_model=List[ReminderOut])
def list_reminders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[Reminder]:
    return (
        db.query(Reminder)
        .filter(Reminder.user_id == current_user.id)
        .order_by(Reminder.time_hhmm.asc())
        .all()
    )


@router.post("", response_model=ReminderOut, status_code=status.HTTP_201_CREATED)
def create_reminder(
    payload: ReminderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    rem = Reminder(user_id=current_user.id, **payload.model_dump())
    db.add(rem)
    db.commit()
    db.refresh(rem)
    return rem


@router.put("/{reminder_id}", response_model=ReminderOut)
def update_reminder(
    reminder_id: str,
    payload: ReminderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if rem is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")
    for k, v in payload.model_dump().items():
        setattr(rem, k, v)
    db.commit()
    db.refresh(rem)
    return rem


@router.post("/{reminder_id}/snooze", response_model=ReminderOut)
def snooze_reminder(
    reminder_id: str,
    minutes: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if rem is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")
    rem.snoozed_until = datetime.now(timezone.utc) + timedelta(minutes=max(5, min(240, minutes)))
    db.commit()
    db.refresh(rem)
    return rem


@router.post("/{reminder_id}/complete", response_model=ReminderOut)
def complete_reminder(
    reminder_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if rem is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")
    rem.last_completed_at = utc_now()
    rem.snoozed_until = None
    db.commit()
    db.refresh(rem)
    return rem


@router.delete("/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reminder(
    reminder_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if rem is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")
    db.delete(rem)
    db.commit()


@router.get("/preferences")
def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == current_user.id).first()
    if pref is None:
        pref = NotificationPreference(user_id=current_user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return {
        "web_push_enabled": pref.web_push_enabled,
        "in_app_reminders_enabled": pref.in_app_reminders_enabled,
        "push_endpoint": pref.push_endpoint,
        "platform_note": (
            "Notification permissions and background delivery depend on your browser and OS. "
            "On iOS Safari, Web Push requires installing the PWA to the Home Screen (iOS 16.4+); "
            "in-app reminders remain active as a reliable fallback."
        ),
    }


@router.put("/preferences")
def update_notification_preferences(
    payload: NotificationPrefUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == current_user.id).first()
    if pref is None:
        pref = NotificationPreference(user_id=current_user.id)
        db.add(pref)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(pref, k, v)
    db.commit()
    db.refresh(pref)
    return {
        "web_push_enabled": pref.web_push_enabled,
        "in_app_reminders_enabled": pref.in_app_reminders_enabled,
        "push_endpoint": pref.push_endpoint,
    }
