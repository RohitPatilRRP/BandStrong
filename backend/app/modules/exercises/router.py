from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import bearer_scheme, get_current_user
from app.core.security import decode_token
from app.modules.exercises.models import Exercise, ExerciseMuscle, FavouriteExercise
from app.modules.exercises.schemas import ExerciseOut
from app.modules.users.models import User

router = APIRouter(prefix="/exercises", tags=["exercises"])


def _optional_user_id(credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme)) -> Optional[str]:
    if not credentials or not credentials.credentials:
        return None
    try:
        return decode_token(credentials.credentials, expected_type="access")
    except Exception:
        return None


def _to_exercise_out(ex: Exercise, fav_ids: set[str]) -> ExerciseOut:
    out = ExerciseOut.model_validate(ex)
    out.is_favourite = ex.id in fav_ids
    return out


@router.get("", response_model=List[ExerciseOut])
def list_exercises(
    muscle_group: Optional[str] = Query(default=None),
    equipment: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    goal: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    favourites_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    user_id: Optional[str] = Depends(_optional_user_id),
) -> List[ExerciseOut]:
    query = db.query(Exercise).options(joinedload(Exercise.muscle_activations))

    if muscle_group:
        mg_id = muscle_group if muscle_group.startswith("mg-") else f"mg-{muscle_group}"
        query = query.join(ExerciseMuscle, Exercise.id == ExerciseMuscle.exercise_id).filter(
            ExerciseMuscle.muscle_group_id == mg_id
        )

    if difficulty:
        query = query.filter(Exercise.difficulty == difficulty)

    if category:
        query = query.filter(Exercise.category == category)

    if search:
        term = f"%{search.strip().lower()}%"
        query = query.filter(Exercise.name.ilike(term) | Exercise.starting_position.ilike(term))

    exercises = query.distinct().order_by(Exercise.name.asc()).all()

    fav_ids: set[str] = set()
    if user_id:
        fav_rows = db.query(FavouriteExercise.exercise_id).filter(FavouriteExercise.user_id == user_id).all()
        fav_ids = {r[0] for r in fav_rows}

    if equipment:
        exercises = [ex for ex in exercises if equipment in ex.equipment]
    if goal:
        exercises = [ex for ex in exercises if goal in ex.goal_tags]
    if favourites_only:
        exercises = [ex for ex in exercises if ex.id in fav_ids]

    return [_to_exercise_out(ex, fav_ids) for ex in exercises]


@router.get("/{exercise_id_or_slug}", response_model=ExerciseOut)
def get_exercise(
    exercise_id_or_slug: str,
    db: Session = Depends(get_db),
    user_id: Optional[str] = Depends(_optional_user_id),
) -> ExerciseOut:
    ex = (
        db.query(Exercise)
        .options(joinedload(Exercise.muscle_activations))
        .filter((Exercise.id == exercise_id_or_slug) | (Exercise.slug == exercise_id_or_slug))
        .first()
    )
    if ex is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found.")

    fav_ids: set[str] = set()
    if user_id:
        is_fav = (
            db.query(FavouriteExercise)
            .filter(FavouriteExercise.user_id == user_id, FavouriteExercise.exercise_id == ex.id)
            .first()
        )
        if is_fav:
            fav_ids.add(ex.id)
    return _to_exercise_out(ex, fav_ids)


@router.post("/{exercise_id}/favourite", status_code=status.HTTP_201_CREATED)
def add_favourite(
    exercise_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    ex = db.query(Exercise).filter(Exercise.id == exercise_id).first()
    if ex is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found.")
    existing = (
        db.query(FavouriteExercise)
        .filter(FavouriteExercise.user_id == current_user.id, FavouriteExercise.exercise_id == exercise_id)
        .first()
    )
    if not existing:
        db.add(FavouriteExercise(user_id=current_user.id, exercise_id=exercise_id))
        db.commit()
    return {"exercise_id": exercise_id, "is_favourite": True}


@router.delete("/{exercise_id}/favourite", status_code=status.HTTP_200_OK)
def remove_favourite(
    exercise_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    db.query(FavouriteExercise).filter(
        FavouriteExercise.user_id == current_user.id, FavouriteExercise.exercise_id == exercise_id
    ).delete()
    db.commit()
    return {"exercise_id": exercise_id, "is_favourite": False}
