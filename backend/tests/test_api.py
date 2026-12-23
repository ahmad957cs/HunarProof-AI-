import io
from conftest import login, make_docx_bytes, make_pdf_bytes

SOLAR_TEXT = ("Site survey done, shading checked, load calculation completed. Installed mounting rails and brackets, "
              "mounted solar panels with drill and spanner, wired DC cable with MC4 connectors, connected inverter and "
              "battery, installed earthing, tested voltage and polarity with multimeter, configured inverter, "
              "commissioned system, used PPE and harness for safety.")

def test_health_and_landing(client):
    r = client.get("/api/health"); assert r.status_code == 200
    assert r.get_json() == {"status": "ok", "service": "hunarproof-backend"}
    assert client.get("/api/landing-stats").get_json()["standards_status"] == "demo"

def test_register_login_wrong_password(client):
    r = client.post("/api/auth/register", json={"email":"a@test.pk","password":"Password123","full_name":"A Worker","role":"worker"})
    assert r.status_code == 201 and r.get_json()["token"] and r.get_json()["user"]["role"] == "worker"
    assert client.post("/api/auth/login", json={"email":"a@test.pk","password":"wrong-pass"}).status_code == 401
    r = client.post("/api/auth/login", json={"email":"a@test.pk","password":"Password123"})
    assert r.status_code == 200
    h = {"Authorization": f"Bearer {r.get_json()['token']}"}
    me = client.get("/api/auth/me", headers=h).get_json()
    assert me["user"]["email"] == "a@test.pk" and me["profile"] is not None
    # duplicate + validation
    assert client.post("/api/auth/register", json={"email":"a@test.pk","password":"Password123","full_name":"Dup","role":"worker"}).status_code == 422
    assert client.post("/api/auth/register", json={"email":"bad","password":"short","full_name":"","role":"king"}).status_code == 422

def test_role_guards(client, worker_h, assessor_h):
    assert client.get("/api/worker/dashboard").status_code == 401
    assert client.get("/api/worker/dashboard", headers=assessor_h).status_code == 403
    assert client.get("/api/admin/stats", headers=worker_h).status_code == 403
    assert client.get("/api/assessor/cases", headers=worker_h).status_code == 403

def test_profile_crud_and_validation(client, worker_h):
    p = client.get("/api/worker/profile", headers=worker_h).get_json()["profile"]
    assert p["trade"]["name"] == "Solar PV Installation" and p["profile_completion"] > 50
    r = client.put("/api/worker/profile", headers=worker_h, json={"location":"Peshawar","years_experience":7,"practical_skills":["wiring"]})
    assert r.status_code == 200 and r.get_json()["profile"]["location"] == "Peshawar"
    assert client.put("/api/worker/profile", headers=worker_h, json={"years_experience": 999}).status_code == 422
    assert client.put("/api/worker/profile", headers=worker_h, json={"trade_id": 99999}).status_code == 422
    d = client.get("/api/worker/dashboard", headers=worker_h).get_json()
    assert d["evidence_count"] >= 2 and d["competency_coverage"]["total_criteria"] == 15
    assert "outstanding" in d and "recent_activity" in d

def test_upload_validation(client, worker_h):
    bad = client.post("/api/evidence", headers=worker_h, data={"title":"x","file":(io.BytesIO(b"MZ"),"evil.exe")}, content_type="multipart/form-data")
    assert bad.status_code == 422
    no_title = client.post("/api/evidence", headers=worker_h, data={"file":(make_docx_bytes("hi"),"a.docx")}, content_type="multipart/form-data")
    assert no_title.status_code == 422
    # oversize: >25MB payload -> 422 (413 handler maps to 422)
    big = client.post("/api/evidence", headers=worker_h,
                      data={"title":"big","file":(io.BytesIO(b"x"*(26*1024*1024)),"big.pdf")}, content_type="multipart/form-data")
    assert big.status_code == 422

