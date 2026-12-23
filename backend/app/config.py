import os
from pathlib import Path
from dotenv import load_dotenv

BASE = Path(__file__).resolve().parent.parent
load_dotenv(BASE / ".env")

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-change-me-32chars!!")
    JWT_SECRET = os.getenv("JWT_SECRET", SECRET_KEY)
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", f"sqlite:///{BASE / 'instance' / 'hunarproof.db'}")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = 25 * 1024 * 1024
    UPLOAD_FOLDER = os.getenv("UPLOAD_FOLDER", str(BASE / "instance" / "uploads"))
    PORTFOLIO_FOLDER = os.getenv("PORTFOLIO_FOLDER", str(BASE / "instance" / "portfolios"))
    AI_PROVIDER = os.getenv("AI_PROVIDER", "deterministic")
    AI_API_KEY = os.getenv("AI_API_KEY", "")
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
