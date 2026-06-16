"""ML-powered ATS resume analysis."""
from pathlib import Path
import json
import joblib
import numpy as np

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "models" / "ats_model.pkl"
META_PATH = ROOT / "models" / "ats_meta.json"
KEYWORDS_FILE = ROOT / "skills_keywords.txt"

_model = None
_keywords = None


def _load_keywords():
    global _keywords
    if _keywords is None:
        if META_PATH.exists():
            _keywords = json.loads(META_PATH.read_text(encoding="utf-8")).get("keywords", [])
        else:
            _keywords = [
                k.strip().lower()
                for k in KEYWORDS_FILE.read_text(encoding="utf-8").splitlines()
                if k.strip()
            ]
    return _keywords


def _load_model():
    global _model
    if _model is None:
        if not MODEL_PATH.exists():
            from ml.train_model import main as train
            train()
        _model = joblib.load(MODEL_PATH)
    return _model


def extract_features(text: str, keywords: list[str]) -> np.ndarray:
    lower = (text or "").lower()
    matched = sum(1 for kw in keywords if kw in lower)
    length = len(text or "")
    has_skills = 1.0 if any(x in lower for x in ["skills", "technical", "technologies"]) else 0.0
    has_exp = 1.0 if any(x in lower for x in ["experience", "employment", "work history"]) else 0.0
    has_projects = 1.0 if "project" in lower else 0.0
    has_numbers = 1.0 if any(c.isdigit() for c in lower) else 0.0
    keyword_ratio = matched / max(len(keywords), 1)
    feats = [matched, keyword_ratio, length / 5000.0, has_skills, has_exp, has_projects, has_numbers]
    return np.array([feats])


def matched_keywords(text: str, keywords: list[str]) -> list[str]:
    lower = (text or "").lower()
    return [kw for kw in keywords if kw in lower]


def section_feedback(text: str, matched: list[str]) -> dict:
    lower = (text or "").lower()
    return {
        "skills": (
            "Strong skills section with relevant keywords."
            if len(matched) >= 5 and "skill" in lower
            else "Add a dedicated Skills section with 8–12 technical keywords."
        ),
        "experience": (
            "Experience section detected. Add quantified achievements (%, metrics)."
            if "experience" in lower or "employment" in lower
            else "Add Experience with company, role, dates, and impact bullets."
        ),
        "projects": (
            "Projects section found. Highlight tech stack per project."
            if "project" in lower
            else "Add a Projects section to showcase hands-on work."
        ),
    }


def build_suggestions(matched: list[str], missing: list[str], text: str, jd_score: int | None) -> list[str]:
    tips = []
    if missing:
        tips.append(f"Add or emphasize: {', '.join(missing[:8])}.")
    if len(text or "") < 400:
        tips.append("Resume text is short — expand experience and projects.")
    if not any(c.isdigit() for c in text or ""):
        tips.append("Include quantified results (e.g. improved performance by 30%).")
    if jd_score is not None and jd_score < 60:
        tips.append("Tailor keywords to better match the job description.")
    tips.append("Use standard headings: Summary, Skills, Experience, Education, Projects.")
    tips.append("Export as text-selectable PDF (not image-only scans).")
    return list(dict.fromkeys(tips))[:8]


def compare_job_description(text: str, job_description: str, keywords: list[str]) -> dict | None:
    if not (job_description or "").strip():
        return None
    jd_lower = job_description.lower()
    jd_kw = [kw for kw in keywords if kw in jd_lower]
    if not jd_kw:
        jd_kw = [w for w in job_description.lower().split() if len(w) > 3][:30]
    resume_lower = (text or "").lower()
    matched = [kw for kw in jd_kw if kw in resume_lower]
    missing = [kw for kw in jd_kw if kw not in resume_lower]
    score = round((len(matched) / len(jd_kw)) * 100) if jd_kw else 0
    return {"matched": matched, "missing": missing, "comparisonScore": score}


def analyze_resume(text: str, job_description: str = "") -> dict:
    keywords = _load_keywords()
    trimmed = (text or "").strip()

    if not trimmed:
        return {
            "atsScore": 0,
            "matchedKeywords": [],
            "missingSkills": keywords[:15],
            "suggestions": ["Could not extract text. Use a text-based PDF."],
            "sectionFeedback": {"skills": "N/A", "experience": "N/A", "projects": "N/A"},
            "comparisonScore": None,
            "mlSource": "none",
        }

    model = _load_model()
    feats = extract_features(trimmed, keywords)
    ml_score = float(model.predict(feats)[0])
    ml_score = int(np.clip(round(ml_score), 0, 100))

    matched = matched_keywords(trimmed, keywords)
    missing = [kw for kw in keywords if kw not in trimmed.lower()][:15]

    comparison = compare_job_description(trimmed, job_description, keywords)
    comparison_score = comparison["comparisonScore"] if comparison else None

    if comparison_score is not None:
        ats_score = int(round(ml_score * 0.55 + comparison_score * 0.45))
    else:
        ats_score = ml_score

    return {
        "atsScore": ats_score,
        "mlScore": ml_score,
        "matchedKeywords": matched,
        "missingSkills": missing,
        "suggestions": build_suggestions(matched, missing, trimmed, comparison_score),
        "sectionFeedback": section_feedback(trimmed, matched),
        "comparisonScore": comparison_score,
        "mlSource": "RandomForestRegressor",
    }
