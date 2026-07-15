"""
PDF text extraction and heuristic section parsing.

Tries pdfplumber first (better layout handling), falls back to PyPDF2.
"""
import io
import re
import logging
from dataclasses import dataclass, field
from typing import Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------
@dataclass
class ResumeSection:
    contact: str = ""
    summary: str = ""
    skills: str = ""
    experience: str = ""
    education: str = ""
    certifications: str = ""
    other: str = ""


@dataclass
class ExtractedResume:
    raw_text: str
    sections: ResumeSection = field(default_factory=ResumeSection)
    char_count: int = 0
    page_count: int = 0
    extractable: bool = True
    extraction_method: str = "unknown"
    error: Optional[str] = None


# ---------------------------------------------------------------------------
# Section header patterns
# ---------------------------------------------------------------------------
SECTION_PATTERNS = {
    "contact": re.compile(
        r"^(contact|personal\s+info|contact\s+information|contact\s+details)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
    "summary": re.compile(
        r"^(summary|professional\s+summary|profile|objective|career\s+objective|about\s+me)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
    "skills": re.compile(
        r"^(skills|technical\s+skills|core\s+competencies|competencies|technologies|tools|skill\s+set)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
    "experience": re.compile(
        r"^(experience|work\s+experience|professional\s+experience|employment|employment\s+history|work\s+history|career\s+history)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
    "education": re.compile(
        r"^(education|academic\s+background|educational\s+background|qualifications|academic\s+qualifications)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
    "certifications": re.compile(
        r"^(certifications?|certificates?|licenses?|accreditations?|professional\s+development)\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
}


# ---------------------------------------------------------------------------
# Core extraction
# ---------------------------------------------------------------------------
def extract_text_from_pdf(file_bytes: bytes) -> ExtractedResume:
    """
    Extract text from a PDF file given its raw bytes.
    Returns an ExtractedResume with parsed sections.
    """
    result = _try_pdfplumber(file_bytes)

    if not result.extractable or not result.raw_text.strip():
        result = _try_pypdf2(file_bytes)

    if result.extractable and result.raw_text.strip():
        result.sections = _parse_sections(result.raw_text)
        result.char_count = len(result.raw_text)
    else:
        result.extractable = False
        result.error = (
            result.error
            or "No text could be extracted. The PDF may be image-only or scanned."
        )

    return result


def _try_pdfplumber(file_bytes: bytes) -> ExtractedResume:
    try:
        import pdfplumber  # type: ignore

        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            pages_text = []
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    pages_text.append(text)

            raw_text = "\n".join(pages_text)
            return ExtractedResume(
                raw_text=raw_text,
                page_count=len(pdf.pages),
                extractable=True,
                extraction_method="pdfplumber",
            )
    except ImportError:
        logger.warning("pdfplumber not installed; falling back to PyPDF2.")
        return ExtractedResume(raw_text="", extractable=False, error="pdfplumber not available")
    except Exception as exc:
        logger.warning("pdfplumber extraction failed: %s", exc)
        return ExtractedResume(raw_text="", extractable=False, error=str(exc))


def _try_pypdf2(file_bytes: bytes) -> ExtractedResume:
    try:
        import PyPDF2  # type: ignore

        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        pages_text = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages_text.append(text)

        raw_text = "\n".join(pages_text)
        return ExtractedResume(
            raw_text=raw_text,
            page_count=len(reader.pages),
            extractable=True,
            extraction_method="PyPDF2",
        )
    except ImportError:
        logger.error("PyPDF2 not installed.")
        return ExtractedResume(raw_text="", extractable=False, error="No PDF library available.")
    except Exception as exc:
        logger.error("PyPDF2 extraction failed: %s", exc)
        return ExtractedResume(raw_text="", extractable=False, error=str(exc))


# ---------------------------------------------------------------------------
# Section parser
# ---------------------------------------------------------------------------
def _parse_sections(text: str) -> ResumeSection:
    """
    Best-effort heuristic section splitter.
    Scans for section headers, collects text until the next header.
    """
    lines = text.splitlines()
    sections = ResumeSection()

    current_section = "other"
    section_buffers: dict[str, list[str]] = {s: [] for s in list(SECTION_PATTERNS.keys()) + ["other", "contact"]}

    # Attempt to infer contact info from the first few lines before any header
    preamble: list[str] = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            section_buffers[current_section].append("")
            continue

        matched_section = _match_section_header(stripped)
        if matched_section:
            current_section = matched_section
        else:
            if current_section == "other" and not preamble:
                # Treat the very beginning as contact info area
                if _looks_like_contact_line(stripped):
                    preamble.append(stripped)
                    continue
            section_buffers[current_section].append(stripped)

    # Merge preamble into contact
    sections.contact = "\n".join(preamble + section_buffers["contact"]).strip()
    sections.summary = "\n".join(section_buffers["summary"]).strip()
    sections.skills = "\n".join(section_buffers["skills"]).strip()
    sections.experience = "\n".join(section_buffers["experience"]).strip()
    sections.education = "\n".join(section_buffers["education"]).strip()
    sections.certifications = "\n".join(section_buffers["certifications"]).strip()
    sections.other = "\n".join(section_buffers["other"]).strip()

    return sections


def _match_section_header(line: str) -> Optional[str]:
    for section_name, pattern in SECTION_PATTERNS.items():
        if pattern.match(line):
            return section_name
    return None


def _looks_like_contact_line(line: str) -> bool:
    """Heuristic: short lines at the top that look like name / email / phone / URL."""
    email_re = re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.IGNORECASE)
    phone_re = re.compile(r"[\+\(]?\d[\d\s\-\(\)\.]{6,}\d")
    url_re = re.compile(r"(https?://|www\.|linkedin\.com|github\.com)", re.IGNORECASE)

    if email_re.search(line) or phone_re.search(line) or url_re.search(line):
        return True
    # Short lines at the top might be the candidate's name
    if len(line.split()) <= 4:
        return True
    return False
