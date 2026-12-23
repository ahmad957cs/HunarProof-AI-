"""Idempotent demo seed. Run: python -m app.seed
Demo accounts (demo only, change/remove in production):
  worker@demo.hunarproof.ai / assessor@demo.hunarproof.ai / admin@demo.hunarproof.ai
  password: DemoPass123!
All standards data is labelled demo; no NAVTTC/NVQF affiliation is claimed."""
import secrets
from pathlib import Path
from flask import current_app
from . import create_app
from .extensions import db
from .models import (Trade, Qualification, CompetencyUnit, PerformanceCriterion, StandardsSource,
                     User, WorkerProfile, AssessorProfile, EvidenceItem)
from .security import hash_password
from .services.processing import process_evidence

UNITS = [
    ("DEMO-SOLAR-U1", "Site survey and system sizing (demo)", [
        ("DEMO-SOLAR-001", "Conduct a site survey assessing roof condition, shading and orientation for solar panel installation", "Site survey notes or photos showing roof assessment and shading analysis"),
        ("DEMO-SOLAR-002", "Calculate household load and estimate required solar panel and inverter capacity", "Load calculation sheet or written sizing notes"),
        ("DEMO-SOLAR-003", "Identify safety hazards during site survey and plan safe access with ladder and harness", "Hazard checklist or safety plan"),
    ]),
    ("DEMO-SOLAR-U2", "Mounting and mechanical installation (demo)", [
        ("DEMO-SOLAR-004", "Install mounting rails, brackets and frame structure securely on the roof", "Photos or job record of mounting structure installation"),
        ("DEMO-SOLAR-005", "Mount solar panels/modules onto the frame using correct tools such as drill and spanner", "Photos or supervisor statement of panel mounting"),
        ("DEMO-SOLAR-006", "Check alignment and secure panels against wind load with torque wrench", "Inspection record"),
    ]),
    ("DEMO-SOLAR-U3", "Electrical wiring and connections (demo)", [
        ("DEMO-SOLAR-007", "Wire solar panels in series/parallel using DC cable and MC4 connectors", "Wiring photos, job card, or wiring diagram"),
        ("DEMO-SOLAR-008", "Connect inverter, battery and charge controller with correct AC and DC cable sizing", "Connection record or photos"),
        ("DEMO-SOLAR-009", "Install earthing/grounding and protective devices for the solar system", "Earthing test record or photos"),
    ]),
    ("DEMO-SOLAR-U4", "Inverter configuration and commissioning (demo)", [
        ("DEMO-SOLAR-010", "Configure inverter settings and commission the solar system for household load", "Commissioning checklist or inverter settings record"),
        ("DEMO-SOLAR-011", "Connect and configure battery bank and charge controller parameters", "Battery configuration record"),
        ("DEMO-SOLAR-012", "Explain system operation and maintenance to the customer", "Customer handover note or statement"),
    ]),
    ("DEMO-SOLAR-U5", "Safety, testing and maintenance (demo)", [
        ("DEMO-SOLAR-013", "Test voltage, polarity and continuity using a multimeter before energising the system", "Test readings record"),
        ("DEMO-SOLAR-014", "Apply electrical safety procedures including PPE, isolation and hazard control", "Safety checklist or training record"),
        ("DEMO-SOLAR-015", "Inspect, clean and maintain solar panels and troubleshoot common faults", "Maintenance log"),
    ]),
]

SAMPLES = [
    ("Rooftop solar installation job record (demo)", "work_record",
     "I conducted a site survey of a rooftop in Mardan, checked shading and roof condition, and calculated the household load. "
     "I installed mounting rails and brackets, mounted six solar panels using a drill and spanner, and secured the frame. "
     "I wired the panels with DC cable and MC4 connectors, connected the inverter and battery, installed earthing, "
     "tested voltage and polarity with a multimeter, configured the inverter, and commissioned the system. "
     "I used PPE and a harness for safety and explained maintenance to the customer."),
    ("Solar maintenance and testing log (demo)", "maintenance_log",
     "Maintenance visit: inspected solar panels, cleaned modules, tested voltage with a multimeter and clamp meter, "
     "checked wiring and connectors, troubleshot a loose MC4 connector fault and repaired it, checked battery and "
     "charge controller configuration, and recorded test readings. Safety isolation was applied before testing."),
]

