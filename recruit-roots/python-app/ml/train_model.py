"""
Train ATS scoring model (scikit-learn).
Run: python ml/train_model.py
"""
from pathlib import Path
import json
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib

ROOT = Path(__file__).resolve().parent
KEYWORDS_FILE = ROOT / "skills_keywords.txt"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "ats_model.pkl"
META_PATH = MODEL_DIR / "ats_meta.json"


def load_keywords():
    return [k.strip().lower() for k in KEYWORDS_FILE.read_text(encoding="utf-8").splitlines() if k.strip()]


def extract_features(text: str, keywords: list[str]) -> list[float]:
    lower = (text or "").lower()
    matched = sum(1 for kw in keywords if kw in lower)
    length = len(text or "")
    has_skills = 1.0 if any(x in lower for x in ["skills", "technical", "technologies"]) else 0.0
    has_exp = 1.0 if any(x in lower for x in ["experience", "employment", "work history"]) else 0.0
    has_projects = 1.0 if "project" in lower else 0.0
    has_numbers = 1.0 if any(c.isdigit() for c in lower) else 0.0
    keyword_ratio = matched / max(len(keywords), 1)
    return [matched, keyword_ratio, length / 5000.0, has_skills, has_exp, has_projects, has_numbers]


def synthetic_samples(keywords: list[str], n=400):
    rng = np.random.default_rng(42)
    X, y = [], []
    strong = (
        "Skills: Python, SQL, AWS, Docker, React, Machine Learning\n"
        "Experience: Software Engineer at Tech Corp 2021-Present. Improved performance by 35%.\n"
        "Projects: Built ETL pipeline with Airflow and Spark."
    )
    weak = "I am a hard worker and team player. Email me for references."

    for _ in range(n // 2):
        text = strong + " " + " ".join(rng.choice(keywords, size=rng.integers(5, 15)))
        X.append(extract_features(text, keywords))
        y.append(rng.integers(72, 98))

    for _ in range(n // 2):
        text = weak + " " + " ".join(rng.choice(keywords, size=rng.integers(0, 4)))
        X.append(extract_features(text, keywords))
        y.append(rng.integers(15, 55))

    return np.array(X), np.array(y)


def main():
    keywords = load_keywords()
    X, y = synthetic_samples(keywords)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(n_estimators=120, random_state=42)
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    print(f"Model trained. Test MAE: {mae:.2f}")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    META_PATH.write_text(
        json.dumps({"keywords": keywords, "feature_names": [
            "matched_count", "keyword_ratio", "length_norm",
            "has_skills", "has_experience", "has_projects", "has_numbers"
        ]}, indent=2),
        encoding="utf-8",
    )
    print(f"Saved: {MODEL_PATH}")


if __name__ == "__main__":
    main()
