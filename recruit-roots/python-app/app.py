"""
Recruit Roots — Flask server (HTML + CSS + JS + Python ML)
Run: python app.py
Open: http://localhost:5000
"""
import os
import sys
from pathlib import Path
from functools import wraps
from datetime import datetime, timedelta

from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
import jwt

# Ensure imports work
sys.path.insert(0, str(Path(__file__).resolve().parent))

import database as db
from services.resume_parser import extract_text_from_pdf
from services.chatbot import reply as chat_reply
from ml.ats_model import analyze_resume

BASE = Path(__file__).resolve().parent
app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)
JWT_SECRET = os.environ.get("JWT_SECRET", "recruit_roots_dev_secret")


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return jsonify({"message": "Not authorized"}), 401
        try:
            payload = jwt.decode(auth.split()[1], JWT_SECRET, algorithms=["HS256"])
            user = db.find_user_by_id(payload["id"])
            if not user:
                return jsonify({"message": "User not found"}), 401
            request.user = user
        except Exception:
            return jsonify({"message": "Invalid token"}), 401
        return f(*args, **kwargs)
    return decorated


def admin_required(f):
    @wraps(f)
    @token_required
    def decorated(*args, **kwargs):
        if request.user.get("role") != "admin":
            return jsonify({"message": "Admin required"}), 403
        return f(*args, **kwargs)
    return decorated


# ——— Pages (HTML) ———
@app.route("/")
def page_home():
    return send_from_directory(BASE / "templates", "index.html")


@app.route("/login")
def page_login():
    return send_from_directory(BASE / "templates", "login.html")


@app.route("/register")
def page_register():
    return send_from_directory(BASE / "templates", "register.html")


@app.route("/app")
def page_app():
    return send_from_directory(BASE / "templates", "app.html")


# ——— Auth API ———
@app.post("/api/auth/register")
def api_register():
    data = request.get_json() or {}
    name, email, password = data.get("name"), data.get("email"), data.get("password")
    if not all([name, email, password]):
        return jsonify({"message": "All fields required"}), 400
    if db.find_user_by_email(email):
        return jsonify({"message": "Email already registered"}), 400
    user = db.create_user(name, email, password)
    token = jwt.encode({"id": user["id"]}, JWT_SECRET, algorithm="HS256")
    return jsonify({"token": token, "user": {**user, "profileScore": 0}}), 201


@app.post("/api/auth/login")
def api_login():
    data = request.get_json() or {}
    found = db.find_user_by_email(data.get("email", ""))
    raw = db.get_user_with_password(found["id"]) if found else None
    if not raw or not db.check_password(raw, data.get("password", "")):
        return jsonify({"message": "Invalid credentials"}), 401
    score = db.compute_profile_score(found["id"])
    db.update_user(found["id"], {"profileScore": score})
    token = jwt.encode({"id": found["id"]}, JWT_SECRET, algorithm="HS256")
    return jsonify({
        "token": token,
        "user": {
            "id": found["id"],
            "name": found["name"],
            "email": found["email"],
            "role": found["role"],
            "profileScore": score,
        },
    })


@app.get("/api/auth/me")
@token_required
def api_me():
    score = db.compute_profile_score(request.user["id"])
    return jsonify({
        "user": {
            "id": request.user["id"],
            "name": request.user["name"],
            "email": request.user["email"],
            "role": request.user["role"],
            "profileScore": score,
        }
    })


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "stack": "Python Flask + ML + HTML/CSS/JS"})


# ——— Resume API (ML) ———
@app.get("/api/resumes")
@token_required
def list_resumes():
    return jsonify(db.find_resumes_by_user(request.user["id"]))


@app.post("/api/resumes/analyze")
@token_required
def analyze_pdf():
    if "resume" not in request.files:
        return jsonify({"message": "PDF file required"}), 400
    f = request.files["resume"]
    if not f.filename.lower().endswith(".pdf"):
        return jsonify({"message": "Only PDF allowed"}), 400

    raw = f.read()
    text = extract_text_from_pdf(raw)
    jd = request.form.get("jobDescription", "")

    analysis = analyze_resume(text, jd)

    save_path = db.UPLOAD_DIR / f"{datetime.utcnow().timestamp()}-{f.filename}"
    save_path.write_bytes(raw)

    resume = db.create_resume({
        "userId": request.user["id"],
        "fileName": f.filename,
        "filePath": str(save_path),
        "extractedText": text[:50000],
        "atsScore": analysis["atsScore"],
        "mlScore": analysis.get("mlScore"),
        "matchedKeywords": analysis["matchedKeywords"],
        "missingSkills": analysis["missingSkills"],
        "suggestions": analysis["suggestions"],
        "sectionFeedback": analysis["sectionFeedback"],
        "comparisonScore": analysis.get("comparisonScore"),
        "mlSource": analysis.get("mlSource"),
    })

    score = db.compute_profile_score(request.user["id"])
    db.update_user(request.user["id"], {"profileScore": score})

    return jsonify({
        "id": resume["id"],
        "fileName": resume["fileName"],
        "atsScore": resume["atsScore"],
        "mlScore": analysis.get("mlScore"),
        "mlSource": analysis.get("mlSource"),
        "matchedKeywords": resume["matchedKeywords"],
        "missingSkills": resume["missingSkills"],
        "suggestions": resume["suggestions"],
        "sectionFeedback": resume["sectionFeedback"],
        "comparisonScore": resume.get("comparisonScore"),
        "profileScore": score,
    })


