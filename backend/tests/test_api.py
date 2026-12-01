from .conftest import make_patient


def create(client, **kw):
    r = client.post("/patients", json=make_patient(**kw))
    assert r.status_code == 201, r.text
    return r.json()


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_crud_roundtrip(client):
    p = create(client)
    assert p["age"] >= 40 and p["id"]
    assert client.get(f"/patients/{p['id']}").json()["first_name"] == "Ada"

    upd = make_patient(first_name="Augusta", status="critical")
    r = client.put(f"/patients/{p['id']}", json=upd)
    assert r.status_code == 200 and r.json()["first_name"] == "Augusta"

    assert client.delete(f"/patients/{p['id']}").status_code == 204
    assert client.get(f"/patients/{p['id']}").status_code == 404
    assert client.delete(f"/patients/{p['id']}").status_code == 404


def test_validation_errors(client):
    assert client.post("/patients", json=make_patient(first_name="  ")).status_code == 422
    assert client.post("/patients", json=make_patient(email="nope")).status_code == 422
    assert client.post("/patients", json=make_patient(blood_type="Z+")).status_code == 422
    assert client.post("/patients", json=make_patient(date_of_birth="2999-01-01")).status_code == 422
    assert client.post("/patients", json=make_patient(phone="abc")).status_code == 422
    assert client.put("/patients/999", json=make_patient()).status_code == 404
    assert client.get("/patients/abc").status_code == 422


def test_list_pagination_search_sort(client):
    for i, (f, l, s) in enumerate([("Zed", "Alpha", "active"), ("Amy", "Beta", "critical"), ("Bob", "Gamma", "active")]):
        create(client, first_name=f, last_name=l, status=s, email=f"{f.lower()}@example.com",
               date_of_birth=f"19{60 + i * 10}-01-01")
    page = client.get("/patients", params={"page_size": 2}).json()
    assert page["total"] == 3 and page["pages"] == 2 and len(page["items"]) == 2
    assert [p["last_name"] for p in page["items"]] == ["Alpha", "Beta"]

    assert client.get("/patients", params={"search": "amy"}).json()["total"] == 1
    assert client.get("/patients", params={"search": "zed alpha"}).json()["total"] == 1
    assert client.get("/patients", params={"status": "critical"}).json()["total"] == 1

    oldest_first = client.get("/patients", params={"sort_by": "age", "order": "desc"}).json()["items"]
    assert oldest_first[0]["last_name"] == "Alpha"  # born 1960
    assert client.get("/patients", params={"sort_by": "bogus"}).status_code == 422
    assert client.get("/patients", params={"page_size": 1000}).status_code == 422


def test_notes_and_summary(client):
    p = create(client)
    pid = p["id"]
    assert client.get(f"/patients/{pid}/notes").json() == []

    r = client.post(f"/patients/{pid}/notes", json={"text": "Seen for cough", "timestamp": "2025-01-10T09:00:00Z"})
    assert r.status_code == 201
    note = r.json()
    client.post(f"/patients/{pid}/notes", json={"text": "Follow-up fine."})
    notes = client.get(f"/patients/{pid}/notes").json()
    assert len(notes) == 2

    assert client.post(f"/patients/{pid}/notes", json={"text": "   "}).status_code == 422
    assert client.post("/patients/999/notes", json={"text": "x"}).status_code == 404

    s = client.get(f"/patients/{pid}/summary").json()
    assert s["name"] == "Ada Lovelace" and s["blood_type"] == "O+"
    assert "Penicillin" in s["narrative"] and "Seen for cough." in s["narrative"]

    assert client.delete(f"/patients/{pid}/notes/{note['id']}").status_code == 204
    assert client.delete(f"/patients/{pid}/notes/{note['id']}").status_code == 404
    assert len(client.get(f"/patients/{pid}/notes").json()) == 1


def test_note_must_belong_to_patient(client):
    a, b = create(client), create(client, first_name="Bo")
    n = client.post(f"/patients/{a['id']}/notes", json={"text": "hi"}).json()
    assert client.delete(f"/patients/{b['id']}/notes/{n['id']}").status_code == 404


def test_delete_patient_removes_notes(client):
    p = create(client)
    client.post(f"/patients/{p['id']}/notes", json={"text": "hi"})
    client.delete(f"/patients/{p['id']}")
    assert client.get(f"/patients/{p['id']}/notes").status_code == 404
