import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SEED_ON_STARTUP"] = "false"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app


@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def make_patient(**overrides):
    data = {
        "first_name": "Ada", "last_name": "Lovelace", "date_of_birth": "1980-05-01",
        "email": "ada@example.com", "phone": "(301) 555-0100", "address": "1 Main St",
        "blood_type": "O+", "allergies": ["Penicillin"], "conditions": ["Asthma"],
        "status": "active", "last_visit": "2025-01-10",
    }
    data.update(overrides)
    return data
