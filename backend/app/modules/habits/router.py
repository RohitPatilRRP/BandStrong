from datetime import date, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.habits.models import Habit, HabitCompletion
from app.modules.users.models import User

router = APIRouter(prefix="/habits", tags=["habits"])

DEFAULT_HABITS = [
    ("Workout completed", "training", "1 session"),
    ("Breakfast completed", "nutrition", "High protein"),
    ("Lunch completed", "nutrition", "Balanced meal"),
    ("Evening snack completed", "nutrition", "Calorie boost"),
    ("Dinner completed", "nutrition", "Home-cooked"),
    ("Calorie target reached", "nutrition", "Daily target"),
    ("Protein target reached", "nutrition", "1.6-2.2 g/kg"),
    ("Water target reached", "hydration", "3.0 L"),
    ("Sleep duration >= 7.5h", "recovery", "7.5+ hours"),
    ("Morning weigh-in logged", "tracking", "Scheduled days"),
]


class HabitCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(default="general", max_length=40)
    target_label: Optional[str] = Field(default=None, max_length=60)


class HabitToggleRequest(BaseModel):
    completed_date: date
    value_note: Optional[str] = Field(default=None, max_length=80)


def _ensure_default_habits(db: Session, user_id: str) -> List[Habit]:
    habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active.is_(True)).all()
    if not habits:
        for name, cat, label in DEFAULT_HABITS:
            db.add(Habit(user_id=user_id, name=name, category=cat, target_label=label))
        db.commit()
        habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active.is_(True)).all()
    return habits


@router.get("")
def list_habits_for_date(
    target_date: date = Query(default_factory=date.today),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[dict]:
    habits = _ensure_default_habits(db, current_user.id)
    completions = (
        db.query(HabitCompletion)
        .filter(HabitCompletion.user_id == current_user.id, HabitCompletion.completed_date == target_date)
        .all()
    )
    comp_map = {c.habit_id: c for c in completions}

    return [
        {
            "id": h.id,
            "name": h.name,
            "category": h.category,
            "target_label": h.target_label,
            "completed": h.id in comp_map,
            "value_note": comp_map[h.id].value_note if h.id in comp_map else None,
        }
        for h in habits
    ]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_habit(
    payload: HabitCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    habit = Habit(user_id=current_user.id, **payload.model_dump())
    db.add(habit)
    db.commit()
    db.refresh(habit)
    return {
        "id": habit.id,
        "name": habit.name,
        "category": habit.category,
        "target_label": habit.target_label,
        "completed": False,
    }


@router.post("/{habit_id}/toggle")
def toggle_habit(
    habit_id: str,
    payload: HabitToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
    if habit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found.")

    existing = (
        db.query(HabitCompletion)
        .filter(HabitCompletion.habit_id == habit_id, HabitCompletion.completed_date == payload.completed_date)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"habit_id": habit_id, "completed_date": str(payload.completed_date), "completed": False}

    db.add(
        HabitCompletion(
            habit_id=habit_id,
            user_id=current_user.id,
            completed_date=payload.completed_date,
            value_note=payload.value_note,
        )
    )
    db.commit()
    return {"habit_id": habit_id, "completed_date": str(payload.completed_date), "completed": True}


@router.get("/stats")
def get_habit_stats(
    reference_date: date = Query(default_factory=date.today),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    habits = _ensure_default_habits(db, current_user.id)
    total_habits = len(habits)
    if total_habits == 0:
        return {"current_streak_days": 0, "weekly_completion_pct": 0.0, "monthly_consistency_pct": 0.0}

    start_30 = reference_date - timedelta(days=29)
    completions = (
        db.query(HabitCompletion)
        .filter(
            HabitCompletion.user_id == current_user.id,
            HabitCompletion.completed_date >= start_30,
            HabitCompletion.completed_date <= reference_date,
        )
        .all()
    )
    by_day: dict[date, int] = {}
    for c in completions:
        by_day[c.completed_date] = by_day.get(c.completed_date, 0) + 1

    # Current streak: consecutive days ending on reference_date (or yesterday) with >= 50% habits completed
    streak = 0
    cursor = reference_date
    threshold = max(1, total_habits // 2)
    if by_day.get(cursor, 0) < threshold:
        cursor = reference_date - timedelta(days=1)
    while by_day.get(cursor, 0) >= threshold:
        streak += 1
        cursor -= timedelta(days=1)

    week_days = [reference_date - timedelta(days=i) for i in range(7)]
    week_completed = sum(by_day.get(d, 0) for d in week_days)
    weekly_pct = round((week_completed / (7 * total_habits)) * 100.0, 1)

    month_completed = sum(by_day.values())
    monthly_pct = round((month_completed / (30 * total_habits)) * 100.0, 1)

    return {
        "current_streak_days": streak,
        "weekly_completion_pct": min(100.0, weekly_pct),
        "monthly_consistency_pct": min(100.0, monthly_pct),
        "total_active_habits": total_habits,
    }
