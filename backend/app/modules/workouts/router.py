from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db, new_uuid, utc_now
from app.core.dependencies import get_current_user
from app.modules.exercises.models import Exercise
from app.modules.users.models import User
from app.modules.workouts.models import Workout, WorkoutExercise, WorkoutSession, WorkoutSetLog
from app.modules.workouts.schemas import (
    CompleteSessionRequest,
    LogSetRequest,
    SessionStartRequest,
    WorkoutCreate,
    WorkoutOut,
    WorkoutSessionOut,
    WorkoutSetLogOut,
)

router = APIRouter(tags=["workouts"])


def _estimate_duration_minutes(exercises: List[WorkoutExercise] | list) -> int:
    total_seconds = 0
    for ex in exercises:
        sets = ex.sets if hasattr(ex, "sets") else ex.get("sets", 3)
        rest = ex.rest_seconds if hasattr(ex, "rest_seconds") else ex.get("rest_seconds", 60)
        total_seconds += sets * (40 + rest)
    return max(5, round(total_seconds / 60))


@router.get("/workouts/samples")
def list_sample_workouts(db: Session = Depends(get_db)) -> List[dict]:
    samples = (
        db.query(Workout)
        .options(joinedload(Workout.exercises))
        .filter(Workout.is_sample.is_(True))
        .order_by(Workout.name.asc())
        .all()
    )
    ex_map = {e.id: e.name for e in db.query(Exercise).all()}
    return [
        {
            "id": s.id,
            "slug": s.slug,
            "name": s.name,
            "category": s.category or "General",
            "description": s.description or "",
            "estimated_duration_minutes": s.estimated_duration_minutes,
            "exercises": [
                {
                    "exercise_id": item.exercise_id,
                    "exercise_name": ex_map.get(item.exercise_id, item.exercise_id),
                    "sets": item.sets,
                    "target_reps": item.target_reps,
                    "rest_seconds": item.rest_seconds,
                    "tempo": item.tempo,
                    "band_resistance": item.band_resistance,
                }
                for item in s.exercises
            ],
        }
        for s in samples
    ]


