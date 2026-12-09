from collections import defaultdict
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.exercises.models import Exercise
from app.modules.progression.domain import (
    BandSpec,
    SessionExerciseSummary,
    calculate_band_resistance,
    evaluate_double_progression,
)
from app.modules.progression.models import ProgressionRecommendation, ResistanceBand
from app.modules.progression.schemas import (
    BandCalculateRequest,
    ProgressionRecommendationOut,
    ProgressionRespondRequest,
    ResistanceBandCreate,
    ResistanceBandOut,
)
from app.modules.users.models import User
from app.modules.workouts.models import WorkoutSession, WorkoutSetLog

router = APIRouter(tags=["progression"])


@router.get("/bands", response_model=List[ResistanceBandOut])
def list_bands(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ResistanceBand]:
    return (
        db.query(ResistanceBand)
        .filter(ResistanceBand.user_id == current_user.id)
        .order_by(ResistanceBand.min_resistance_kg.asc())
        .all()
    )


@router.post("/bands", response_model=ResistanceBandOut, status_code=status.HTTP_201_CREATED)
def create_band(
    payload: ResistanceBandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResistanceBand:
    if payload.min_resistance_kg > payload.max_resistance_kg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_resistance_kg cannot exceed max_resistance_kg.",
        )
    band = ResistanceBand(user_id=current_user.id, **payload.model_dump())
    db.add(band)
    db.commit()
    db.refresh(band)
    return band


@router.delete("/bands/{band_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_band(
    band_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    band = db.query(ResistanceBand).filter(ResistanceBand.id == band_id, ResistanceBand.user_id == current_user.id).first()
    if band is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resistance band not found.")
    db.delete(band)
    db.commit()


@router.post("/bands/calculate")
def calculate_bands(payload: BandCalculateRequest) -> dict:
    try:
        specs = [
            BandSpec(
                name=b.name,
                min_kg=b.min_resistance_kg,
                max_kg=b.max_resistance_kg,
                initial_length_cm=b.initial_length_cm,
            )
            for b in payload.bands
        ]
        return calculate_band_resistance(specs, payload.stretch_percentage)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/progression/recommendations", response_model=List[ProgressionRecommendationOut])
def get_progression_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ProgressionRecommendationOut]:
    # Generate fresh pending recommendations from completed sessions if none pending for an exercise
    sessions = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.user_id == current_user.id, WorkoutSession.status == "completed")
        .order_by(WorkoutSession.completed_at.desc())
        .limit(20)
        .all()
    )

    by_exercise: dict[str, list[SessionExerciseSummary]] = defaultdict(list)
    for sess in sessions:
        logs = (
            db.query(WorkoutSetLog)
            .filter(WorkoutSetLog.session_id == sess.id)
            .all()
        )
        ex_logs: dict[str, list[WorkoutSetLog]] = defaultdict(list)
        for lg in logs:
            ex_logs[lg.exercise_id].append(lg)
        for ex_id, items in ex_logs.items():
            reps = [i.reps_completed for i in items]
            rpes = [i.rpe for i in items if i.rpe is not None]
            res_vals = [i.resistance_kg_est for i in items if i.resistance_kg_est is not None]
            by_exercise[ex_id].append(
                SessionExerciseSummary(
                    reps_per_set=reps,
                    resistance_kg_est=sum(res_vals) / len(res_vals) if res_vals else None,
                    avg_rpe=sum(rpes) / len(rpes) if rpes else None,
                )
            )

    ex_map = {e.id: e.name for e in db.query(Exercise).all()}

    for ex_id, summaries in by_exercise.items():
        existing_pending = (
            db.query(ProgressionRecommendation)
            .filter(
                ProgressionRecommendation.user_id == current_user.id,
                ProgressionRecommendation.exercise_id == ex_id,
                ProgressionRecommendation.status == "pending",
            )
            .first()
        )
        if existing_pending is None:
            rec = evaluate_double_progression(ex_map.get(ex_id, ex_id), summaries)
            if rec:
                db.add(
                    ProgressionRecommendation(
                        user_id=current_user.id,
                        exercise_id=ex_id,
                        recommendation_type=rec["recommendation_type"],
                        suggested_change=rec["suggested_change"],
                        reason=rec["reason"],
                    )
                )
    db.commit()

    recs = (
        db.query(ProgressionRecommendation)
        .filter(ProgressionRecommendation.user_id == current_user.id)
        .order_by(ProgressionRecommendation.created_at.desc())
        .limit(30)
        .all()
    )
    out_list = []
    for r in recs:
        item = ProgressionRecommendationOut.model_validate(r)
        item.exercise_name = ex_map.get(r.exercise_id, r.exercise_id)
        out_list.append(item)
    return out_list


@router.post("/progression/recommendations/{rec_id}/respond", response_model=ProgressionRecommendationOut)
def respond_to_recommendation(
    rec_id: str,
    payload: ProgressionRespondRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressionRecommendationOut:
    rec = (
        db.query(ProgressionRecommendation)
        .filter(ProgressionRecommendation.id == rec_id, ProgressionRecommendation.user_id == current_user.id)
        .first()
    )
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    rec.status = payload.status
    rec.user_note = payload.user_note
    db.commit()
    db.refresh(rec)
    ex = db.query(Exercise).filter(Exercise.id == rec.exercise_id).first()
    out = ProgressionRecommendationOut.model_validate(rec)
    out.exercise_name = ex.name if ex else rec.exercise_id
    return out
