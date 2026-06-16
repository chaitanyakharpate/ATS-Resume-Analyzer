# Recruit Roots AI Career Platform

A full-stack career support platform with **Resume Analyzer (ATS)**, **Job Application Tracker**, and **AI Career Guidance Chatbot**.

## Recommended: Python + HTML/CSS/JS + ML (`python-app/`)

| File type | Location |
|-----------|----------|
| **HTML** | `python-app/templates/` |
| **CSS** | `python-app/static/css/style.css` |
| **JavaScript** | `python-app/static/js/` |
| **Python** | `python-app/app.py`, `database.py` |
| **ML** | `python-app/ml/train_model.py`, `ml/ats_model.py` |

**Double-click `START.bat`** or run:
```bash
cd python-app
pip install -r requirements.txt
python ml/train_model.py
python app.py
```
Open **http://localhost:5000**

---

## Alternative: React + Node (`frontend/` + `backend/`)

## Tech Stack

| Layer | Technologies |
|-------|----------------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, React Router |
| Backend | Node.js, Express, JWT, Multer |
| Storage | JSON file (`backend/data/db.json`) — no MongoDB |
| AI | OpenAI API (optional) + rule-based fallback |
| PDF | pdf-parse |

## Project Structure

```
recruit-roots/
├── backend/
│   ├── src/
│   │   ├── store/        # JSON file database
│   │   ├── routes/       # REST APIs
│   │   ├── services/     # ATS, chatbot, email, profile score
│   │   └── server.js
│   ├── uploads/          # PDF storage (created at runtime)
│   └── .env.example
├── frontend/
│   └── src/
│       ├── components/   # Sidebar, Logo, ScoreRing, layouts
│       ├── context/      # Auth, Theme
│       ├── pages/        # Landing, Dashboard, modules
│       └── services/     # API client
└── README.md
```

## Prerequisites

- **Node.js** 18+ only (MongoDB **not** required)
- Optional: **OpenAI API key**, **SMTP** for email reminders

---

## Step-by-Step Setup

### 1. Clone / open project

```bash
cd recruit-roots
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
JWT_SECRET=change_this_to_a_long_random_string
OPENAI_API_KEY=sk-...   # optional — chatbot uses rules if omitted
FRONTEND_URL=http://localhost:5173
```

Run the API:

```bash
npm run dev
```

API health check: [http://localhost:5000/api/health](http://localhost:5000/api/health)

### 3. Frontend setup

Open a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 4. Create an account

1. Click **Get Started** on the landing page.
2. Register with name, email, and password.
3. Explore **Dashboard**, **Resume Analyzer**, **Job Tracker**, and **AI Chatbot**.

### 5. Admin panel (optional)

After registering, open `backend/data/db.json`, find your user, and set `"role": "admin"`. Then open **Admin Panel** in the sidebar.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Sign up |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| POST | `/api/resumes/analyze` | Upload PDF + analyze (multipart) |
| GET | `/api/resumes` | List user's resumes |
| GET | `/api/resumes/:id/improved` | Download improvement suggestions |
| GET/POST/PUT/DELETE | `/api/applications` | Job CRUD |
| GET | `/api/applications/analytics` | Stats & charts |
| GET | `/api/applications/calendar` | Interview events |
| POST | `/api/applications/:id/remind` | Send interview email |
| POST | `/api/chat` | Send chat message |
| GET | `/api/admin/stats` | Admin metrics (admin only) |

All protected routes require header: `Authorization: Bearer <token>`

---

## Features

### Resume Analyzer
- PDF upload and text extraction
- ATS score (0–100), keyword matching
- Missing skills, section feedback (Skills, Experience, Projects)
- Optional job description comparison
- Download improved outline (`.txt`)

### Job Tracker
- Add/edit applications with status: Applied, Interview, Rejected, Offer
- Calendar view for interviews
- Analytics charts (Recharts)
- Email reminders (configure SMTP in `.env`)

### AI Chatbot
- Career roadmaps (Data Engineer, SWE, etc.)
- Resume and interview tips
- OpenAI when `OPENAI_API_KEY` is set; otherwise intelligent rule-based replies

### Bonus
- Dark/light mode toggle
- Candidate profile scoring
- Admin dashboard

---

## Production Build

```bash
# Frontend
cd frontend && npm run build

# Backend
cd backend && npm start
```

Serve `frontend/dist` via nginx or set `FRONTEND_URL` to your deployed URL.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `localhost refused to connect` | Run **both** backend (`npm run dev` in `backend`) and frontend (`npm run dev` in `frontend`) |
| PDF analyze fails | Use text-based PDFs (not scanned images only) |
| Chatbot generic replies | Add valid `OPENAI_API_KEY` to `.env` |
| Email not sending | Set `SMTP_*` variables; reminders log to console if unset |

---

## License

MIT — Built for Recruit Roots internship / portfolio use.
