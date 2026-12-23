from pathlib import Path
from flask import Flask, jsonify
from flask_cors import CORS
from .config import Config
from .extensions import db

def create_app(config_overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)
    CORS(app, origins=app.config["CORS_ORIGINS"], supports_credentials=False)
    db.init_app(app)
    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["PORTFOLIO_FOLDER"]).mkdir(parents=True, exist_ok=True)
    # Ensure sqlite directory exists
    uri = app.config["SQLALCHEMY_DATABASE_URI"]
    if uri.startswith("sqlite:///") and ":memory:" not in uri:
        Path(uri.replace("sqlite:///", "")).parent.mkdir(parents=True, exist_ok=True)

    from .routes import auth, worker, evidence, standards, mappings, portfolio, assessor, admin
    for bp in (auth.bp, worker.bp, evidence.bp, standards.bp, mappings.bp, portfolio.bp, assessor.bp, admin.bp):
        app.register_blueprint(bp)

    @app.get("/api/health")
    def health():
        return jsonify(status="ok", service="hunarproof-backend")

    @app.get("/api/landing-stats")
    def landing_stats():
        from .models import User, EvidenceItem, Qualification
        return jsonify(workers=User.query.filter_by(role="worker").count(),
                       evidence_items=EvidenceItem.query.count(),
                       qualifications=Qualification.query.count(),
                       pilot_trade="Solar PV Installation", standards_status="demo")

    @app.errorhandler(413)
    def too_large(e):
        return jsonify(error="Validation failed", message="File exceeds 25MB limit"), 422

    @app.errorhandler(404)
    def not_found(e):
        return jsonify(error="Not found"), 404

    with app.app_context():
        from . import models  # noqa: F401  (register tables)
    return app
