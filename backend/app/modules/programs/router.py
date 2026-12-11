from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db, new_uuid
from app.core.dependencies import get_current_user
from app.modules.programs.domain import generate_personalised_schedule
from app.modules.programs.models import ProgrammeAssignment, TrainingProgramme
from app.modules.programs.schemas import (
    AssignmentStatusUpdate,
    AssignmentWeekUpdate,
    GenerateProgrammeRequest,
    ProgrammeAssignmentOut,
    ProgrammeOut,
)
from app.modules.users.models import User

router = APIRouter(prefix="/programs", tags=["programs"])


@router.get("", response_model=List[ProgrammeOut])
def list_programmes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[TrainingProgramme]:
    return (
        db.query(TrainingProgramme)
        .filter((TrainingProgramme.is_built_in.is_(True)) | (TrainingProgramme.user_id == current_user.id))
        .order_by(TrainingProgramme.is_built_in.desc(), TrainingProgramme.created_at.desc())
        .all()
    )


@router.post("/generate", response_model=ProgrammeOut, status_code=status.HTTP_201_CREATED)
def generate_programme(
    payload: GenerateProgrammeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrainingProgramme:
    schedule = generate_personalised_schedule(
        db,
        goal=payload.goal,
        experience_level=payload.experience_level,
        available_equipment=payload.available_equipment,
        days_per_week=payload.days_per_week,
        session_minutes=payload.session_minutes,
        target_muscles=payload.target_muscles,
    )
    prog_name = payload.name or f"Custom {payload.days_per_week}-Day {payload.goal.replace('_', ' ').title()}"
    prog = TrainingProgramme(
        user_id=current_user.id,
        slug=f"custom-{new_uuid()[:8]}",
        name=prog_name,
        description=f"Personalised {payload.experience_level} programme ({payload.duration_weeks} weeks, {payload.days_per_week} days/week).",
        goal=payload.goal,
        experience_level=payload.experience_level,
        duration_weeks=payload.duration_weeks,
        days_per_week=payload.days_per_week,
        session_minutes=payload.session_minutes,
        equipment_required=payload.available_equipment,
        schedule=schedule,
        is_built_in=False,
    )
    db.add(prog)
    db.commit()
    db.refresh(prog)
    return prog


@router.get("/active", response_model=Optional[ProgrammeAssignmentOut])
def get_active_assignment(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Optional[ProgrammeAssignmentOut]:
    assignment = (
        db.query(ProgrammeAssignment)
        .filter(ProgrammeAssignment.user_id == current_user.id, ProgrammeAssignment.status.in_(["active", "paused"]))
        .order_by(ProgrammeAssignment.updated_at.desc())
        .first()
    )
    if assignment is None:
        return None
    prog = db.query(TrainingProgramme).filter(TrainingProgramme.id == assignment.programme_id).first()
    out = ProgrammeAssignmentOut.model_validate(assignment)
    if prog:
        out.programme = ProgrammeOut.model_validate(prog)
    return out


@router.put("/assignments/{assignment_id}/week", response_model=ProgrammeAssignmentOut)
def update_assignment_week(
    assignment_id: str,
    payload: AssignmentWeekUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgrammeAssignmentOut:
    match = (
        db.query(ProgrammeAssignment, TrainingProgramme)
        .join(TrainingProgramme, ProgrammeAssignment.programme_id == TrainingProgramme.id)
        .filter(ProgrammeAssignment.id == assignment_id, ProgrammeAssignment.user_id == current_user.id)
        .first()
    )
    if match is None:
        raise HTTPException(status_code=404, detail="Programme assignment not found.")
    assignment, programme = match
    if payload.week > programme.duration_weeks:
        raise HTTPException(status_code=422, detail="Week exceeds the programme duration.")
    assignment.current_week = payload.week
    db.commit()
    out = ProgrammeAssignmentOut.model_validate(assignment)
    out.programme = ProgrammeOut.model_validate(programme)
    return out


@router.post("/{programme_id}/assign", response_model=ProgrammeAssignmentOut, status_code=status.HTTP_201_CREATED)
def assign_programme(
    programme_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgrammeAssignmentOut:
    prog = (
        db.query(TrainingProgramme)
        .filter(
            TrainingProgramme.id == programme_id,
            (TrainingProgramme.is_built_in.is_(True)) | (TrainingProgramme.user_id == current_user.id),
        )
        .first()
    )
    if prog is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Programme not found.")

    # Pause any previously active assignment without deleting history
    db.query(ProgrammeAssignment).filter(
        ProgrammeAssignment.user_id == current_user.id, ProgrammeAssignment.status == "active"
    ).update({"status": "paused"})

    assignment = ProgrammeAssignment(
        user_id=current_user.id,
        programme_id=prog.id,
        status="active",
        total_planned_workouts=prog.duration_weeks * prog.days_per_week,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    out = ProgrammeAssignmentOut.model_validate(assignment)
    out.programme = ProgrammeOut.model_validate(prog)
    return out


@router.post("/assignments/{assignment_id}/status", response_model=ProgrammeAssignmentOut)
def update_assignment_status(
    assignment_id: str,
    payload: AssignmentStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgrammeAssignmentOut:
    assignment = (
        db.query(ProgrammeAssignment)
        .filter(ProgrammeAssignment.id == assignment_id, ProgrammeAssignment.user_id == current_user.id)
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Programme assignment not found.")

    if payload.status == "restart":
        assignment.status = "active"
        assignment.current_week = 1
        assignment.completed_workouts_count = 0
    else:
        assignment.status = payload.status

    db.commit()
    db.refresh(assignment)
    prog = db.query(TrainingProgramme).filter(TrainingProgramme.id == assignment.programme_id).first()
    out = ProgrammeAssignmentOut.model_validate(assignment)
    if prog:
        out.programme = ProgrammeOut.model_validate(prog)
    return out
