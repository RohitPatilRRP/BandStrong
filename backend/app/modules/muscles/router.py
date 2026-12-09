from collections import Counter
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.exercises.models import Exercise, ExerciseMuscle
from app.modules.muscles.models import MuscleGroup
from app.modules.muscles.schemas import MuscleGroupSummaryOut

router = APIRouter(prefix="/muscles", tags=["muscles"])


def _build_group_summary(db: Session, group: MuscleGroup) -> MuscleGroupSummaryOut:
    exercises = (
        db.query(Exercise)
        .join(ExerciseMuscle, Exercise.id == ExerciseMuscle.exercise_id)
        .filter(ExerciseMuscle.muscle_group_id == group.id)
        .distinct()
        .all()
    )
    equipment_set = sorted({eq for ex in exercises for eq in ex.equipment})
    diff_counts = dict(Counter(ex.difficulty for ex in exercises))
    return MuscleGroupSummaryOut(
        id=group.id,
        slug=group.slug,
        name=group.name,
        body_region=group.body_region,
        svg_view=group.svg_view,
        primary_muscles=group.primary_muscles,
        secondary_muscles=group.secondary_muscles,
        recommended_weekly_frequency=group.recommended_weekly_frequency,
        recommended_weekly_sets=group.recommended_weekly_sets,
        recovery_hours=group.recovery_hours,
        recovery_info=group.recovery_info,
        description=group.description,
        exercise_count=len(exercises),
        available_equipment=equipment_set,
        difficulty_distribution=diff_counts,
    )


@router.get("/groups", response_model=List[MuscleGroupSummaryOut])
def list_muscle_groups(db: Session = Depends(get_db)) -> List[MuscleGroupSummaryOut]:
    groups = db.query(MuscleGroup).order_by(MuscleGroup.name.asc()).all()
    return [_build_group_summary(db, g) for g in groups]


@router.get("/groups/{group_id_or_slug}", response_model=MuscleGroupSummaryOut)
def get_muscle_group(group_id_or_slug: str, db: Session = Depends(get_db)) -> MuscleGroupSummaryOut:
    group = (
        db.query(MuscleGroup)
        .filter((MuscleGroup.id == group_id_or_slug) | (MuscleGroup.slug == group_id_or_slug))
        .first()
    )
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Muscle group not found.")
    return _build_group_summary(db, group)
