from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.education.models import EducationArticle

router = APIRouter(prefix="/education", tags=["education"])


class ArticleOut(BaseModel):
    id: str
    slug: str
    category: str
    title: str
    description: str
    difficulty: str
    reading_time_minutes: int
    is_beginner_path: bool
    content_markdown: str
    references: List[str]
    related_exercise_slugs: List[str]

    model_config = {"from_attributes": True}


@router.get("/articles", response_model=List[ArticleOut])
def list_articles(
    category: Optional[str] = Query(default=None),
    beginner_path_only: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> List[EducationArticle]:
    q = db.query(EducationArticle)
    if category:
        q = q.filter(EducationArticle.category == category)
    if beginner_path_only:
        q = q.filter(EducationArticle.is_beginner_path.is_(True))
    return q.order_by(EducationArticle.is_beginner_path.desc(), EducationArticle.title.asc()).all()


@router.get("/articles/{slug}", response_model=ArticleOut)
def get_article(slug: str, db: Session = Depends(get_db)) -> EducationArticle:
    art = db.query(EducationArticle).filter(EducationArticle.slug == slug).first()
    if art is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")
    return art
