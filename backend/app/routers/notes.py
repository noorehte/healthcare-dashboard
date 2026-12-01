from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Note
from ..schemas import NoteCreate, NoteOut, SummaryOut
from ..summary import build_summary
from .patients import get_patient_or_404

router = APIRouter(prefix="/patients/{patient_id}", tags=["notes"])


@router.get("/notes", response_model=list[NoteOut])
def list_notes(patient_id: int, db: Session = Depends(get_db)):
    get_patient_or_404(db, patient_id)
    return db.scalars(
        select(Note).where(Note.patient_id == patient_id).order_by(Note.timestamp.desc(), Note.id.desc())
    ).all()


@router.post("/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def add_note(patient_id: int, payload: NoteCreate, db: Session = Depends(get_db)):
    get_patient_or_404(db, patient_id)
    data = payload.model_dump(exclude_none=True)
    note = Note(patient_id=patient_id, **data)
    db.add(note)
    db.commit()
    return note


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(patient_id: int, note_id: int, db: Session = Depends(get_db)):
    get_patient_or_404(db, patient_id)
    note = db.get(Note, note_id)
    if note is None or note.patient_id != patient_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Note {note_id} not found for patient {patient_id}")
    db.delete(note)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/summary", response_model=SummaryOut)
def patient_summary(patient_id: int, db: Session = Depends(get_db)):
    return build_summary(get_patient_or_404(db, patient_id))
