import io, os, sys
import pytest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app import create_app
from app.extensions import db
from app.seed import seed

@pytest.fixture()
def app(tmp_path):
    application = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": f"sqlite:///{tmp_path/'test.db'}",
        "UPLOAD_FOLDER": str(tmp_path / "uploads"),
        "PORTFOLIO_FOLDER": str(tmp_path / "portfolios"),
        "JWT_SECRET": "test-secret-at-least-32-bytes-long!!", "SECRET_KEY": "test-secret-at-least-32-bytes-long!!",
    })
    with application.app_context():
        seed()
        yield application
        db.session.remove(); db.drop_all()

@pytest.fixture()
def client(app):
    return app.test_client()

def login(client, email, password="DemoPass123!"):
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.get_json()
    return {"Authorization": f"Bearer {r.get_json()['token']}"}

@pytest.fixture()
def worker_h(client): return login(client, "worker@demo.hunarproof.ai")
@pytest.fixture()
def assessor_h(client): return login(client, "assessor@demo.hunarproof.ai")
@pytest.fixture()
def admin_h(client): return login(client, "admin@demo.hunarproof.ai")

def make_docx_bytes(text):
    import docx
    buf = io.BytesIO(); d = docx.Document(); d.add_paragraph(text); d.save(buf); buf.seek(0)
    return buf

def make_pdf_bytes(text):
    from reportlab.pdfgen import canvas
    buf = io.BytesIO(); c = canvas.Canvas(buf)
    y = 800
    for line in [text[i:i+90] for i in range(0, len(text), 90)]:
        c.drawString(40, y, line); y -= 14
    c.save(); buf.seek(0); return buf