@router.post("/workouts/samples/{slug}/clone", response_model=WorkoutOut, status_code=status.HTTP_201_CREATED)
def clone_sample_workout(
    slug: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    sample = (
        db.query(Workout)
        .options(joinedload(Workout.exercises))
        .filter(Workout.is_sample.is_(True), Workout.slug == slug)
        .first()
    )
    if sample is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sample workout not found.")

    workout = Workout(
        user_id=current_user.id,
        name=sample.name,
        description=sample.description,
        category=sample.category,
        is_template=True,
        is_sample=False,
        estimated_duration_minutes=sample.estimated_duration_minutes,
    )
    db.add(workout)
    db.flush()
    for idx, item in enumerate(sample.exercises):
        db.add(
            WorkoutExercise(
                workout_id=workout.id,
                exercise_id=item.exercise_id,
                order_index=idx,
                sets=item.sets,
                target_reps=item.target_reps,
                rest_seconds=item.rest_seconds,
                tempo=item.tempo,
                band_resistance=item.band_resistance,
            )
        )
    db.commit()
    db.refresh(workout)
    return workout


@router.get("/workouts", response_model=List[WorkoutOut])
def list_workouts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[Workout]:
    return (
        db.query(Workout)
        .options(joinedload(Workout.exercises))
        .filter(Workout.user_id == current_user.id)
        .order_by(Workout.updated_at.desc())
        .all()
    )


@router.post("/workouts", response_model=WorkoutOut, status_code=status.HTTP_201_CREATED)
def create_workout(
    payload: WorkoutCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    ex_ids = {item.exercise_id for item in payload.exercises}
    existing_count = db.query(Exercise).filter(Exercise.id.in_(ex_ids)).count()
    if existing_count != len(ex_ids):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more exercise IDs do not exist.")

    est_minutes = _estimate_duration_minutes(payload.exercises)
    workout = Workout(
        user_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description,
        is_template=payload.is_template,
        scheduled_day=payload.scheduled_day,
        estimated_duration_minutes=est_minutes,
    )
    db.add(workout)
    db.flush()

    for item in payload.exercises:
        db.add(
            WorkoutExercise(
                workout_id=workout.id,
                exercise_id=item.exercise_id,
                order_index=item.order_index,
                sets=item.sets,
                target_reps=item.target_reps,
                rest_seconds=item.rest_seconds,
                tempo=item.tempo,
                band_resistance=item.band_resistance,
                notes=item.notes,
            )
        )
    db.commit()
    db.refresh(workout)
    return workout


@router.get("/workouts/{workout_id}", response_model=WorkoutOut)
def get_workout(
    workout_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    workout = (
        db.query(Workout)
        .options(joinedload(Workout.exercises))
        .filter(Workout.id == workout_id, Workout.user_id == current_user.id)
        .first()
    )
    if workout is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found.")
    return workout


@router.put("/workouts/{workout_id}", response_model=WorkoutOut)
def update_workout(
    workout_id: str,
    payload: WorkoutCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    workout = db.query(Workout).filter(Workout.id == workout_id, Workout.user_id == current_user.id).first()
    if workout is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found.")

    ex_ids = {item.exercise_id for item in payload.exercises}
    if db.query(Exercise).filter(Exercise.id.in_(ex_ids)).count() != len(ex_ids):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="One or more exercise IDs do not exist.")

    workout.name = payload.name.strip()
    workout.description = payload.description
    workout.is_template = payload.is_template
    workout.scheduled_day = payload.scheduled_day
    workout.estimated_duration_minutes = _estimate_duration_minutes(payload.exercises)

    db.query(WorkoutExercise).filter(WorkoutExercise.workout_id == workout.id).delete()
    for item in payload.exercises:
        db.add(
            WorkoutExercise(
                workout_id=workout.id,
                exercise_id=item.exercise_id,
                order_index=item.order_index,
                sets=item.sets,
                target_reps=item.target_reps,
                rest_seconds=item.rest_seconds,
                tempo=item.tempo,
                band_resistance=item.band_resistance,
                notes=item.notes,
            )
        )
    db.commit()
    db.refresh(workout)
    return workout


@router.post("/workouts/{workout_id}/duplicate", response_model=WorkoutOut, status_code=status.HTTP_201_CREATED)
def duplicate_workout(
    workout_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    orig = (
        db.query(Workout)
        .options(joinedload(Workout.exercises))
        .filter(Workout.id == workout_id, Workout.user_id == current_user.id)
        .first()
    )
    if orig is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found.")

    copy = Workout(
        user_id=current_user.id,
        name=f"{orig.name} (Copy)",
        description=orig.description,
        is_template=orig.is_template,
        scheduled_day=orig.scheduled_day,
        estimated_duration_minutes=orig.estimated_duration_minutes,
    )
    db.add(copy)
    db.flush()
    for ex in orig.exercises:
        db.add(
            WorkoutExercise(
                workout_id=copy.id,
                exercise_id=ex.exercise_id,
                order_index=ex.order_index,
                sets=ex.sets,
                target_reps=ex.target_reps,
                rest_seconds=ex.rest_seconds,
                tempo=ex.tempo,
                band_resistance=ex.band_resistance,
                notes=ex.notes,
            )
        )
    db.commit()
    db.refresh(copy)
    return copy


@router.delete("/workouts/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workout(
    workout_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    workout = db.query(Workout).filter(Workout.id == workout_id, Workout.user_id == current_user.id).first()
    if workout is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found.")
    db.delete(workout)
    db.commit()


# ==================== SESSIONS ====================

@router.post("/sessions/start", response_model=WorkoutSessionOut, status_code=status.HTTP_201_CREATED)
def start_session(
    payload: SessionStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSession:
    workout_name = payload.workout_name or "Quick Guided Workout"
    planned = payload.planned_exercises or []

    if payload.workout_id:
        workout = (
            db.query(Workout)
            .options(joinedload(Workout.exercises))
            .filter(Workout.id == payload.workout_id, Workout.user_id == current_user.id)
            .first()
        )
        if workout is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found.")
        workout_name = workout.name
        ex_map = {
            e.id: e
            for e in db.query(Exercise).filter(Exercise.id.in_([we.exercise_id for we in workout.exercises])).all()
        }
        planned = [
            {
                "exercise_id": we.exercise_id,
                "exercise_name": ex_map[we.exercise_id].name if we.exercise_id in ex_map else we.exercise_id,
                "sets": we.sets,
                "target_reps": we.target_reps,
                "rest_seconds": we.rest_seconds,
                "tempo": we.tempo,
                "band_resistance": we.band_resistance,
            }
            for we in workout.exercises
        ]

    session = WorkoutSession(
        user_id=current_user.id,
        workout_id=payload.workout_id,
        workout_name=workout_name,
        planned_exercises=planned,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("/sessions/history", response_model=List[WorkoutSessionOut])
def list_session_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[WorkoutSession]:
    return (
        db.query(WorkoutSession)
        .options(joinedload(WorkoutSession.set_logs))
        .filter(WorkoutSession.user_id == current_user.id)
        .order_by(WorkoutSession.started_at.desc())
        .limit(50)
        .all()
    )


@router.get("/sessions/{session_id}", response_model=WorkoutSessionOut)
def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSession:
    session = (
        db.query(WorkoutSession)
        .options(joinedload(WorkoutSession.set_logs))
        .filter(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found.")
    return session


@router.post("/sessions/{session_id}/log-set", response_model=WorkoutSetLogOut, status_code=status.HTTP_201_CREATED)
def log_set(
    session_id: str,
    payload: LogSetRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSetLog:
    session = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found.")
    if session.status != "in_progress":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot log sets on a finished session.")

    client_set_id = payload.client_set_id or new_uuid()
    existing = (
        db.query(WorkoutSetLog)
        .filter(WorkoutSetLog.session_id == session_id, WorkoutSetLog.client_set_id == client_set_id)
        .first()
    )
    if existing is not None:
        return existing

    set_log = WorkoutSetLog(
        session_id=session.id,
        user_id=current_user.id,
        exercise_id=payload.exercise_id,
        client_set_id=client_set_id,
        set_number=payload.set_number,
        reps_completed=payload.reps_completed,
        resistance_label=payload.resistance_label,
        resistance_kg_est=payload.resistance_kg_est,
        rpe=payload.rpe,
        notes=payload.notes,
    )
    db.add(set_log)
    db.commit()
    db.refresh(set_log)
    return set_log


@router.post("/sessions/{session_id}/complete", response_model=WorkoutSessionOut)
def complete_session(
    session_id: str,
    payload: CompleteSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSession:
    session = (
        db.query(WorkoutSession)
        .options(joinedload(WorkoutSession.set_logs))
        .filter(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found.")

    if session.status == "completed":
        return session

    session.status = "completed"
    session.completed_at = utc_now()
    session.duration_seconds = payload.duration_seconds
    if payload.notes:
        session.notes = payload.notes
    db.commit()
    db.refresh(session)
    return session


@router.post("/sessions/{session_id}/cancel", response_model=WorkoutSessionOut)
def cancel_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSession:
    session = (
        db.query(WorkoutSession)
        .options(joinedload(WorkoutSession.set_logs))
        .filter(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found.")
    session.status = "cancelled"
    session.completed_at = utc_now()
    db.commit()
    db.refresh(session)
    return session
