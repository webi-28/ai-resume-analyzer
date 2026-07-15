"""
AI analysis service — sends resume text to the Claude API and returns
a structured analysis result.

The AI provider is abstracted behind the AIAnalyzer class so it can be
swapped for another model/provider with minimal changes.
"""
import json
import logging
import re
import time
from typing import Optional

import anthropic

from app.core.config import settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Prompt templates
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = """You are an expert ATS (Applicant Tracking System) specialist and senior career coach with 15+ years of experience reviewing resumes across all industries.

Your task is to analyse a resume and produce a detailed, structured JSON assessment. You must ONLY output valid JSON — no prose, no markdown code fences, no explanation outside the JSON object.

The JSON must conform exactly to this schema:
{
  "ats_score": <integer 0-100>,
  "ats_rationale": "<2-3 sentence explanation of the score>",
  "strengths": [
    "<specific strength 1>",
    "<specific strength 2>"
  ],
  "weaknesses": [
    "<specific, actionable improvement 1>",
    "<specific, actionable improvement 2>"
  ],
  "extracted_skills": [
    "<skill or technology found in the resume>"
  ],
  "missing_recommended_skills": [
    "<skill that would strengthen this resume or match the job description>"
  ],
  "formatting_issues": [
    "<specific formatting issue that may break ATS parsing>"
  ],
  "keyword_match_percentage": <integer 0-100 or null if no job description provided>
}

Scoring guidance (ats_score):
- 90-100: Excellent. Passes most ATS with high relevance.
- 70-89: Good. Minor gaps or formatting issues.
- 50-69: Average. Several important improvements needed.
- 30-49: Poor. Significant structural or content gaps.
- 0-29: Very poor. Unlikely to pass ATS screening.

Rules for feedback quality:
1. Every item in "weaknesses" must be SPECIFIC and ACTIONABLE. Bad: "Add more skills." Good: "Add a dedicated 'Technical Skills' section listing Python, SQL, and React — all of which appear in the job description but not your resume."
2. Every formatting issue must describe exactly what the problem is and how to fix it.
3. "extracted_skills" should list individual technologies, methodologies, tools, and soft skills found in the resume text.
4. If a job description is provided, "missing_recommended_skills" should focus on skills that appear in the job description but not in the resume.
5. "keyword_match_percentage" must be null when no job description is provided.
"""

USER_PROMPT_TEMPLATE = """Please analyse the following resume.

===== RESUME TEXT BEGIN =====
{resume_text}
===== RESUME TEXT END =====

{job_description_block}

Respond with ONLY the JSON object described in your instructions."""

JOB_DESCRIPTION_BLOCK = """===== JOB DESCRIPTION BEGIN =====
{job_description}
===== JOB DESCRIPTION END =====

When calculating keyword_match_percentage, count how many distinct skills/keywords from the job description appear in the resume (case-insensitive) and divide by the total number of distinct skills/keywords in the job description, then multiply by 100 and round to the nearest integer."""


# ---------------------------------------------------------------------------
# Return type
# ---------------------------------------------------------------------------
class AnalysisData:
    def __init__(
        self,
        ats_score: int,
        ats_rationale: str,
        strengths: list[str],
        weaknesses: list[str],
        extracted_skills: list[str],
        missing_skills: list[str],
        formatting_issues: list[str],
        keyword_match_pct: Optional[float],
    ):
        self.ats_score = max(0, min(100, ats_score))
        self.ats_rationale = ats_rationale
        self.strengths = strengths
        self.weaknesses = weaknesses
        self.extracted_skills = extracted_skills
        self.missing_skills = missing_skills
        self.formatting_issues = formatting_issues
        self.keyword_match_pct = keyword_match_pct


# ---------------------------------------------------------------------------
# Analyzer
# ---------------------------------------------------------------------------
class AIAnalyzer:
    """
    Abstraction layer over the AI provider.
    Swap out _call_api() to use a different model or provider.
    """

    def __init__(self):
        if not settings.ANTHROPIC_API_KEY:
            raise ValueError(
                "ANTHROPIC_API_KEY is not set. Add it to your .env file."
            )
        self.client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = settings.CLAUDE_MODEL

    def analyse(self, resume_text: str, job_description: Optional[str] = None) -> AnalysisData:
        """
        Send the resume (and optional JD) to the AI model, parse and return
        structured results.  Retries once on transient failure.
        """
        prompt = self._build_prompt(resume_text, job_description)

        for attempt in range(2):
            try:
                raw_response = self._call_api(prompt)
                return self._parse_response(raw_response, job_description)
            except (anthropic.RateLimitError, anthropic.APIStatusError) as exc:
                if attempt == 0:
                    logger.warning("AI API error on attempt 1, retrying in 5 s: %s", exc)
                    time.sleep(5)
                else:
                    raise RuntimeError(
                        f"AI analysis failed after 2 attempts: {exc}"
                    ) from exc
            except (ValueError, json.JSONDecodeError) as exc:
                if attempt == 0:
                    logger.warning("JSON parse error on attempt 1, retrying: %s", exc)
                else:
                    raise RuntimeError(
                        f"Could not parse AI response as JSON: {exc}"
                    ) from exc

        # Should not be reached
        raise RuntimeError("AI analysis failed unexpectedly.")

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------
    def _build_prompt(self, resume_text: str, job_description: Optional[str]) -> str:
        jd_block = ""
        if job_description and job_description.strip():
            jd_block = JOB_DESCRIPTION_BLOCK.format(job_description=job_description.strip())

        return USER_PROMPT_TEMPLATE.format(
            resume_text=resume_text.strip(),
            job_description_block=jd_block,
        )

    def _call_api(self, user_prompt: str) -> str:
        message = self.client.messages.create(
            model=self.model,
            max_tokens=2048,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_prompt}],
        )
        return message.content[0].text

    def _parse_response(
        self, raw: str, job_description: Optional[str]
    ) -> AnalysisData:
        """
        Extract JSON from the model response and validate/coerce fields.
        """
        # Strip any accidental markdown code fences
        clean = re.sub(r"^```(?:json)?\s*", "", raw.strip(), flags=re.IGNORECASE)
        clean = re.sub(r"\s*```$", "", clean.strip())

        data = json.loads(clean)

        ats_score = int(data.get("ats_score", 50))
        ats_rationale = str(data.get("ats_rationale", ""))
        strengths = _ensure_list(data.get("strengths", []))
        weaknesses = _ensure_list(data.get("weaknesses", []))
        extracted_skills = _ensure_list(data.get("extracted_skills", []))
        missing_skills = _ensure_list(data.get("missing_recommended_skills", []))
        formatting_issues = _ensure_list(data.get("formatting_issues", []))

        kw_raw = data.get("keyword_match_percentage")
        keyword_match_pct: Optional[float] = None
        if job_description and kw_raw is not None:
            try:
                keyword_match_pct = float(kw_raw)
            except (ValueError, TypeError):
                keyword_match_pct = None

        return AnalysisData(
            ats_score=ats_score,
            ats_rationale=ats_rationale,
            strengths=strengths,
            weaknesses=weaknesses,
            extracted_skills=extracted_skills,
            missing_skills=missing_skills,
            formatting_issues=formatting_issues,
            keyword_match_pct=keyword_match_pct,
        )


def _ensure_list(value) -> list[str]:
    if isinstance(value, list):
        return [str(v) for v in value]
    if isinstance(value, str):
        return [value]
    return []
