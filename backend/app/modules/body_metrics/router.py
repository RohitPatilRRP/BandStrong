from datetime import date
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db, new_uuid
from app.core.dependencies import get_current_user
from app.modules.body_metrics.domain import compute_bmi, compute_rolling_averages
from app.modules.body_metrics.models import BodyMeasurement, BodyWeightEntry, ProgressPhoto
from app.modules.body_metrics.schemas import (
    MeasurementCreate,
    MeasurementOut,
    ProgressPhotoOut,
    WeightEntryCreate,
    WeightEntryOut,
    WeightSummaryOut,
)
from app.modules.profiles.models import UserProfile
from app.modules.users.models import User

router = APIRouter(prefix="/body", tags=["body_metrics"])


@router.get("/weight", response_model=WeightSummaryOut)
def get_weight_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WeightSummaryOut:
    entries = (
        db.query(BodyWeightEntry)
        .filter(BodyWeightEntry.user_id == current_user.id)
        .order_by(BodyWeightEntry.recorded_date.asc())
        .all()
    )
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    stats = compute_rolling_averages([(e.recorded_date, e.weight_kg) for e in entries])
    bmi = compute_bmi(stats["latest_weight_kg"], profile.height_cm if profile else None)

    return WeightSummaryOut(
        entries=[WeightEntryOut.model_validate(e) for e in entries],
        bmi=bmi,
        target_weight_kg=profile.target_weight_kg if profile else None,
        **stats,
    )


@router.post("/weight", response_model=WeightEntryOut, status_code=status.HTTP_201_CREATED)
def add_weight_entry(
    payload: WeightEntryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BodyWeightEntry:
    entry = BodyWeightEntry(user_id=current_user.id, **payload.model_dump())
    db.add(entry)
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if profile:
        profile.current_weight_kg = payload.weight_kg
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/weight/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weight_entry(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    entry = (
        db.query(BodyWeightEntry)
        .filter(BodyWeightEntry.id == entry_id, BodyWeightEntry.user_id == current_user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight entry not found.")
    db.delete(entry)
    db.commit()


@router.get("/measurements", response_model=List[MeasurementOut])
def list_measurements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[BodyMeasurement]:
    return (
        db.query(BodyMeasurement)
        .filter(BodyMeasurement.user_id == current_user.id)
        .order_by(BodyMeasurement.recorded_date.desc())
        .all()
    )


@router.post("/measurements", response_model=MeasurementOut, status_code=status.HTTP_201_CREATED)
def add_measurement(
    payload: MeasurementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BodyMeasurement:
    values = [
        payload.chest_cm,
        payload.waist_cm,
        payload.hip_cm,
        payload.biceps_cm,
        payload.forearm_cm,
        payload.thigh_cm,
        payload.calf_cm,
        payload.shoulder_cm,
    ]
    if all(v is None for v in values):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one circumference measurement.",
        )
    m = BodyMeasurement(user_id=current_user.id, **payload.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


@router.delete("/measurements/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_measurement(
    measurement_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    m = (
        db.query(BodyMeasurement)
        .filter(BodyMeasurement.id == measurement_id, BodyMeasurement.user_id == current_user.id)
        .first()
    )
    if m is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Measurement not found.")
    db.delete(m)
    db.commit()


@router.get("/photos", response_model=List[ProgressPhotoOut])
def list_photos(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ProgressPhoto]:
    return (
        db.query(ProgressPhoto)
        .filter(ProgressPhoto.user_id == current_user.id)
        .order_by(ProgressPhoto.recorded_date.desc())
        .all()
    )


@router.post("/photos", response_model=ProgressPhotoOut, status_code=status.HTTP_201_CREATED)
async def upload_photo(
    recorded_date: date = Form(...),
    pose_label: str = Form("front"),
    consent_given: bool = Form(False),
    notes: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressPhoto:
    if not consent_given:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit consent is required before storing private progress photos.",
        )
    allowed_types = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only JPEG, PNG, or WebP images are allowed.")

    user_dir = get_settings().upload_path / current_user.id
    user_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(file.filename or "photo.jpg").suffix or ".jpg"
    dest = user_dir / f"{new_uuid()}{ext}"
    content = await file.read()
    dest.write_bytes(content)

    photo = ProgressPhoto(
        user_id=current_user.id,
        recorded_date=recorded_date,
        pose_label=pose_label,
        file_path=str(dest),
        consent_given=True,
        notes=notes,
    )
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo


@router.get("/photos/{photo_id}/file")
def get_photo_file(
    photo_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = (
        db.query(ProgressPhoto)
        .filter(ProgressPhoto.id == photo_id, ProgressPhoto.user_id == current_user.id)
        .first()
    )
    if photo is None or not Path(photo.file_path).exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found.")
    return FileResponse(photo.file_path)


@router.delete("/photos/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_photo(
    photo_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    photo = (
        db.query(ProgressPhoto)
        .filter(ProgressPhoto.id == photo_id, ProgressPhoto.user_id == current_user.id)
        .first()
    )
    if photo is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found.")
    p = Path(photo.file_path)
    if p.exists():
        p.unlink()
    db.delete(photo)
    db.commit()
