from flask import Blueprint, jsonify, request
from pydantic import BaseModel, field_validator
from ..extensions import db
from ..models import User, WorkerProfile, AssessorProfile
from ..security import hash_password, check_password, make_token, auth_required, current_user
from ..services.common import audit, validate

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

class RegisterIn(BaseModel):
    email: str; password: str; full_name: str; role: str = "worker"
    @field_validator("email")
    @classmethod
    def email_ok(cls, v):
        if "@" not in v or "." not in v.split("@")[-1]: raise ValueError("invalid email")
        return v.strip().lower()
    @field_validator("password")
    @classmethod
    def pw_ok(cls, v):
        if len(v) < 8: raise ValueError("password must be at least 8 characters")
        return v
    @field_validator("role")
    @classmethod
    def role_ok(cls, v):
        if v not in ("worker", "assessor", "admin"): raise ValueError("role must be worker, assessor or admin")
        return v
    @field_validator("full_name")
    @classmethod
    def name_ok(cls, v):
        if not v.strip(): raise ValueError("full_name is required")
        return v.strip()

class LoginIn(BaseModel):
    email: str; password: str

def _auth_payload(user):
    return {"token": make_token(user), "user": user.to_dict()}

@bp.post("/register")
def register():
    data, err = validate(RegisterIn, request.get_json(silent=True))
    if err: return err
    if User.query.filter_by(email=data.email).first():
        return jsonify(error="Email already registered", message="Email already registered"), 422
    user = User(email=data.email, password_hash=hash_password(data.password), full_name=data.full_name, role=data.role)
    db.session.add(user); db.session.flush()
    if data.role == "worker": db.session.add(WorkerProfile(user_id=user.id))
    if data.role == "assessor": db.session.add(AssessorProfile(user_id=user.id))
    audit(user.id, "auth.register", "user", user.id, {"role": data.role})
    db.session.commit()
    return jsonify(_auth_payload(user)), 201

@bp.post("/login")
def login():
    data, err = validate(LoginIn, request.get_json(silent=True))
    if err: return err
    user = User.query.filter_by(email=data.email.strip().lower()).first()
    if not user or not check_password(user.password_hash, data.password) or not user.is_active:
        return jsonify(error="Invalid email or password"), 401
    audit(user.id, "auth.login", "user", user.id, {})
    db.session.commit()
    return jsonify(_auth_payload(user))

@bp.get("/me")
@auth_required()
def me():
    user = current_user()
    profile = None
    if user.role == "worker" and user.worker_profile: profile = user.worker_profile.to_dict()
    if user.role == "assessor" and user.assessor_profile: profile = user.assessor_profile.to_dict()
    return jsonify(user=user.to_dict(), profile=profile)
