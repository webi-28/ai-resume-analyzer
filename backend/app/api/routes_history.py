"""
GET /api/history — paginated list of past analyses.
"""
import math
import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.models.database import get_db, Analysis, Resume
from app.models.schemas import HistoryResponse, HistoryItem

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get(
    "/history",
    response_model=HistoryResponse,
    summary="List past analyses (paginated)",
)
def get_history(
    page: int = Query(default=1, ge=1, description="Page number (1-based)"),
    page_size: int = Query(default=10, ge=1, le=50, description="Items per page"),
    db: Session = Depends(get_db),
):
    total: int = db.query(Analysis).count()
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size

    rows = (
        db.query(Analysis)
        .order_by(Analysis.created_at.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )

    items = [
        HistoryItem(
            id=row.id,
            resume_id=row.resume_id,
            filename=row.resume.filename if row.resume else "unknown",
            ats_score=row.ats_score,
            keyword_match_pct=row.keyword_match_pct,
            has_job_description=bool(row.job_description),
            created_at=row.created_at,
        )
        for row in rows
    ]

    return HistoryResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