def _user(email, name, role):
    u = User.query.filter_by(email=email).first()
    if not u:
        u = User(email=email, password_hash=hash_password("DemoPass123!"), full_name=name, role=role)
        db.session.add(u); db.session.flush()
    return u

def seed():
    db.create_all()
    trade = Trade.query.filter_by(name="Solar PV Installation").first() or Trade(
        name="Solar PV Installation", description="Solar photovoltaic installation pilot trade (Pakistan). Demo standards only.")
    db.session.add(trade); db.session.flush()
    source = StandardsSource.query.filter_by(title="HunarProof Demo Standards (not official NVQF)").first() or StandardsSource(
        title="HunarProof Demo Standards (not official NVQF)", publisher="HunarProof AI (demo)",
        version="demo-0.1", verification_status="demo", source_ref="internal-demo-seed")
    db.session.add(source); db.session.flush()
    qual = Qualification.query.filter_by(trade_id=trade.id).first()
    if not qual:
        qual = Qualification(trade_id=trade.id, standards_source_id=source.id,
                             title="Solar PV Installation Technician (Provisional Demo Qualification)",
                             level="Provisional — unverified", verification_status="demo")
        db.session.add(qual); db.session.flush()
    for code, title, criteria in UNITS:
        unit = CompetencyUnit.query.filter_by(qualification_id=qual.id, code=code).first()
        if not unit:
            unit = CompetencyUnit(qualification_id=qual.id, code=code, title=title,
                                  description=f"{title}. Demo unit — not an official standard.")
            db.session.add(unit); db.session.flush()
        for c_code, desc, req in criteria:
            if not PerformanceCriterion.query.filter_by(unit_id=unit.id, code=c_code).first():
                db.session.add(PerformanceCriterion(unit_id=unit.id, code=c_code, description=desc, required_evidence=req))
    worker = _user("worker@demo.hunarproof.ai", "Demo Worker", "worker")
    assessor = _user("assessor@demo.hunarproof.ai", "Demo Assessor", "assessor")
    _user("admin@demo.hunarproof.ai", "Demo Admin", "admin")
    if not assessor.assessor_profile:
        db.session.add(AssessorProfile(user_id=assessor.id, organization="Demo Assessment Centre", specialization="Solar PV"))
    profile = worker.worker_profile or WorkerProfile(user_id=worker.id)
    profile.phone = profile.phone or "+92-300-0000000"
    profile.preferred_language = "ur"; profile.location = profile.location or "Mardan, Khyber Pakhtunkhwa"
    profile.trade_id = trade.id; profile.years_experience = profile.years_experience or 6
    profile.employment_history = profile.employment_history or [{"employer": "Demo Solar Services", "role": "Solar installer", "years": "2019-present"}]
    profile.training_history = profile.training_history or [{"course": "Solar PV basics (demo)", "provider": "Demo training centre"}]
    profile.practical_skills = profile.practical_skills or ["panel mounting", "DC wiring", "inverter configuration", "multimeter testing"]
    profile.certificates = profile.certificates or []
    db.session.add(profile); db.session.commit()

    # Sample evidence (idempotent by title), created as real files in uploads.
    # Stored as .docx? No — plain sample text saved via a PDF-like text file would fail ext validation on
    # re-upload; instead store .txt internally is not in ALLOWED, so use description + a generated docx.
    for title, category, text in SAMPLES:
        if EvidenceItem.query.filter_by(worker_id=worker.id, title=title).first():
            continue
        import docx
        upload_dir = Path(current_app.config["UPLOAD_FOLDER"]); upload_dir.mkdir(parents=True, exist_ok=True)
        stored = f"demo-{secrets.token_hex(8)}.docx"
        path = upload_dir / stored
        doc = docx.Document(); doc.add_paragraph(text); doc.save(str(path))
        ev = EvidenceItem(worker_id=worker.id, title=title, category=category, description=text,
                          original_filename="demo-sample.docx", stored_filename=stored,
                          mime_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                          size_bytes=path.stat().st_size, file_path=str(path), processing_status="uploaded")
        db.session.add(ev); db.session.flush()
        process_evidence(ev)
        db.session.commit()
    print("Seed complete: demo trade, qualification (demo), 5 units / 15 criteria, demo users, sample evidence processed+mapped.")
    print("Demo logins: worker@demo.hunarproof.ai / assessor@demo.hunarproof.ai / admin@demo.hunarproof.ai  password DemoPass123!")

if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        seed()
