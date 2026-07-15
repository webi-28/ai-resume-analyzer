"""
Pydantic request/response schemas.
"""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Upload
# ---------------------------------------------------------------------------
class UploadResponse(BaseModel):
    document_id: int
    filename: str
    raw_text: str
    char_count: int
    extractable: bool
    message: str


# ---------------------------------------------------------------------------
# Analysis request / response
# ---------------------------------------------------------------------------
class AnalyzeRequest(BaseModel):
    document_id: int
    job_description: Optional[str] = Field(
        default=None,
        description="Optional job description to tailor the analysis",
    )


class AnalysisResult(BaseModel):
    id: int
    resume_id: int
    filename: str
    ats_score: int = Field(..., ge=0, le=100)
    ats_rationale: Optional[str] = None
    strengths: List[str]
    weaknesses: List[str]
    extracted_skills: List[str]
    missing_skills: List[str]
    formatting_issues: List[str]
    job_description: Optional[str] = None
    keyword_match_pct: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# History
# ---------------------------------------------------------------------------
class HistoryItem(BaseModel):
    id: int
    resume_id: int
    filename: str
    ats_score: int
    keyword_match_pct: Optional[float] = None
    has_job_description: bool
    created_at: datetime

    class Config:
        from_attributes = True


class HistoryResponse(BaseModel):
    items: List[HistoryItem]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------------------------------------------------------------------------
# Error
# ---------------------------------------------------------------------------
class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