@app.get("/api/resumes/<rid>/improved")
@token_required
def improved_resume(rid):
    r = db.find_resume(rid, request.user["id"])
    if not r:
        return jsonify({"message": "Not found"}), 404
    lines = [
        "# Improved Resume Outline (Recruit Roots ML)",
        "",
        "## Skills to add",
        *[f"- {s}" for s in (r.get("missingSkills") or [])[:10]],
        "",
        "## Suggestions",
        *[f"- {s}" for s in (r.get("suggestions") or [])],
        "",
        f"ATS Score: {r.get('atsScore', 0)}/100",
        f"ML Model: {r.get('mlSource', 'sklearn')}",
    ]
    from io import BytesIO
    buf = BytesIO("\n".join(lines).encode("utf-8"))
    return send_file(buf, as_attachment=True, download_name=f"improved-{rid}.txt", mimetype="text/plain")


# ——— Applications API ———
@app.get("/api/applications")
@token_required
def list_apps():
    return jsonify(db.find_applications(request.user["id"]))


@app.get("/api/applications/analytics")
@token_required
def app_analytics():
    apps = db.find_applications(request.user["id"])
    by_status = {"Applied": 0, "Interview": 0, "Rejected": 0, "Offer": 0}
    for a in apps:
        if a.get("status") in by_status:
            by_status[a["status"]] += 1
    total = len(apps)
    success = round(((by_status["Offer"] + by_status["Interview"]) / total) * 100) if total else 0
    monthly = {}
    for a in apps:
        d = a.get("dateApplied", "")[:7]
        if d:
            monthly[d] = monthly.get(d, 0) + 1
    return jsonify({"total": total, "byStatus": by_status, "successRate": success, "monthly": monthly})


@app.get("/api/applications/calendar")
@token_required
def app_calendar():
    apps = [a for a in db.find_applications(request.user["id"]) if a.get("interviewDate")]
    return jsonify([
        {
            "id": a["id"],
            "title": f"{a['companyName']} — {a['role']}",
            "date": a["interviewDate"],
            "companyName": a["companyName"],
            "role": a["role"],
            "status": a.get("status"),
        }
        for a in apps
    ])


@app.post("/api/applications")
@token_required
def create_app_record():
    data = request.get_json() or {}
    data["userId"] = request.user["id"]
    if not data.get("dateApplied"):
        data["dateApplied"] = datetime.utcnow().isoformat() + "Z"
    app_rec = db.create_application(data)
    score = db.compute_profile_score(request.user["id"])
    db.update_user(request.user["id"], {"profileScore": score})
    return jsonify(app_rec), 201


@app.put("/api/applications/<aid>")
@token_required
def update_app_record(aid):
    updated = db.update_application(aid, request.user["id"], request.get_json() or {})
    if not updated:
        return jsonify({"message": "Not found"}), 404
    return jsonify(updated)


@app.delete("/api/applications/<aid>")
@token_required
def delete_app_record(aid):
    if not db.delete_application(aid, request.user["id"]):
        return jsonify({"message": "Not found"}), 404
    return jsonify({"message": "Deleted"})


# ——— Chat API ———
@app.get("/api/chat/history")
@token_required
def chat_history():
    return jsonify(db.get_chat(request.user["id"]))


@app.post("/api/chat")
@token_required
def chat_send():
    data = request.get_json() or {}
    msg = (data.get("message") or "").strip()
    if not msg:
        return jsonify({"message": "Message required"}), 400
    db.add_chat(request.user["id"], "user", msg)
    result = chat_reply(msg)
    db.add_chat(request.user["id"], "assistant", result["content"])
    return jsonify({"reply": result["content"], "source": result["source"]})


@app.delete("/api/chat/history")
@token_required
def chat_clear():
    db.clear_chat(request.user["id"])
    return jsonify({"message": "Cleared"})


# ——— Admin ———
@app.get("/api/admin/stats")
@admin_required
def admin_stats():
    return jsonify({
        "users": len(db.get_all_users()),
        "resumes": db.count_resumes(),
        "applications": db.count_applications(),
        "avgAtsScore": db.avg_ats(),
    })


@app.get("/api/admin/users")
@admin_required
def admin_users():
    return jsonify(db.get_all_users())


if __name__ == "__main__":
    # Train ML model on first run if missing
    model_path = BASE / "ml" / "models" / "ats_model.pkl"
    if not model_path.exists():
        print("Training ML model (first run)...")
        from ml.train_model import main as train
        train()

    print("\n  Recruit Roots Python App")
    print("  Open: http://localhost:5000\n")
    app.run(host="0.0.0.0", port=5000, debug=True)
