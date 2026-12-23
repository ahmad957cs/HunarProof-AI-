from datetime import datetime, timezone
from .extensions import db

def now():
    return datetime.now(timezone.utc)

class Timestamp:
    created_at = db.Column(db.DateTime(timezone=True), default=now, nullable=False, index=True)
    updated_at = db.Column(db.DateTime(timezone=True), default=now, onupdate=now, nullable=False)

class User(Timestamp, db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(32), nullable=False, default="worker", index=True)  # worker/assessor/admin
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    worker_profile = db.relationship("WorkerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    assessor_profile = db.relationship("AssessorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    def to_dict(self):
        return {"id": self.id, "email": self.email, "full_name": self.full_name, "role": self.role,
                "is_active": self.is_active, "created_at": self.created_at.isoformat() if self.created_at else None}

class Trade(Timestamp, db.Model):
    __tablename__ = "trades"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), unique=True, nullable=False)
    description = db.Column(db.Text, default="")
    def to_dict(self): return {"id": self.id, "name": self.name, "description": self.description}

class WorkerProfile(Timestamp, db.Model):
    __tablename__ = "worker_profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(64), default="")
    preferred_language = db.Column(db.String(64), default="en")
    location = db.Column(db.String(255), default="")
    trade_id = db.Column(db.Integer, db.ForeignKey("trades.id"), nullable=True, index=True)
    years_experience = db.Column(db.Float, nullable=True)
    employment_history = db.Column(db.JSON, default=list)
    training_history = db.Column(db.JSON, default=list)
    practical_skills = db.Column(db.JSON, default=list)
    certificates = db.Column(db.JSON, default=list)
    user = db.relationship("User", back_populates="worker_profile")
    trade = db.relationship("Trade")
    @property
    def profile_completion(self):
        checks = [bool(self.phone), bool(self.preferred_language), bool(self.location), self.trade_id is not None,
                  self.years_experience is not None, bool(self.employment_history), bool(self.training_history),
                  bool(self.practical_skills), bool(self.certificates)]
        return round(100 * sum(checks) / len(checks))
    def to_dict(self):
        return {"id": self.id, "user_id": self.user_id, "phone": self.phone, "preferred_language": self.preferred_language,
                "location": self.location, "trade_id": self.trade_id,
                "trade": self.trade.to_dict() if self.trade else None,
                "years_experience": self.years_experience, "employment_history": self.employment_history or [],
                "training_history": self.training_history or [], "practical_skills": self.practical_skills or [],
                "certificates": self.certificates or [], "profile_completion": self.profile_completion}

class AssessorProfile(Timestamp, db.Model):
    __tablename__ = "assessor_profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    organization = db.Column(db.String(255), default="")
    specialization = db.Column(db.String(255), default="")
    user = db.relationship("User", back_populates="assessor_profile")
    def to_dict(self): return {"id": self.id, "user_id": self.user_id, "organization": self.organization, "specialization": self.specialization}

class StandardsSource(Timestamp, db.Model):
    __tablename__ = "standards_sources"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    publisher = db.Column(db.String(255), default="")
    version = db.Column(db.String(64), default="")
    verification_status = db.Column(db.String(64), default="demo", index=True)
    source_ref = db.Column(db.String(512), default="")
    def to_dict(self): return {c: getattr(self, c) for c in ("id","title","publisher","version","verification_status","source_ref")}

class Qualification(Timestamp, db.Model):
    __tablename__ = "qualifications"
    id = db.Column(db.Integer, primary_key=True)
    trade_id = db.Column(db.Integer, db.ForeignKey("trades.id"), nullable=True, index=True)
    standards_source_id = db.Column(db.Integer, db.ForeignKey("standards_sources.id"), nullable=True)
    title = db.Column(db.String(512), nullable=False)
    level = db.Column(db.String(128), default="")
    verification_status = db.Column(db.String(64), default="demo", index=True)
    trade = db.relationship("Trade")
    source = db.relationship("StandardsSource")
    units = db.relationship("CompetencyUnit", back_populates="qualification", cascade="all, delete-orphan", order_by="CompetencyUnit.id")
    def to_dict(self, deep=True):
        d = {"id": self.id, "trade_id": self.trade_id, "title": self.title, "level": self.level,
             "verification_status": self.verification_status,
             "trade": self.trade.to_dict() if self.trade else None,
             "source": self.source.to_dict() if self.source else None,
             "disclaimer": "Demo standards data. Not official NVQF/NAVTTC standards; no affiliation is claimed." if self.verification_status == "demo" else None}
        if deep: d["units"] = [u.to_dict() for u in self.units]
        return d

