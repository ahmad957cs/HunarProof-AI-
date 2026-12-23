from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import generate_password_hash, check_password_hash
from .extensions import db
from .models import User

hash_password = lambda p: generate_password_hash(p)
check_password = lambda h, p: check_password_hash(h, p)

def make_token(user):
    payload = {"sub": str(user.id), "role": user.role, "email": user.email,
               "iat": datetime.now(timezone.utc), "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    return jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm="HS256")

def current_user():
    return getattr(g, "current_user", None)

def auth_required(roles=None):
    def deco(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            header = request.headers.get("Authorization", "")
            if not header.startswith("Bearer "):
                return jsonify(error="Authentication required"), 401
            try:
                payload = jwt.decode(header[7:], current_app.config["JWT_SECRET"], algorithms=["HS256"])
            except jwt.PyJWTError:
                return jsonify(error="Invalid or expired token"), 401
            user = db.session.get(User, int(payload["sub"]))
            if not user or not user.is_active:
                return jsonify(error="User not found or inactive"), 401
            if roles and user.role not in roles:
                return jsonify(error="Insufficient role"), 403
            g.current_user = user
            return fn(*args, **kwargs)
        return wrapper
    return deco
