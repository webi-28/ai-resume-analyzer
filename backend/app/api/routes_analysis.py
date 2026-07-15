"""
POST /api/analyze   — run AI analysis on an uploaded resume
GET  /api/analysis/{id} — retrieve a saved analysis by ID
"""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models.database import get_db, Resume, Analysis
from app.models.schemas import AnalyzeRequest, AnalysisResult, ErrorResponse
from app.services.ai_analyzer import AIAnalyzer
from app.core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()


def _db_analysis_to_schema(analysis: Analysis, resume: Resume) -> AnalysisResult:
    return AnalysisResult(
        id=analysis.id,
        resume_id=analysis.resume_id,
        filename=resume.filename,
        ats_score=analysis.ats_score,
        ats_rationale=analysis.ats_rationale,
        strengths=analysis.strengths,
        weaknesses=analysis.weaknesses,
        extracted_skills=analysis.extracted_skills,
        missing_skills=analysis.missing_skills,
        formatting_issues=analysis.formatting_issues,
        job_description=analysis.job_description,
        keyword_match_pct=analysis.keyword_match_pct,
        created_at=analysis.created_at,
    )


# ---------------------------------------------------------------------------
# POST /api/analyze
# ---------------------------------------------------------------------------
@router.post(
    "/analyze",
    response_model=AnalysisResult,
    responses={
        404: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        500: {"model": ErrorResponse},
    },
    summary="Analyse an uploaded resume with AI",
)
def analyze_resume(
    payload: AnalyzeRequest,
    db: Session = Depends(get_db),
):
    # Fetch the resume
    resume: Resume | None = db.query(Resume).filter(Resume.id == payload.document_id).first()
    if not resume:
        raise HTTPException(
            status_code=404,
            detail=f"Resume with id={payload.document_id} not found. Please upload the PDF first.",
        )

    if not resume.raw_text or not resume.raw_text.strip():
        raise HTTPException(
            status_code=422,
            detail="Resume has no extractable text — cannot analyse.",
        )

    # Validate API key is configured
    if not settings.ANTHROPIC_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="AI service is not configured. Set ANTHROPIC_API_KEY in the server environment.",
        )

    # Run AI analysis
    try:
        analyzer = AIAnalyzer()
        result = analyzer.analyse(
            resume_text=resume.raw_text,
            job_description=payload.job_description or None,
        )
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except RuntimeError as exc:
        logger.exception("AI analysis runtime error")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected AI analysis error")
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred during AI analysis. Please try again.",
        ) from exc

    # Persist
    analysis = Analysis(
        resume_id=resume.id,
        ats_score=result.ats_score,
        ats_rationale=result.ats_rationale,
        job_description=payload.job_description or None,
        keyword_match_pct=result.keyword_match_pct,
    )
    analysis.strengths = result.strengths
    analysis.weaknesses = result.weaknesses
    analysis.extracted_skills = result.extracted_skills
    analysis.missing_skills = result.missing_skills
    analysis.formatting_issues = result.formatting_issues

    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return _db_analysis_to_schema(analysis, resume)


# ---------------------------------------------------------------------------
# GET /api/analysis/{id}
# ---------------------------------------------------------------------------
@router.get(
    "/analysis/{analysis_id}",
    response_model=AnalysisResult,
    responses={404: {"model": ErrorResponse}},
    summary="Retrieve a saved analysis by ID",
)
def get_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
):
    analysis: Analysis | None = (
        db.query(Analysis).filter(Analysis.id == analysis_id).first()
    )
    if not analysis:
        raise HTTPException(status_code=404, detail=f"Analysis {analysis_id} not found.")

    resume = analysis.resume
    return _db_analysis_to_schema(analysis, resume)
