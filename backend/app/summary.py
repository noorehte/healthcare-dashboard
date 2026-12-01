"""Template-based patient summary. Deterministic, offline, and easy to swap for an LLM later."""
from datetime import timezone

from .models import Patient
from .schemas import SummaryOut, age_from

MAX_NOTES_IN_NARRATIVE = 5


def _join(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


def _sentence(text: str) -> str:
    text = " ".join(text.split())
    return text if text.endswith((".", "!", "?")) else text + "."


def build_summary(p: Patient) -> SummaryOut:
    age = age_from(p.date_of_birth)
    name = f"{p.first_name} {p.last_name}"
    blood = f", blood type {p.blood_type}" if p.blood_type else ""
    parts = [f"{name} is a {age}-year-old patient{blood} with {p.status} status."]

    if p.conditions:
        parts.append(f"Known conditions: {_join(p.conditions)}.")
    else:
        parts.append("No chronic conditions are on record.")
    if p.allergies:
        parts.append(f"Allergies: {_join(p.allergies)}.")
    else:
        parts.append("No known allergies.")
    if p.last_visit:
        parts.append(f"Last seen on {p.last_visit:%B %d, %Y}.")

    notes = sorted(p.notes, key=lambda n: n.timestamp)
    if not notes:
        parts.append("There are no clinical notes yet.")
    else:
        recent = notes[-MAX_NOTES_IN_NARRATIVE:]
        parts.append(f"{len(notes)} clinical note{'s' if len(notes) != 1 else ''} on file. Course of care:")
        for n in recent:
            ts = n.timestamp if n.timestamp.tzinfo else n.timestamp.replace(tzinfo=timezone.utc)
            parts.append(f"On {ts:%b %d, %Y}: {_sentence(n.text)}")
        if len(notes) > len(recent):
            parts.append(f"({len(notes) - len(recent)} earlier note(s) omitted.)")

    return SummaryOut(
        patient_id=p.id,
        name=name,
        age=age,
        blood_type=p.blood_type,
        conditions=p.conditions,
        allergies=p.allergies,
        narrative=" ".join(parts),
        generated_by="template",
    )
