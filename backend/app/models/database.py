"""
SQLAlchemy models and database session management.
"""
import json
from datetime import datetime
from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    event,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker, Session

from app.core.config import settings

# ---------------------------------------------------------------------------
# Engine & session factory
# ---------------------------------------------------------------------------
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # required for SQLite
)

# Enable WAL mode for better concurrency on SQLite
@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_conn, _connection_record):
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ---------------------------------------------------------------------------
# Dependency helper for FastAPI
# ---------------------------------------------------------------------------
def get_db():
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    raw_text = Column(Text, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    analyses = relationship("Analysis", back_populates="resume", cascade="all, delete-orphan")


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)

    ats_score = Column(Integer, nullable=False)
    ats_rationale = Column(Text, nullable=True)

    # JSON-encoded lists
    _strengths = Column("strengths", Text, nullable=False, default="[]")
    _weaknesses = Column("weaknesses", Text, nullable=False, default="[]")
    _extracted_skills = Column("extracted_skills", Text, nullable=False, default="[]")
    _missing_skills = Column("missing_skills", Text, nullable=False, default="[]")
    _formatting_issues = Column("formatting_issues", Text, nullable=False, default="[]")

    job_description = Column(Text, nullable=True)
    keyword_match_pct = Column(Float, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    resume = relationship("Resume", back_populates="analyses")

    # ------------------------------------------------------------------
    # JSON convenience properties
    # ------------------------------------------------------------------
    @property
    def strengths(self):
        return json.loads(self._strengths or "[]")

    @strengths.setter
    def strengths(self, value):
        self._strengths = json.dumps(value)

    @property
    def weaknesses(self):
        return json.loads(self._weaknesses or "[]")

    @weaknesses.setter
    def weaknesses(self, value):
        self._weaknesses = json.dumps(value)

    @property
    def extracted_skills(self):
        return json.loads(self._extracted_skills or "[]")

    @extracted_skills.setter
    def extracted_skills(self, value):
        self._extracted_skills = json.dumps(value)

    @property
    def missing_skills(self):
        return json.loads(self._missing_skills or "[]")

    @missing_skills.setter
    def missing_skills(self, value):
        self._missing_skills = json.dumps(value)

    @property
    def formatting_issues(self):
        return json.loads(self._formatting_issues or "[]")

    @formatting_issues.setter
    def formatting_issues(self, value):
        self._formatting_issues = json.dumps(value)


# ---------------------------------------------------------------------------
# Create all tables
# ---------------------------------------------------------------------------
def init_db():
    Base.metadata.create_all(bind=engine)
