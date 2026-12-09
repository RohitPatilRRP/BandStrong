from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.foods.models import Food
from app.modules.foods.schemas import FoodCreate, FoodOut
from app.modules.users.models import User

router = APIRouter(prefix="/foods", tags=["foods"])


@router.get("", response_model=List[FoodOut])
def list_foods(
    search: Optional[str] = Query(default=None),
    dietary_type: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[Food]:
    query = db.query(Food).filter((Food.is_custom.is_(False)) | (Food.user_id == current_user.id))
    if search:
        term = f"%{search.strip().lower()}%"
        query = query.filter(Food.name.ilike(term) | Food.region.ilike(term))
    if dietary_type:
        if dietary_type == "vegetarian":
            query = query.filter(Food.dietary_type == "vegetarian")
        elif dietary_type == "eggetarian":
            query = query.filter(Food.dietary_type.in_(["vegetarian", "eggetarian"]))
    if category:
        query = query.filter(Food.category == category)

    return query.order_by(Food.is_custom.desc(), Food.name.asc()).all()


@router.post("", response_model=FoodOut, status_code=status.HTTP_201_CREATED)
def create_custom_food(
    payload: FoodCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Food:
    food = Food(
        user_id=current_user.id,
        data_confidence="user_custom",
        is_custom=True,
        **payload.model_dump(),
    )
    db.add(food)
    db.commit()
    db.refresh(food)
    return food


@router.get("/{food_id}", response_model=FoodOut)
def get_food(
    food_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Food:
    food = (
        db.query(Food)
        .filter(Food.id == food_id, (Food.is_custom.is_(False)) | (Food.user_id == current_user.id))
        .first()
    )
    if food is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food not found.")
    return food
