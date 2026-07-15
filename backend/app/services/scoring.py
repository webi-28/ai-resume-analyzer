"""
Supplementary ATS scoring heuristics that run alongside / validate the AI score.

These rules are intentionally simple — they flag common structural issues that
ATS systems are known to penalise.  The AI score is authoritative; these
heuristics produce an independent signal that can be blended or surfaced
separately to the user.
"""
import re
from dataclasses import dataclass, field
from typing import List

from app.services.pdf_extractor import ExtractedResume


@dataclass
class HeuristicScore:
    score: int  # 0-100
    issues: List[str] = field(default_factory=list)
    positives: List[str] = field(default_factory=list)


# Weight table: {check_name: (max_points, description)}
CHECKS = {
    "has_contact_email": (10, "Contact email detected"),
    "has_phone": (5, "Phone number detected"),
    "has_skills_section": (15, "Dedicated skills section present"),
    "has_experience_section": (15, "Work experience section present"),
    "has_education_section": (10, "Education section present"),
    "reasonable_length": (10, "Resume is an appropriate length"),
    "no_tables_likely": (10, "No obvious table formatting (ATS-unsafe)"),
    "no_graphics_likely": (5, "No graphics markers detected"),
    "standard_section_names": (10, "Standard section headings used"),
    "quantifiable_achievements": (10, "Contains numbers / quantified achievements"),
}

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.IGNORECASE)
PHONE_RE = re.compile(r"[\+\(]?\d[\d\s\-\(\)\.]{6,}\d")
NUMBER_RE = re.compile(r"\b\d[\d,%]*\s*(year|yr|month|week|day|%|percent|dollar|\$|usd|gbp|eur|k\b|million|billion|user|customer|project|team|member)", re.IGNORECASE)
TABLE_RE = re.compile(r"\|.+\|")  # Markdown-style table cells or pipe-delimited


def compute_heuristic_score(resume: ExtractedResume) -> HeuristicScore:
    text = resume.raw_text
    issues: List[str] = []
    positives: List[str] = []
    score = 0

    # 1. Email
    if EMAIL_RE.search(text):
        score += CHECKS["has_contact_email"][0]
        positives.append(CHECKS["has_contact_email"][1])
    else:
        issues.append("No contact email found — ATS and recruiters expect one.")

    # 2. Phone
    if PHONE_RE.search(text):
        score += CHECKS["has_phone"][0]
        positives.append(CHECKS["has_phone"][1])
    else:
        issues.append("No phone number detected.")

    # 3. Skills section
    if resume.sections.skills.strip():
        score += CHECKS["has_skills_section"][0]
        positives.append(CHECKS["has_skills_section"][1])
    else:
        issues.append(
            "No dedicated 'Skills' section found. ATS systems look for this explicitly."
        )

    # 4. Experience section
    if resume.sections.experience.strip():
        score += CHECKS["has_experience_section"][0]
        positives.append(CHECKS["has_experience_section"][1])
    else:
        issues.append("No work experience section found.")

    # 5. Education section
    if resume.sections.education.strip():
        score += CHECKS["has_education_section"][0]
        positives.append(CHECKS["has_education_section"][1])
    else:
        issues.append("No education section detected.")

    # 6. Reasonable length (300–3000 words is typical for 1-2 page resume)
    word_count = len(text.split())
    if 250 <= word_count <= 3500:
        score += CHECKS["reasonable_length"][0]
        positives.append(f"Good length ({word_count} words)")
    elif word_count < 250:
        issues.append(
            f"Resume appears very short ({word_count} words). Consider adding more detail."
        )
    else:
        issues.append(
            f"Resume may be too long ({word_count} words). Most ATS prefer ≤2 pages."
        )

    # 7. Tables (pipe characters suggest copy-pasted table text)
    if TABLE_RE.search(text):
        issues.append(
            "Possible table formatting detected (pipe characters). Tables often break ATS parsing — convert to plain bullet points."
        )
    else:
        score += CHECKS["no_tables_likely"][0]
        positives.append(CHECKS["no_tables_likely"][1])

    # 8. Graphics (encoded image markers in raw PDF text)
    if re.search(r"\[image\]|\[figure\]|<image", text, re.IGNORECASE):
        issues.append(
            "Image or graphic markers detected in extracted text. Graphics are ignored by ATS."
        )
    else:
        score += CHECKS["no_graphics_likely"][0]
        positives.append(CHECKS["no_graphics_likely"][1])

    # 9. Standard section names (already handled by parser — proxy: did we find any sections?)
    sections_found = sum(
        1
        for s in [
            resume.sections.skills,
            resume.sections.experience,
            resume.sections.education,
            resume.sections.summary,
        ]
        if s.strip()
    )
    if sections_found >= 2:
        score += CHECKS["standard_section_names"][0]
        positives.append("Multiple standard section headings detected")
    else:
        issues.append(
            "Few or no standard section headings found. Use clear labels like 'Experience', 'Skills', 'Education'."
        )

    # 10. Quantifiable achievements
    if NUMBER_RE.search(text):
        score += CHECKS["quantifiable_achievements"][0]
        positives.append("Quantifiable achievements / metrics detected")
    else:
        issues.append(
            "No quantifiable achievements found. Add numbers (e.g. 'improved performance by 30%') to stand out."
        )

    return HeuristicScore(score=min(score, 100), issues=issues, positives=positives)
