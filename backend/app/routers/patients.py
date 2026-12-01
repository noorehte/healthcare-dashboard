import math
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Patient
from ..schemas import PatientCreate, PatientOut, PatientPage, PatientUpdate, Status

router = APIRouter(prefix="/patients", tags=["patients"])

SortField = Literal["name", "age", "last_visit", "status", "created_at"]


def get_patient_or_404(db: Session, patient_id: int) -> Patient:
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Patient {patient_id} not found")
    return patient


@router.get("", response_model=PatientPage)
def list_patients(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str | None = Query(None, max_length=100),
    status_filter: Status | None = Query(None, alias="status"),
    sort_by: SortField = "name",
    order: Literal["asc", "desc"] = "asc",
):
    stmt = select(Patient)
    if search and search.strip():
        like = f"%{search.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Patient.first_name).like(like),
                func.lower(Patient.last_name).like(like),
                func.lower(Patient.first_name + " " + Patient.last_name).like(like),
                func.lower(func.coalesce(Patient.email, "")).like(like),
            )
        )
    if status_filter:
        stmt = stmt.where(Patient.status == status_filter)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    # Age sorts inversely to date of birth.
    columns = {
        "name": [Patient.last_name, Patient.first_name],
        "age": [Patient.date_of_birth],
        "last_visit": [Patient.last_visit],
        "status": [Patient.status, Patient.last_name],
        "created_at": [Patient.created_at],
    }[sort_by]
    descending = (order == "desc") != (sort_by == "age")
    ordering = [c.desc().nulls_last() if descending else c.asc().nulls_last() for c in columns]
    stmt = stmt.order_by(*ordering, Patient.id).offset((page - 1) * page_size).limit(page_size)

    items = db.scalars(stmt).all()
    return PatientPage(
        items=items,  # type: ignore[arg-type]
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, math.ceil(total / page_size)),
    )


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    return get_patient_or_404(db, patient_id)


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(payload: PatientCreate, response: Response, db: Session = Depends(get_db)):
    patient = Patient(**payload.model_dump())
    db.add(patient)
    db.commit()
    response.headers["Location"] = f"/patients/{patient.id}"
    return patient


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, payload: PatientUpdate, db: Session = Depends(get_db)):
    patient = get_patient_or_404(db, patient_id)
    for key, value in payload.model_dump().items():
        setattr(patient, key, value)
    db.commit()
    return patient


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = get_patient_or_404(db, patient_id)
    db.delete(patient)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
