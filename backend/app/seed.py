"""Seed realistic sample data. Idempotent: only runs when the patients table is empty."""
import logging
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, select

from .db import SessionLocal
from .models import Note, Patient

logger = logging.getLogger("seed")

# first, last, dob, blood, allergies, conditions, status, days since last visit, email, phone, address
PATIENTS = [
    ("Olivia", "Martinez", date(1985, 3, 14), "O+", ["Penicillin"], ["Asthma"], "active", 12, "(301) 555-0101", "412 Maple Ave, Rockville, MD"),
    ("James", "Chen", date(1972, 11, 2), "A+", [], ["Hypertension", "Type 2 diabetes"], "active", 30, "(301) 555-0102", "88 Elm St, Bethesda, MD"),
    ("Priya", "Patel", date(1990, 7, 21), "B+", ["Latex"], [], "active", 5, "(240) 555-0103", "17 Cedar Ct, Silver Spring, MD"),
    ("Robert", "Johnson", date(1958, 1, 30), "AB-", ["Sulfa drugs", "Shellfish"], ["Coronary artery disease", "Hyperlipidemia"], "critical", 2, "(202) 555-0104", "903 K St NW, Washington, DC"),
    ("Aisha", "Rahman", date(1996, 9, 9), "O-", [], ["Migraine"], "active", 45, "(240) 555-0105", "56 Oak Ln, Takoma Park, MD"),
    ("Michael", "O'Brien", date(1965, 5, 18), "A-", ["Ibuprofen"], ["Osteoarthritis"], "inactive", 400, "(301) 555-0106", "221 Pine Rd, Gaithersburg, MD"),
    ("Sofia", "Garcia", date(2001, 12, 25), "B-", [], ["Hypothyroidism"], "active", 60, "(202) 555-0107", "7 Dupont Cir, Washington, DC"),
    ("David", "Kim", date(1979, 4, 3), "O+", ["Codeine"], ["Sleep apnea"], "active", 21, "(703) 555-0108", "1500 Wilson Blvd, Arlington, VA"),
    ("Emily", "Nguyen", date(1988, 8, 27), "A+", [], [], "active", 90, "(703) 555-0109", "34 Court House Rd, Arlington, VA"),
    ("William", "Thompson", date(1950, 2, 11), "B+", ["Aspirin"], ["Atrial fibrillation", "Chronic kidney disease"], "critical", 1, "(301) 555-0110", "640 Georgia Ave, Silver Spring, MD"),
    ("Fatima", "Hassan", date(1983, 6, 6), "AB+", ["Peanuts"], ["Gestational diabetes (resolved)"], "active", 75, "(240) 555-0111", "12 Willow Way, Hyattsville, MD"),
    ("Carlos", "Ramirez", date(1992, 10, 15), "O+", [], ["Seasonal allergies"], "active", 14, "(202) 555-0112", "310 H St NE, Washington, DC"),
    ("Grace", "Lee", date(1975, 3, 8), "A+", ["Amoxicillin"], ["Breast cancer (in remission)"], "active", 28, "(301) 555-0113", "95 River Rd, Potomac, MD"),
    ("Ethan", "Brooks", date(2005, 1, 19), "B+", [], ["ADHD"], "active", 50, "(240) 555-0114", "78 Birch St, Laurel, MD"),
    ("Hannah", "Schwartz", date(1969, 9, 30), "O-", ["Iodine contrast"], ["Rheumatoid arthritis"], "inactive", 280, "(703) 555-0115", "2 Lakeview Dr, Reston, VA"),
    ("Marcus", "Williams", date(1981, 11, 12), "A-", [], ["Hypertension"], "active", 18, "(202) 555-0116", "455 Rhode Island Ave NE, Washington, DC"),
    ("Natalie", "Dubois", date(1994, 2, 2), "AB+", ["Bee stings"], ["Anxiety"], "active", 35, "(301) 555-0117", "19 Quincy St, Chevy Chase, MD"),
    ("Samuel", "Adeyemi", date(1960, 7, 4), "O+", ["Penicillin"], ["COPD", "Hypertension"], "critical", 3, "(240) 555-0118", "801 University Blvd, Wheaton, MD"),
    ("Lucy", "Anderson", date(2010, 5, 23), "A+", ["Tree nuts"], ["Eczema"], "active", 40, "(301) 555-0119", "63 Sligo Creek Pkwy, Takoma Park, MD"),
    ("Henry", "Ivanov", date(1948, 12, 1), "B-", [], ["Parkinson's disease", "Hypertension"], "inactive", 520, "(202) 555-0120", "1120 Connecticut Ave NW, Washington, DC"),
    ("Mei", "Tanaka", date(1987, 4, 17), "O+", [], [], "active", 8, "(703) 555-0121", "250 Clarendon Blvd, Arlington, VA"),
    ("Tyrone", "Jackson", date(1977, 8, 8), "A+", ["Sulfa drugs"], ["Type 2 diabetes", "Obesity"], "active", 22, "(301) 555-0122", "334 Wayne Ave, Silver Spring, MD"),
]

NOTES = {
    0: ["Seasonal asthma flare-up; albuterol inhaler refilled. Advised to avoid triggers.", "Follow-up: symptoms controlled, peak flow within normal range."],
    1: ["HbA1c 7.4%. Discussed diet and metformin adherence.", "Blood pressure 138/86 on lisinopril; continue current dose.", "Referred to ophthalmology for annual diabetic eye exam."],
    3: ["Presented with chest tightness on exertion. ECG unchanged; stress test ordered.", "Stress test positive. Cardiology consult requested urgently.", "Started on dual antiplatelet therapy; monitoring closely."],
    9: ["Atrial fibrillation rate controlled on metoprolol. eGFR 42, nephrology following.", "Reported mild ankle swelling; adjusted diuretic dose."],
    17: ["Increased shortness of breath over three days. Prednisone course started.", "Oxygen saturation 91% on room air; home oxygen evaluation scheduled."],
    12: ["Annual oncology follow-up. No evidence of recurrence on imaging."],
    21: ["Weight down 3 kg since last visit. Continue lifestyle plan; recheck HbA1c in 3 months."],
}


def seed_if_empty() -> int:
    with SessionLocal() as db:
        if (db.scalar(select(func.count()).select_from(Patient)) or 0) > 0:
            return 0
        today = date.today()
        now = datetime.now(timezone.utc)
        patients: list[Patient] = []
        for i, (first, last, dob, blood, allergies, conditions, status, days, phone, addr) in enumerate(PATIENTS):
            p = Patient(
                first_name=first, last_name=last, date_of_birth=dob, blood_type=blood,
                allergies=allergies, conditions=conditions, status=status,
                last_visit=today - timedelta(days=days), phone=phone, address=addr,
                email=f"{first.lower()}.{last.lower().replace(chr(39), '')}@example.com",
            )
            for j, text in enumerate(NOTES.get(i, [])):
                p.notes.append(Note(text=text, timestamp=now - timedelta(days=days + (len(NOTES[i]) - j) * 21)))
            patients.append(p)
        db.add_all(patients)
        db.commit()
        logger.info("Seeded %d patients", len(patients))
        return len(patients)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print(f"Seeded {seed_if_empty()} patients")
