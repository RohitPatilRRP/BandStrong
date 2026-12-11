from datetime import date
from typing import Any, Dict, List, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db, new_uuid, utc_now
from app.core.dependencies import get_current_user
from app.modules.body_metrics.models import BodyWeightEntry
from app.modules.foods.models import Food
from app.modules.habits.models import Habit, HabitCompletion
from app.modules.nutrition.models import DailyNutritionLog
from app.modules.sync.models import SyncOperation
from app.modules.users.models import User
from app.modules.workouts.models import WorkoutSession, WorkoutSetLog

router = APIRouter(prefix="/sync", tags=["sync"])


class SyncOperationIn(BaseModel):
    client_operation_id: str
    operation_type: Literal["log_set", "complete_workout", "log_food", "toggle_habit", "log_weight"]
    payload: Dict[str, Any]


class SyncBatchRequest(BaseModel):
    operations: List[SyncOperationIn]


@router.post("/batch")
def sync_batch(
    body: SyncBatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """
    Idempotent offline sync endpoint.
    Duplicate client_operation_ids for the same user are acknowledged without re-applying.
    """
    processed_ids: List[str] = []
    skipped_duplicates: List[str] = []
    operation_ids = {op.client_operation_id for op in body.operations}
    seen_ids = {
        operation_id
        for (operation_id,) in db.query(SyncOperation.client_operation_id)
        .filter(
            SyncOperation.user_id == current_user.id,
            SyncOperation.client_operation_id.in_(operation_ids),
        )
        .all()
    }

    for op in body.operations:
        if op.client_operation_id in seen_ids:
            processed_ids.append(op.client_operation_id)
            skipped_duplicates.append(op.client_operation_id)
            continue

        p = op.payload
        if op.operation_type == "log_weight":
            db.add(
                BodyWeightEntry(
                    user_id=current_user.id,
                    weight_kg=float(p["weight_kg"]),
                    recorded_date=date.fromisoformat(str(p["recorded_date"])),
                    notes=p.get("notes"),
                )
            )
        elif op.operation_type == "toggle_habit":
            habit_id = str(p["habit_id"])
            comp_date = date.fromisoformat(str(p["completed_date"]))
            habit = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
            if habit:
                cur = (
                    db.query(HabitCompletion)
                    .filter(HabitCompletion.habit_id == habit_id, HabitCompletion.completed_date == comp_date)
                    .first()
                )
                if cur is None:
                    db.add(HabitCompletion(habit_id=habit_id, user_id=current_user.id, completed_date=comp_date))
        elif op.operation_type == "log_food":
            food = db.query(Food).filter(Food.id == str(p["food_id"])).first()
            if food:
                servings = float(p.get("servings", 1.0))
                db.add(
                    DailyNutritionLog(
                        user_id=current_user.id,
                        log_date=date.fromisoformat(str(p["log_date"])),
                        meal_slot=str(p.get("meal_slot", "lunch")),
                        food_id=food.id,
                        food_name=food.name,
                        servings=servings,
                        calories=round(food.calories * servings, 1),
                        protein_g=round(food.protein_g * servings, 1),
                        carbs_g=round(food.carbs_g * servings, 1),
                        fat_g=round(food.fat_g * servings, 1),
                        fibre_g=round(food.fibre_g * servings, 1),
                    )
                )
        elif op.operation_type == "log_set":
            session_id = str(p["session_id"])
            sess = (
                db.query(WorkoutSession)
                .filter(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
                .first()
            )
            if sess:
                client_set_id = str(p.get("client_set_id") or op.client_operation_id)
                dup_set = (
                    db.query(WorkoutSetLog)
                    .filter(WorkoutSetLog.session_id == session_id, WorkoutSetLog.client_set_id == client_set_id)
                    .first()
                )
                if dup_set is None:
                    db.add(
                        WorkoutSetLog(
                            session_id=session_id,
                            user_id=current_user.id,
                            exercise_id=str(p["exercise_id"]),
                            client_set_id=client_set_id,
                            set_number=int(p.get("set_number", 1)),
                            reps_completed=int(p.get("reps_completed", 10)),
                            resistance_label=p.get("resistance_label"),
                            resistance_kg_est=p.get("resistance_kg_est"),
                            rpe=p.get("rpe"),
                        )
                    )
        elif op.operation_type == "complete_workout":
            sess = (
                db.query(WorkoutSession)
                .filter(WorkoutSession.id == str(p["session_id"]), WorkoutSession.user_id == current_user.id)
                .first()
            )
            if sess and sess.status == "in_progress":
                sess.status = "completed"
                sess.completed_at = utc_now()
                sess.duration_seconds = int(p.get("duration_seconds", 0))

        db.add(
            SyncOperation(
                id=new_uuid(),
                user_id=current_user.id,
                client_operation_id=op.client_operation_id,
                operation_type=op.operation_type,
                payload=p,
            )
        )
        processed_ids.append(op.client_operation_id)
        seen_ids.add(op.client_operation_id)

    db.commit()
    return {
        "processed_ids": processed_ids,
        "skipped_duplicates": skipped_duplicates,
    }
