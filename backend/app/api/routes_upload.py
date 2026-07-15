"""
POST /api/upload — accepts a PDF, extracts text, persists a Resume record,
and returns the document_id + raw_text for the analysis step.
"""
import logging
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.database import get_db, Resume
from app.models.schemas import UploadResponse, ErrorResponse
from app.services.pdf_extractor import extract_text_from_pdf

logger = logging.getLogger(__name__)
router = APIRouter()

MAX_FILE_SIZE = settings.MAX_FILE_SIZE_MB * 1024 * 1024  # bytes


@router.post(
    "/upload",
    response_model=UploadResponse,
    responses={
        400: {"model": ErrorResponse},
        413: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        500: {"model": ErrorResponse},
    },
    summary="Upload a PDF resume",
)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    # ---- Validate file type ------------------------------------------------
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        # Also allow by extension in case content-type is wrong
        if not (file.filename or "").lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are accepted.",
            )

    # ---- Read file bytes ---------------------------------------------------
    file_bytes = await file.read()

    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.MAX_FILE_SIZE_MB} MB.",
        )

    # ---- Extract text ------------------------------------------------------
    try:
        extracted = extract_text_from_pdf(file_bytes)
    except Exception as exc:
        logger.exception("Unexpected PDF extraction error")
        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {exc}",
        ) from exc

    if not extracted.extractable:
        raise HTTPException(
            status_code=422,
            detail=extracted.error
            or "Text could not be extracted from this PDF. It may be image-only or scanned.",
        )

    # ---- Persist to database -----------------------------------------------
    resume = Resume(
        filename=file.filename or f"resume_{uuid.uuid4().hex[:8]}.pdf",
        raw_text=extracted.raw_text,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return UploadResponse(
        document_id=resume.id,
        filename=resume.filename,
        raw_text=extracted.raw_text,
        char_count=extracted.char_count,
        extractable=extracted.extractable,
        message="PDF uploaded and text extracted successfully.",
    )