class CompetencyUnit(Timestamp, db.Model):
    __tablename__ = "competency_units"
    id = db.Column(db.Integer, primary_key=True)
    qualification_id = db.Column(db.Integer, db.ForeignKey("qualifications.id", ondelete="CASCADE"), nullable=False, index=True)
    code = db.Column(db.String(64), nullable=False, index=True)
    title = db.Column(db.String(512), nullable=False)
    description = db.Column(db.Text, default="")
    qualification = db.relationship("Qualification", back_populates="units")
    criteria = db.relationship("PerformanceCriterion", back_populates="unit", cascade="all, delete-orphan", order_by="PerformanceCriterion.id")
    def to_dict(self): return {"id": self.id, "qualification_id": self.qualification_id, "code": self.code, "title": self.title,
                               "description": self.description, "criteria": [c.to_dict() for c in self.criteria]}

class PerformanceCriterion(Timestamp, db.Model):
    __tablename__ = "performance_criteria"
    id = db.Column(db.Integer, primary_key=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("competency_units.id", ondelete="CASCADE"), nullable=False, index=True)
    code = db.Column(db.String(64), nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    required_evidence = db.Column(db.Text, default="")
    unit = db.relationship("CompetencyUnit", back_populates="criteria")
    def to_dict(self): return {"id": self.id, "unit_id": self.unit_id, "code": self.code, "description": self.description, "required_evidence": self.required_evidence}

class EvidenceItem(Timestamp, db.Model):
    __tablename__ = "evidence_items"
    id = db.Column(db.Integer, primary_key=True)
    worker_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = db.Column(db.String(128), default="other", index=True)
    title = db.Column(db.String(512), nullable=False)
    description = db.Column(db.Text, default="")
    original_filename = db.Column(db.String(512), default="")
    stored_filename = db.Column(db.String(512), default="")
    mime_type = db.Column(db.String(128), default="")
    size_bytes = db.Column(db.Integer, default=0)
    file_path = db.Column(db.String(1024), default="")
    processing_status = db.Column(db.String(32), default="uploaded", index=True)
    language = db.Column(db.String(32), default="")
    worker = db.relationship("User")
    extractions = db.relationship("EvidenceExtraction", back_populates="evidence", cascade="all, delete-orphan")
    mappings = db.relationship("CompetencyEvidenceMapping", back_populates="evidence", cascade="all, delete-orphan")
    def to_dict(self, deep=False):
        d = {c: getattr(self, c) for c in ("id","worker_id","category","title","description","original_filename","mime_type","size_bytes","processing_status","language")}
        d["created_at"] = self.created_at.isoformat() if self.created_at else None
        if deep:
            d["extraction"] = self.extractions[-1].to_dict() if self.extractions else None
            d["mappings"] = [m.to_dict() for m in self.mappings]
        return d

class EvidenceExtraction(Timestamp, db.Model):
    __tablename__ = "evidence_extractions"
    id = db.Column(db.Integer, primary_key=True)
    evidence_id = db.Column(db.Integer, db.ForeignKey("evidence_items.id", ondelete="CASCADE"), nullable=False, index=True)
    extracted_text = db.Column(db.Text, default="")
    language = db.Column(db.String(32), default="")
    activities = db.Column(db.JSON, default=list)
    tools = db.Column(db.JSON, default=list)
    tasks = db.Column(db.JSON, default=list)
    structured = db.Column(db.JSON, default=dict)
    confidence = db.Column(db.Float, default=0.0)
    shows = db.Column(db.JSON, default=list)
    suggests = db.Column(db.JSON, default=list)
    unverified = db.Column(db.JSON, default=list)
    error = db.Column(db.Text, default="")
    evidence = db.relationship("EvidenceItem", back_populates="extractions")
    def to_dict(self):
        return {"id": self.id, "evidence_id": self.evidence_id, "extracted_text": self.extracted_text, "language": self.language,
                "activities": self.activities or [], "tools": self.tools or [], "tasks": self.tasks or [],
                "structured": self.structured or {}, "confidence": self.confidence,
                "shows": self.shows or [], "suggests": self.suggests or [], "unverified": self.unverified or [], "error": self.error or ""}

class CompetencyEvidenceMapping(Timestamp, db.Model):
    __tablename__ = "competency_evidence_mappings"
    __table_args__ = (db.UniqueConstraint("evidence_id", "criterion_id", name="uq_evidence_criterion"),)
    id = db.Column(db.Integer, primary_key=True)
    evidence_id = db.Column(db.Integer, db.ForeignKey("evidence_items.id", ondelete="CASCADE"), nullable=False, index=True)
    criterion_id = db.Column(db.Integer, db.ForeignKey("performance_criteria.id", ondelete="CASCADE"), nullable=False, index=True)
    status = db.Column(db.String(64), nullable=False, index=True)
    explanation = db.Column(db.Text, default="")
    supporting_extract = db.Column(db.Text, default="")
    confidence = db.Column(db.Float, default=0.0)
    limitations = db.Column(db.JSON, default=list)
    assessor_override_status = db.Column(db.String(64), nullable=True)
    reviewed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    evidence = db.relationship("EvidenceItem", back_populates="mappings")
    criterion = db.relationship("PerformanceCriterion")
    def to_dict(self):
        return {"id": self.id, "evidence_id": self.evidence_id, "criterion_id": self.criterion_id, "status": self.status,
                "effective_status": self.assessor_override_status or self.status,
                "explanation": self.explanation, "supporting_extract": self.supporting_extract,
                "confidence": self.confidence, "limitations": self.limitations or [],
                "assessor_override_status": self.assessor_override_status, "reviewed_by": self.reviewed_by,
                "criterion": self.criterion.to_dict() if self.criterion else None,
                "note": "AI mapping is advisory only; confidence is not proof and does not approve or certify competence."}

class AssessmentCase(Timestamp, db.Model):
    __tablename__ = "assessment_cases"
    id = db.Column(db.Integer, primary_key=True)
    worker_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assessor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    status = db.Column(db.String(64), default="open", index=True)
    decision = db.Column(db.String(128), nullable=True)
    decision_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    decision_at = db.Column(db.DateTime(timezone=True), nullable=True)
    worker = db.relationship("User", foreign_keys=[worker_id])
    reviews = db.relationship("AssessorReview", back_populates="case", cascade="all, delete-orphan", order_by="AssessorReview.id")
    def to_dict(self):
        return {"id": self.id, "worker_id": self.worker_id, "assessor_id": self.assessor_id, "status": self.status,
                "decision": self.decision, "decision_by": self.decision_by,
                "decision_at": self.decision_at.isoformat() if self.decision_at else None,
                "worker": self.worker.to_dict() if self.worker else None,
                "created_at": self.created_at.isoformat() if self.created_at else None}

class AssessorReview(Timestamp, db.Model):
    __tablename__ = "assessor_reviews"
    id = db.Column(db.Integer, primary_key=True)
    case_id = db.Column(db.Integer, db.ForeignKey("assessment_cases.id", ondelete="CASCADE"), nullable=False, index=True)
    assessor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    evidence_id = db.Column(db.Integer, db.ForeignKey("evidence_items.id"), nullable=True)
    mapping_id = db.Column(db.Integer, db.ForeignKey("competency_evidence_mappings.id"), nullable=True)
    action = db.Column(db.String(64), nullable=False, index=True)
    comment = db.Column(db.Text, default="")
    quality_rating = db.Column(db.Integer, nullable=True)
    case = db.relationship("AssessmentCase", back_populates="reviews")
    def to_dict(self):
        return {"id": self.id, "case_id": self.case_id, "assessor_id": self.assessor_id, "evidence_id": self.evidence_id,
                "mapping_id": self.mapping_id, "action": self.action, "comment": self.comment,
                "quality_rating": self.quality_rating, "created_at": self.created_at.isoformat() if self.created_at else None}

class PortfolioExport(Timestamp, db.Model):
    __tablename__ = "portfolio_exports"
    id = db.Column(db.Integer, primary_key=True)
    worker_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    file_path = db.Column(db.String(1024), default="")
    generated_at = db.Column(db.DateTime(timezone=True), default=now, nullable=False)
    summary = db.Column(db.Text, default="")
    def to_dict(self): return {"id": self.id, "worker_id": self.worker_id, "generated_at": self.generated_at.isoformat() if self.generated_at else None, "summary": self.summary}

class AuditLog(Timestamp, db.Model):
    __tablename__ = "audit_logs"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    action = db.Column(db.String(128), nullable=False, index=True)
    entity = db.Column(db.String(128), default="")
    entity_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.JSON, default=dict)
    def to_dict(self):
        return {"id": self.id, "user_id": self.user_id, "action": self.action, "entity": self.entity, "entity_id": self.entity_id,
                "details": self.details or {}, "created_at": self.created_at.isoformat() if self.created_at else None}
