import re
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, computed_field

Status = Literal["active", "inactive", "critical"]
BloodType = Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
PHONE_RE = re.compile(r"^[0-9+()\-.\s]{7,32}$")


def _clean_list(values: list[str]) -> list[str]:
    seen: dict[str, None] = {}
    for v in values:
        v = v.strip()
        if v:
            seen.setdefault(v, None)
    return list(seen)


def age_from(dob: date, today: date | None = None) -> int:
    today = today or date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


class PatientBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    date_of_birth: date
    email: EmailStr | None = None
    phone: str | None = None
    address: str | None = Field(default=None, max_length=255)
    blood_type: BloodType | None = None
    allergies: list[str] = []
    conditions: list[str] = []
    status: Status = "active"
    last_visit: date | None = None

    @field_validator("first_name", "last_name")
    @classmethod
    def _strip_names(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be blank")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def _dob(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("date of birth cannot be in the future")
        if age_from(v) > 130:
            raise ValueError("date of birth is not plausible")
        return v

    @field_validator("last_visit")
    @classmethod
    def _visit(cls, v: date | None) -> date | None:
        if v and v > date.today():
            raise ValueError("last visit cannot be in the future")
        return v

    @field_validator("phone", "address", mode="before")
    @classmethod
    def _blank_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v.strip() if isinstance(v, str) else v

    @field_validator("email", "blood_type", "last_visit", mode="before")
    @classmethod
    def _blank_to_none_2(cls, v):
        return None if v == "" else v

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: str | None) -> str | None:
        if v is not None and not PHONE_RE.match(v):
            raise ValueError("invalid phone number")
        return v

    @field_validator("allergies", "conditions")
    @classmethod
    def _lists(cls, v: list[str]) -> list[str]:
        return _clean_list(v)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(PatientBase):
    """PUT is a full replacement, so it shares the create rules."""


class PatientOut(PatientBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def age(self) -> int:
        return age_from(self.date_of_birth)


class PatientPage(BaseModel):
    items: list[PatientOut]
    total: int
    page: int
    page_size: int
    pages: int


class NoteCreate(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    timestamp: datetime | None = None

    @field_validator("text")
    @classmethod
    def _text(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("note text must not be blank")
        return v


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    timestamp: datetime
    text: str


class SummaryOut(BaseModel):
    patient_id: int
    name: str
    age: int
    blood_type: str | None
    conditions: list[str]
    allergies: list[str]
    narrative: str
    generated_by: str
