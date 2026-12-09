from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.profiles.models import UserProfile, UserSettings
from app.modules.users.models import User
from app.modules.users.schemas import UserOut

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.get("/me/export")
def export_user_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Export all user-owned records as a portable JSON bundle."""
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()

    export_bundle: Dict[str, Any] = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "created_at": current_user.created_at.isoformat(),
        },
        "profile": {
            "age": profile.age if profile else None,
            "sex": profile.sex if profile else None,
            "height_cm": profile.height_cm if profile else None,
            "current_weight_kg": profile.current_weight_kg if profile else None,
            "target_weight_kg": profile.target_weight_kg if profile else None,
            "primary_goal": profile.primary_goal if profile else None,
            "experience_level": profile.experience_level if profile else None,
            "available_equipment": profile.available_equipment if profile else [],
        },
        "settings": {
            "unit_weight": settings.unit_weight if settings else "kg",
            "unit_length": settings.unit_length if settings else "cm",
            "timezone": settings.timezone if settings else "Asia/Kolkata",
        },
    }

    try:
        from app.modules.body_metrics.models import BodyMeasurement, BodyWeightEntry

        weights = db.query(BodyWeightEntry).filter(BodyWeightEntry.user_id == current_user.id).all()
        measurements = db.query(BodyMeasurement).filter(BodyMeasurement.user_id == current_user.id).all()
        export_bundle["body_weight_entries"] = [
            {"id": w.id, "weight_kg": w.weight_kg, "recorded_date": str(w.recorded_date), "notes": w.notes}
            for w in weights
        ]
        export_bundle["body_measurements"] = [
            {"id": m.id, "recorded_date": str(m.recorded_date), "chest_cm": m.chest_cm, "waist_cm": m.waist_cm, "biceps_cm": m.biceps_cm}
            for m in measurements
        ]
    except ImportError:
        pass

    try:
        from app.modules.workouts.models import Workout, WorkoutSession

        workouts = db.query(Workout).filter(Workout.user_id == current_user.id).all()
        sessions = db.query(WorkoutSession).filter(WorkoutSession.user_id == current_user.id).all()
        export_bundle["workouts"] = [{"id": wk.id, "name": wk.name} for wk in workouts]
        export_bundle["workout_sessions"] = [
            {"id": s.id, "workout_name": s.workout_name, "status": s.status, "started_at": s.started_at.isoformat()}
            for s in sessions
        ]
    except ImportError:
        pass

    try:
        from app.modules.nutrition.models import DailyNutritionLog, NutritionTarget

        nutrition_target = db.query(NutritionTarget).filter(NutritionTarget.user_id == current_user.id).first()
        nutrition_logs = db.query(DailyNutritionLog).filter(DailyNutritionLog.user_id == current_user.id).all()
        export_bundle["nutrition_target"] = (
            {
                "daily_calories": nutrition_target.daily_calories,
                "protein_g": nutrition_target.protein_g,
                "carbs_g": nutrition_target.carbs_g,
                "fat_g": nutrition_target.fat_g,
            }
            if nutrition_target
            else None
        )
        export_bundle["nutrition_logs_count"] = len(nutrition_logs)
    except ImportError:
        pass

    try:
        from app.modules.habits.models import Habit, HabitCompletion

        habits = db.query(Habit).filter(Habit.user_id == current_user.id).all()
        habit_completions = db.query(HabitCompletion).filter(HabitCompletion.user_id == current_user.id).all()
        export_bundle["habits_count"] = len(habits)
        export_bundle["habit_completions_count"] = len(habit_completions)
    except ImportError:
        pass

    return export_bundle


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    db.delete(current_user)
    db.commit()
