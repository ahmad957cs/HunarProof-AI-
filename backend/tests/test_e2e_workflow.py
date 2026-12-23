"""End-to-end: register -> profile -> upload -> process -> gap -> portfolio -> assessor decision."""
from conftest import login, make_docx_bytes
from test_api import SOLAR_TEXT

def test_full_rpl_workflow(client, assessor_h, admin_h):
    r = client.post("/api/auth/register", json={"email":"e2e@test.pk","password":"Password123","full_name":"E2E Worker","role":"worker"})
    assert r.status_code == 201
    h = {"Authorization": f"Bearer {r.get_json()['token']}"}
    trade_id = client.get("/api/standards").get_json()["trades"][0]["id"]
    r = client.put("/api/worker/profile", headers=h, json={
        "phone":"+92-333-1234567","preferred_language":"ur","location":"Swat","trade_id":trade_id,
        "years_experience":8,"employment_history":[{"employer":"Local solar shop","years":"2017-2025"}],
        "training_history":[],"practical_skills":["mounting","wiring","inverter configuration"],"certificates":[]})
    assert r.status_code == 200 and r.get_json()["profile"]["profile_completion"] >= 70
    r = client.post("/api/evidence", headers=h,
                    data={"title":"Complete solar job","category":"work_record","description":"Full job",
                          "file":(make_docx_bytes(SOLAR_TEXT),"job.docx")}, content_type="multipart/form-data")
    eid = r.get_json()["evidence"]["id"]
    body = client.post(f"/api/evidence/{eid}/process", headers=h).get_json()
    assert body["evidence"]["processing_status"] == "completed" and len(body["mappings"]) == 15
    gap = client.get("/api/gap-analysis", headers=h).get_json()
    assert gap["summary"]["covered"] >= 1
    dash = client.get("/api/worker/dashboard", headers=h).get_json()
    assert dash["evidence_count"] == 1 and dash["competency_coverage"]["total_criteria"] == 15
    pid = client.post("/api/portfolio/generate", headers=h).get_json()["portfolio"]["id"]
    assert client.get(f"/api/portfolio/{pid}/download", headers=h).data.startswith(b"%PDF")
    cases = client.get("/api/assessor/cases", headers=assessor_h).get_json()["cases"]
    case = [c for c in cases if c["worker"]["email"] == "e2e@test.pk"][0]
    r = client.post(f"/api/assessor/cases/{case['id']}/reviews", headers=assessor_h,
                    json={"action":"request_evidence","comment":"Please add photos of earthing"})
    assert r.get_json()["case"]["status"] == "additional_evidence_requested"
    r = client.post(f"/api/assessor/cases/{case['id']}/reviews", headers=assessor_h,
                    json={"action":"decision","decision":"proceed_to_practical_assessment","comment":"Evidence sufficient to proceed"})
    assert r.get_json()["case"]["status"] == "decided"
    stats = client.get("/api/admin/stats", headers=admin_h).get_json()
    assert stats["cases_by_status"].get("decided", 0) >= 1