def test_evidence_process_docx_and_pdf_mapping(client, worker_h):
    for maker, fname in [(make_docx_bytes, "job.docx"), (make_pdf_bytes, "job.pdf")]:
        r = client.post("/api/evidence", headers=worker_h,
                        data={"title":f"Solar job {fname}","category":"work_record","description":"demo","file":(maker(SOLAR_TEXT), fname)},
                        content_type="multipart/form-data")
        assert r.status_code == 201, r.get_json()
        eid = r.get_json()["evidence"]["id"]
        pr = client.post(f"/api/evidence/{eid}/process", headers=worker_h)
        assert pr.status_code == 200, pr.get_json()
        body = pr.get_json()
        assert body["evidence"]["processing_status"] == "completed"
        ext = body["extraction"]
        assert "inverter" in ext["extracted_text"].lower() and ext["language"] == "en"
        assert ext["activities"] and ext["tools"]
        assert len(body["mappings"]) == 15
        statuses = {m["status"] for m in body["mappings"]}
        assert statuses & {"partially_supported","potentially_relevant"}
        for m in body["mappings"]:
            assert m["confidence"] <= 0.85 and m["limitations"]
            assert any("not proof" in l or "No independent verification" in l for l in m["limitations"])

def test_image_and_audio_unavailable_transparent(client, worker_h):
    from PIL import Image
    buf = io.BytesIO(); Image.new("RGB",(10,10),"white").save(buf, format="PNG"); buf.seek(0)
    r = client.post("/api/evidence", headers=worker_h,
                    data={"title":"Panel photo","category":"photo","description":"Mounted solar panels on roof","file":(buf,"panel.png")},
                    content_type="multipart/form-data")
    eid = r.get_json()["evidence"]["id"]
    body = client.post(f"/api/evidence/{eid}/process", headers=worker_h).get_json()
    ext = body["extraction"]
    # Either real OCR ran, or it is transparently unavailable with shows/suggests/unverified split
    assert "shows" in ext and "suggests" in ext and "unverified" in ext
    if "ocr_unavailable" in (ext["error"] or "") or "ocr_unavailable" in str(ext["structured"]):
        assert ext["unverified"] and ext["shows"] == []
    r = client.post("/api/evidence", headers=worker_h,
                    data={"title":"Voice note","category":"audio","description":"I wired the inverter and tested voltage","file":(io.BytesIO(b"fake-audio"),"note.mp3")},
                    content_type="multipart/form-data")
    eid = r.get_json()["evidence"]["id"]
    body = client.post(f"/api/evidence/{eid}/process", headers=worker_h).get_json()
    assert "transcription_unavailable" in str(body["extraction"]["structured"]) or "transcription_unavailable" in body["extraction"]["error"]

def test_standards_demo_labelled(client, admin_h, worker_h):
    body = client.get("/api/standards").get_json()
    q = body["qualifications"][0]
    assert q["verification_status"] == "demo" and "not official" in q["source"]["title"].lower()
    assert len(q["units"]) == 5 and sum(len(u["criteria"]) for u in q["units"]) == 15
    assert q["units"][0]["criteria"][0]["code"].startswith("DEMO-SOLAR-")
    assert client.get(f"/api/standards/{q['id']}").status_code == 200
    # admin can add, worker cannot
    payload = {"qualification_id": q["id"], "unit": {"code":"DEMO-SOLAR-U6","title":"Extra demo unit"},
               "criterion": {"code":"DEMO-SOLAR-016","description":"Demo extra criterion about inverter testing","required_evidence":"Record"}}
    assert client.post("/api/standards", headers=worker_h, json=payload).status_code == 403
    assert client.post("/api/standards", headers=admin_h, json=payload).status_code == 201

def test_gap_analysis_and_mappings(client, worker_h, assessor_h):
    gap = client.get("/api/gap-analysis", headers=worker_h).get_json()
    assert gap["summary"]["total_criteria"] == 15 and len(gap["units"]) == 5
    assert gap["summary"]["covered"] + gap["summary"]["partial"] + gap["summary"]["missing"] == 15
    ms = client.get("/api/mappings", headers=worker_h).get_json()["mappings"]
    assert ms
    wid = client.get("/api/auth/me", headers=worker_h).get_json()["user"]["id"]
    assert client.get(f"/api/gap-analysis?worker_id={wid}", headers=assessor_h).status_code == 200
    assert client.get("/api/gap-analysis", headers=assessor_h).status_code == 422

