import os, secrets
from pathlib import Path
from flask import Blueprint, current_app, jsonify, request, send_file
from werkzeug.utils import secure_filename
from ..extensions import db
from ..models import EvidenceItem
from ..security import auth_required, current_user
from ..services.common import audit
from ..services.processing import process_evidence

bp = Blueprint("evidence", __name__, url_prefix="/api/evidence")
ALLOWED = {"pdf","docx","jpg","jpeg","png","mp3","wav","m4a"}
MAX_BYTES = 25 * 1024 * 1024

def _can_access(user, ev):
    return user.role in ("assessor", "admin") or ev.worker_id == user.id

@bp.post("")
@auth_required(["worker"])
def upload():
    if "file" not in request.files or not request.files["file"].filename:
        return jsonify(error="Validation failed", message="file is required"), 422
    f = request.files["file"]
    title = (request.form.get("title") or "").strip()
    if not title:
        return jsonify(error="Validation failed", message="title is required"), 422
    ext = Path(f.filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED:
        return jsonify(error="Validation failed", message=f"File type .{ext} not allowed. Allowed: {', '.join(sorted(ALLOWED))}"), 422
    # Size check (also enforced by MAX_CONTENT_LENGTH -> 413)
    f.stream.seek(0, os.SEEK_END); size = f.stream.tell(); f.stream.seek(0)
    if size > MAX_BYTES:
        return jsonify(error="Validation failed", message="File exceeds 25MB limit"), 422
    stored = f"{secrets.token_hex(16)}.{ext}"
    upload_dir = Path(current_app.config["UPLOAD_FOLDER"]); upload_dir.mkdir(parents=True, exist_ok=True)
    path = upload_dir / stored
    f.save(path)  # stored outside static, random name, never executed
    ev = EvidenceItem(worker_id=current_user().id, title=title,
                      category=(request.form.get("category") or "other").strip() or "other",
                      description=request.form.get("description") or "",
                      original_filename=secure_filename(f.filename), stored_filename=stored,
                      mime_type=f.mimetype or "", size_bytes=size, file_path=str(path),
                      processing_status="uploaded")
    db.session.add(ev); db.session.flush()
    audit(current_user().id, "evidence.upload", "evidence", ev.id, {"category": ev.category})
    db.session.commit()
    return jsonify(evidence=ev.to_dict()), 201

@bp.get("")
@auth_required()
def list_evidence():
    user = current_user()
    q = EvidenceItem.query
    if user.role == "worker":
        q = q.filter_by(worker_id=user.id)
    elif request.args.get("worker_id"):
        q = q.filter_by(worker_id=int(request.args["worker_id"]))
    items = q.order_by(EvidenceItem.created_at.desc()).all()
    return jsonify(evidence=[e.to_dict() for e in items])

def _get_or_404(eid):
    ev = db.session.get(EvidenceItem, eid)
    if not ev: return None, (jsonify(error="Evidence not found"), 404)
    if not _can_access(current_user(), ev): return None, (jsonify(error="Forbidden"), 403)
    return ev, None

@bp.get("/<int:eid>")
@auth_required()
def get_evidence(eid):
    ev, err = _get_or_404(eid)
    if err: return err
    return jsonify(evidence=ev.to_dict(deep=True))

@bp.get("/<int:eid>/download")
@auth_required()
def download(eid):
    ev, err = _get_or_404(eid)
    if err: return err
    if not ev.file_path or not Path(ev.file_path).exists():
        return jsonify(error="File not found on server"), 404
    return send_file(ev.file_path, as_attachment=True, download_name=ev.original_filename or ev.stored_filename)

@bp.post("/<int:eid>/process")
@auth_required()
def process(eid):
    ev, err = _get_or_404(eid)
    if err: return err
    if current_user().role == "assessor":
        return jsonify(error="Assessors cannot process worker evidence"), 403
    extraction, mappings = process_evidence(ev)
    audit(current_user().id, "evidence.process", "evidence", ev.id, {"status": ev.processing_status})
    db.session.commit()
    return jsonify(evidence=ev.to_dict(), extraction=extraction.to_dict(), mappings=[m.to_dict() for m in mappings])

@bp.delete("/<int:eid>")
@auth_required()
def delete_evidence(eid):
    ev = db.session.get(EvidenceItem, eid)
    if not ev: return jsonify(error="Evidence not found"), 404
    if not (current_user().role == "admin" or ev.worker_id == current_user().id):
        return jsonify(error="Forbidden"), 403
    path = ev.file_path
    audit(current_user().id, "evidence.delete", "evidence", ev.id, {})
    db.session.delete(ev); db.session.commit()
    if path and Path(path).exists():
        try: Path(path).unlink()
        except OSError: pass
    return jsonify(deleted=True, id=eid)
