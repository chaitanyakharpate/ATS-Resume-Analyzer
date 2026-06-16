"""JSON file database — no MongoDB."""
import json
import uuid
from pathlib import Path
from datetime import datetime
import bcrypt

DATA_DIR = Path(__file__).resolve().parent / "data"
DB_FILE = DATA_DIR / "db.json"
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"


def _default():
    return {"users": [], "resumes": [], "applications": [], "chatMessages": []}


def _read():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    if not DB_FILE.exists():
        DB_FILE.write_text(json.dumps(_default(), indent=2), encoding="utf-8")
    return json.loads(DB_FILE.read_text(encoding="utf-8"))


def _write(db):
    DB_FILE.write_text(json.dumps(db, indent=2), encoding="utf-8")


def _now():
    return datetime.utcnow().isoformat() + "Z"


# Users
def create_user(name, email, password, role="user"):
    db = _read()
    if any(u["email"] == email.lower().strip() for u in db["users"]):
        return None
    user = {
        "id": str(uuid.uuid4()),
        "name": name,
        "email": email.lower().strip(),
        "password": bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(),
        "role": role,
        "profileScore": 0,
        "createdAt": _now(),
    }
    db["users"].append(user)
    _write(db)
    return sanitize_user(user)


def find_user_by_email(email):
    db = _read()
    for u in db["users"]:
        if u["email"] == email.lower().strip():
            return u
    return None


def find_user_by_id(uid):
    db = _read()
    for u in db["users"]:
        if u["id"] == uid:
            return sanitize_user(u)
    return None


def get_user_with_password(uid):
    db = _read()
    for u in db["users"]:
        if u["id"] == uid:
            return u
    return None


def check_password(user, password):
    return bcrypt.checkpw(password.encode(), user["password"].encode())


def update_user(uid, updates):
    db = _read()
    for i, u in enumerate(db["users"]):
        if u["id"] == uid:
            db["users"][i].update(updates)
            _write(db)
            return sanitize_user(db["users"][i])
    return None


def get_all_users():
    return [sanitize_user(u) for u in _read()["users"]]


def sanitize_user(user):
    if not user:
        return None
    out = {k: v for k, v in user.items() if k != "password"}
    out["_id"] = out["id"]
    return out


# Resumes
def create_resume(data):
    db = _read()
    rec = {"id": str(uuid.uuid4()), **data, "createdAt": _now()}
    db["resumes"].append(rec)
    _write(db)
    rec["_id"] = rec["id"]
    return rec


def find_resumes_by_user(uid, limit=20):
    items = [r for r in _read()["resumes"] if r["userId"] == uid]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return [{**r, "_id": r["id"]} for r in items[:limit]]


def find_resume(rid, uid):
    for r in _read()["resumes"]:
        if r["id"] == rid and r["userId"] == uid:
            return {**r, "_id": r["id"]}
    return None


def count_resumes():
    return len(_read()["resumes"])


def avg_ats():
    scores = [r.get("atsScore", 0) for r in _read()["resumes"]]
    return round(sum(scores) / len(scores)) if scores else 0


# Applications
def create_application(data):
    db = _read()
    app = {
        "id": str(uuid.uuid4()),
        "status": "Applied",
        "notes": "",
        "reminderSent": False,
        **data,
        "createdAt": _now(),
    }
    db["applications"].append(app)
    _write(db)
    app["_id"] = app["id"]
    return app


def find_applications(uid):
    items = [a for a in _read()["applications"] if a["userId"] == uid]
    items.sort(key=lambda x: x.get("dateApplied", ""), reverse=True)
    return [{**a, "_id": a["id"]} for a in items]


def update_application(aid, uid, updates):
    db = _read()
    for i, a in enumerate(db["applications"]):
        if a["id"] == aid and a["userId"] == uid:
            db["applications"][i].update(updates)
            _write(db)
            x = db["applications"][i]
            x["_id"] = x["id"]
            return x
    return None


def delete_application(aid, uid):
    db = _read()
    for i, a in enumerate(db["applications"]):
        if a["id"] == aid and a["userId"] == uid:
            removed = db["applications"].pop(i)
            _write(db)
            removed["_id"] = removed["id"]
            return removed
    return None


def count_applications():
    return len(_read()["applications"])


# Chat
def add_chat(uid, role, content):
    db = _read()
    msg = {"id": str(uuid.uuid4()), "userId": uid, "role": role, "content": content, "createdAt": _now()}
    db["chatMessages"].append(msg)
    _write(db)
    return msg


def get_chat(uid, limit=50):
    msgs = [m for m in _read()["chatMessages"] if m["userId"] == uid]
    msgs.sort(key=lambda x: x.get("createdAt", ""))
    return msgs[-limit:]


def clear_chat(uid):
    db = _read()
    db["chatMessages"] = [m for m in db["chatMessages"] if m["userId"] != uid]
    _write(db)


def compute_profile_score(uid):
    resumes = find_resumes_by_user(uid, 1)
    apps = find_applications(uid)
    score = 20
    if resumes and resumes[0].get("atsScore"):
        score += int(resumes[0]["atsScore"] * 0.4)
    if len(apps) >= 3:
        score += 15
    if len(apps) >= 10:
        score += 10
    interviews = sum(1 for a in apps if a.get("status") == "Interview")
    offers = sum(1 for a in apps if a.get("status") == "Offer")
    score += min(interviews * 5, 15)
    if offers:
        score += 10
    return min(score, 100)
