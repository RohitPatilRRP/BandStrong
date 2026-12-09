from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.body_metrics.domain import compute_rolling_averages
from app.modules.body_metrics.models import BodyWeightEntry
from app.modules.exercises.models import Exercise
from app.modules.muscles.models import MuscleGroup
from app.modules.nutrition.models import DailyNutritionLog, NutritionTarget
from app.modules.users.models import User
from app.modules.workouts.models import WorkoutSession, WorkoutSetLog

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary")
def get_analytics_summary(
    days: int = Query(default=7, ge=7, le=90),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    now_utc = datetime.now(timezone.utc)
    cutoff_dt = now_utc - timedelta(days=days)
    today = date.today()
    cutoff_date = today - timedelta(days=days - 1)

    sessions = (
        db.query(WorkoutSession)
        .filter(
            WorkoutSession.user_id == current_user.id,
            WorkoutSession.status == "completed",
            WorkoutSession.started_at >= cutoff_dt,
        )
        .all()
    )
    session_ids = [s.id for s in sessions]
    set_logs = (
        db.query(WorkoutSetLog)
        .filter(WorkoutSetLog.session_id.in_(session_ids))
        .all()
        if session_ids
        else []
    )

    ex_to_mg = {e.id: e.primary_muscle_group_id for e in db.query(Exercise).all()}
    mg_names = {m.id: m.name for m in db.query(MuscleGroup).all()}

    muscle_sets: dict[str, int] = defaultdict(int)
    for lg in set_logs:
        mg_id = ex_to_mg.get(lg.exercise_id)
        if mg_id:
            muscle_sets[mg_names.get(mg_id, mg_id)] += 1

    undertrained = [
        name
        for mg_id, name in mg_names.items()
        if muscle_sets.get(name, 0) < (4 if days <= 7 else 12)
    ]

    # Nutrition
    nut_logs = (
        db.query(DailyNutritionLog)
        .filter(DailyNutritionLog.user_id == current_user.id, DailyNutritionLog.log_date >= cutoff_date)
        .all()
    )
    by_day_kcal: dict[date, float] = defaultdict(float)
    by_day_prot: dict[date, float] = defaultdict(float)
    by_day_carbs: dict[date, float] = defaultdict(float)
    by_day_fat: dict[date, float] = defaultdict(float)
    for nl in nut_logs:
        by_day_kcal[nl.log_date] += nl.calories
        by_day_prot[nl.log_date] += nl.protein_g
        by_day_carbs[nl.log_date] += nl.carbs_g
        by_day_fat[nl.log_date] += nl.fat_g

    logged_days = len(by_day_kcal)
    avg_kcal = round(sum(by_day_kcal.values()) / logged_days, 1) if logged_days else 0.0
    avg_prot = round(sum(by_day_prot.values()) / logged_days, 1) if logged_days else 0.0
    avg_carbs = round(sum(by_day_carbs.values()) / logged_days, 1) if logged_days else 0.0
    avg_fat = round(sum(by_day_fat.values()) / logged_days, 1) if logged_days else 0.0

    target = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
    kcal_adherence_pct = (
        round(min(150.0, (avg_kcal / target.daily_calories) * 100.0), 1)
        if target and target.daily_calories > 0 and logged_days > 0
        else None
    )

    # Body weight
    weights = (
        db.query(BodyWeightEntry)
        .filter(BodyWeightEntry.user_id == current_user.id)
        .order_by(BodyWeightEntry.recorded_date.asc())
        .all()
    )
    weight_stats = compute_rolling_averages([(w.recorded_date, w.weight_kg) for w in weights])

    return {
        "window_days": days,
        "workout_analytics": {
            "completed_sessions": len(sessions),
            "total_duration_minutes": round(sum(s.duration_seconds for s in sessions) / 60.0, 1),
            "total_sets_completed": len(set_logs),
            "muscle_group_sets": [
                {"muscle_group": name, "sets": muscle_sets.get(name, 0)}
                for name in sorted(mg_names.values())
            ],
            "undertrained_muscle_groups": undertrained if sessions else [],
        },
        "nutrition_analytics": {
            "days_logged": logged_days,
            "average_calories": avg_kcal,
            "average_protein_g": avg_prot,
            "average_carbs_g": avg_carbs,
            "average_fat_g": avg_fat,
            "calorie_adherence_pct": kcal_adherence_pct,
        },
        "body_analytics": {
            **weight_stats,
            "history": [{"date": str(w.recorded_date), "weight_kg": w.weight_kg} for w in weights[-30:]],
        },
    }
