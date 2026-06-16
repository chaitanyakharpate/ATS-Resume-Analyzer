"""Career chatbot — rule-based responses."""

ROADMAPS = {
    "data engineer": {
        "skills": ["Python", "SQL", "Spark", "Airflow", "AWS", "ETL", "Kafka"],
        "path": "SQL & Python → Cloud storage → Airflow ETL → Spark at scale",
        "resources": ["Coursera Data Engineering", "AWS Training", "Apache Airflow Docs"],
    },
    "software engineer": {
        "skills": ["DSA", "Python/JS", "Git", "System Design", "Testing"],
        "path": "Fundamentals → GitHub projects → Internships → System design",
        "resources": ["freeCodeCamp", "LeetCode", "GitHub"],
    },
    "data scientist": {
        "skills": ["Python", "Statistics", "ML", "Pandas", "SQL", "Visualization"],
        "path": "Stats + Python → Kaggle → Portfolio → ML engineering",
        "resources": ["Kaggle Learn", "fast.ai", "scikit-learn docs"],
    },
}


def detect_role(msg: str) -> str | None:
    lower = msg.lower()
    for role in ROADMAPS:
        if role in lower:
            return role
    if "data eng" in lower:
        return "data engineer"
    if "developer" in lower or "swe" in lower:
        return "software engineer"
    return None


def reply(message: str) -> dict:
    lower = message.lower()
    role = detect_role(message)

    if role and role in ROADMAPS:
        r = ROADMAPS[role]
        content = (
            f"**Career path: {role.title()}**\n\n"
            f"**Skills:** {' → '.join(r['skills'])}\n\n"
            f"**Roadmap:** {r['path']}\n\n"
            f"**Resources:**\n" + "\n".join(f"• {x}" for x in r["resources"])
        )
        return {"content": content, "source": "rules"}

    if "resume" in lower or "ats" in lower:
        return {
            "content": (
                "**Resume tips**\n\n"
                "1. Standard headings (Experience, Skills, Education)\n"
                "2. Mirror job description keywords\n"
                "3. Quantify impact (%, $, time saved)\n"
                "4. Upload PDF in **Resume Analyzer** for ML ATS score"
            ),
            "source": "rules",
        }

    if "interview" in lower:
        return {
            "content": (
                "**Interview prep**\n\n"
                "• Research company & role\n"
                "• STAR method stories\n"
                "• Track interviews in Job Tracker calendar"
            ),
            "source": "rules",
        }

    return {
        "content": (
            "I'm your **Recruit Roots Career Coach**.\n\n"
            "Ask: *What skills for Data Engineer?* or *How to improve my resume?*"
        ),
        "source": "rules",
    }
