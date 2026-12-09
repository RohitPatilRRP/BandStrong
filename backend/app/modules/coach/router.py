from datetime import date, datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.body_metrics.domain import compute_rolling_averages
from app.modules.body_metrics.models import BodyWeightEntry
from app.modules.exercises.models import Exercise
from app.modules.nutrition.models import DailyNutritionLog, NutritionTarget
from app.modules.profiles.models import UserProfile
from app.modules.progression.models import ProgressionRecommendation
from app.modules.users.models import User
from app.modules.workouts.models import WorkoutSession, WorkoutSetLog

router = APIRouter(prefix="/coach", tags=["coach"])


@router.get("/insights")
def get_coach_insights(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """
    Deterministic, explainable personal coaching engine.
    Analyses persisted training, weight, nutrition, and progression records.
    """
    insights: List[dict] = []
    now_utc = datetime.now(timezone.utc)
    week_ago = now_utc - timedelta(days=7)

    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    recent_sessions = (
        db.query(WorkoutSession)
        .filter(
            WorkoutSession.user_id == current_user.id,
            WorkoutSession.status == "completed",
            WorkoutSession.started_at >= week_ago,
        )
        .order_by(WorkoutSession.started_at.desc())
        .all()
    )

    planned_days = profile.training_days_per_week if profile else 3
    if len(recent_sessions) == 0:
        insights.append(
            {
                "category": "training",
                "priority": "high",
                "message": "No completed workouts logged in the past 7 days. Start with a 30-minute Beginner Full Body session today.",
                "rule": "weekly_session_count == 0",
            }
        )
    elif len(recent_sessions) < planned_days:
        insights.append(
            {
                "category": "training",
                "priority": "medium",
                "message": f"You completed {len(recent_sessions)} of your {planned_days} planned workouts this week. Schedule your next session to stay on track.",
                "rule": "weekly_session_count < planned_days",
            }
        )

    # Check if shoulders/chest were trained within last 24h (recovery reminder)
    if recent_sessions:
        latest_sess = recent_sessions[0]
        started = latest_sess.started_at
        if started.tzinfo is None:
            started = started.replace(tzinfo=timezone.utc)
        hours_since = (now_utc - started).total_seconds() / 3600.0
        if hours_since < 24:
            logs = db.query(WorkoutSetLog).filter(WorkoutSetLog.session_id == latest_sess.id).all()
            ex_ids = {l.exercise_id for l in logs}
            if ex_ids:
                trained_mgs = {
                    e.primary_muscle_group_id.replace("mg-", "")
                    for e in db.query(Exercise).filter(Exercise.id.in_(ex_ids)).all()
                }
                if trained_mgs:
                    insights.append(
                        {
                            "category": "recovery",
                            "priority": "info",
                            "message": f"You trained {', '.join(sorted(trained_mgs))} recently. Allow 36–48h recovery before another hard session on those muscles.",
                            "rule": "hours_since_last_session < 24",
                        }
                    )

    # Weight trend check
    weights = (
        db.query(BodyWeightEntry)
        .filter(BodyWeightEntry.user_id == current_user.id)
        .order_by(BodyWeightEntry.recorded_date.asc())
        .all()
    )
    w_stats = compute_rolling_averages([(w.recorded_date, w.weight_kg) for w in weights])
    if w_stats["weekly_trend_kg"] is not None:
        if w_stats["weekly_trend_kg"] <= 0.05 and profile and profile.primary_goal in {"weight_gain", "muscle_gain"}:
            insights.append(
                {
                    "category": "weight_gain",
                    "priority": "high",
                    "message": "Your 7-day rolling weight average has remained flat. Consider adding +150–200 kcal/day (e.g., 1 banana peanut milkshake or extra roti + dal).",
                    "rule": "rolling_weekly_trend <= 0.05kg for weight_gain goal",
                }
            )

    # Nutrition adherence check
    target = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
    today_logs = (
        db.query(DailyNutritionLog)
        .filter(DailyNutritionLog.user_id == current_user.id, DailyNutritionLog.log_date == date.today())
        .all()
    )
    if target and today_logs:
        prot_today = sum(l.protein_g for l in today_logs)
        if prot_today < target.protein_g * 0.6:
            insights.append(
                {
                    "category": "nutrition",
                    "priority": "medium",
                    "message": f"Protein intake today ({prot_today:.0f}g) is below 60% of your {target.protein_g:.0f}g target. Add paneer, boiled eggs, soya chunks, or sattu.",
                    "rule": "today_protein < 0.6 * target_protein",
                }
            )

    # Pending progression recommendations
    pending_recs = (
        db.query(ProgressionRecommendation)
        .filter(ProgressionRecommendation.user_id == current_user.id, ProgressionRecommendation.status == "pending")
        .count()
    )
    if pending_recs > 0:
        insights.append(
            {
                "category": "progression",
                "priority": "info",
                "message": f"You have {pending_recs} progressive overload recommendation(s) ready to review in Workouts.",
                "rule": "pending_progression_recommendations > 0",
            }
        )

    if not insights:
        insights.append(
            {
                "category": "general",
                "priority": "info",
                "message": "Consistency looks solid! Keep logging your sets, meals, and morning weigh-ins.",
                "rule": "all_checks_nominal",
            }
        )

    return {"provider": "deterministic_rules_v1", "insights": insights}