def test_portfolio_pdf(client, worker_h):
    r = client.post("/api/portfolio/generate", headers=worker_h)
    assert r.status_code == 201
    pid = r.get_json()["portfolio"]["id"]
    assert "not" in r.get_json()["portfolio"]["summary"].lower()
    dl = client.get(f"/api/portfolio/{pid}/download", headers=worker_h)
    assert dl.status_code == 200 and dl.data.startswith(b"%PDF")
    assert client.get("/api/portfolio", headers=worker_h).get_json()["portfolios"]

def test_assessor_review_decision_override(client, worker_h, assessor_h, admin_h):
    cases = client.get("/api/assessor/cases", headers=assessor_h).get_json()["cases"]
    assert cases
    cid = cases[0]["id"]
    detail = client.get(f"/api/assessor/cases/{cid}", headers=assessor_h).get_json()
    assert detail["evidence"] and detail["gap_analysis"]["summary"]["total_criteria"] == 15
    mapping_id = detail["evidence"][0]["mappings"][0]["id"]
    r = client.post(f"/api/assessor/cases/{cid}/reviews", headers=assessor_h,
                    json={"action":"override","mapping_id":mapping_id,"override_status":"awaiting_assessor_review","comment":"Needs site visit"})
    assert r.status_code == 201 and r.get_json()["case"]["assessor_id"] is not None
    r = client.post(f"/api/assessor/cases/{cid}/reviews", headers=assessor_h,
                    json={"action":"quality_rating","quality_rating":4,"comment":"Good records"})
    assert r.status_code == 201
    # admin cannot decide; assessor decision is attributed
    assert client.post(f"/api/assessor/cases/{cid}/reviews", headers=admin_h,
                       json={"action":"decision","decision":"competent"}).status_code == 403
    r = client.post(f"/api/assessor/cases/{cid}/reviews", headers=assessor_h,
                    json={"action":"decision","decision":"additional_assessment_required","comment":"Practical demo needed"})
    assert r.status_code == 201
    case = r.get_json()["case"]
    assert case["status"] == "decided" and case["decision_by"] is not None and case["decision_at"]
    # override visible in mappings
    ms = client.get("/api/mappings", headers=worker_h).get_json()["mappings"]
    assert any(m["assessor_override_status"] == "awaiting_assessor_review" for m in ms)

def test_admin_stats_and_role_change(client, admin_h):
    stats = client.get("/api/admin/stats", headers=admin_h).get_json()
    assert stats["users_by_role"]["worker"] >= 1 and "recent_audit" in stats
    users = client.get("/api/admin/users", headers=admin_h).get_json()["users"]
    target = [u for u in users if u["email"] == "worker@demo.hunarproof.ai"][0]
    r = client.put(f"/api/admin/users/{target['id']}/role", headers=admin_h, json={"role":"worker"})
    assert r.status_code == 200
    assert client.put(f"/api/admin/users/{target['id']}/role", headers=admin_h, json={"role":"king"}).status_code == 422
    assert client.get("/api/admin/audit-logs", headers=admin_h).get_json()["audit_logs"]
    cfg = client.get("/api/admin/config", headers=admin_h).get_json()["config"]
    assert cfg["standards_verification_status"] == "demo" and "secret" not in str(cfg).lower()

def test_evidence_access_control(client, worker_h, assessor_h):
    ev = client.get("/api/evidence", headers=worker_h).get_json()["evidence"][0]
    assert client.get(f"/api/evidence/{ev['id']}/download", headers=assessor_h).status_code == 200
    other = login(client, "worker@demo.hunarproof.ai")  # same worker sanity
    # register a second worker who must not see first worker's evidence
    client.post("/api/auth/register", json={"email":"other@test.pk","password":"Password123","full_name":"Other","role":"worker"})
    other_h = login(client, "other@test.pk", "Password123")
    assert client.get(f"/api/evidence/{ev['id']}", headers=other_h).status_code == 403
    assert client.delete(f"/api/evidence/{ev['id']}", headers=other_h).status_code == 403

def test_language_detection():
    from app.ai.language import detect_language
    assert detect_language("I installed solar panels and tested the inverter") == "en"
    assert detect_language("میں نے سولر پینل نصب کیے اور انورٹر کی جانچ کی") == "ur"
    assert detect_language("") == "unknown"
