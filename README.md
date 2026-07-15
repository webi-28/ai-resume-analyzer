# AI Resume Analyzer

Upload a PDF resume and get an instant, AI-powered analysis:

- **ATS compatibility score** (0–100) with rationale
- **Strengths** and **actionable improvement suggestions**
- **Extracted skills** and **missing/recommended skills**
- **Formatting issues** that break ATS parsing
- **Keyword match %** when a job description is provided
- **History** of all past analyses, browsable and re-openable

Built with React + TypeScript + Tailwind CSS (frontend) and Python + FastAPI + SQLAlchemy + Claude AI (backend).

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| Python | 3.11+ |
| pip | latest |

---

## Getting a Claude API Key

1. Go to [https://console.anthropic.com/](https://console.anthropic.com/)
2. Sign up or log in.
3. Navigate to **API Keys** → **Create Key**.
4. Copy the key — it starts with `sk-ant-`.

---

## Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env       # Windows
# cp .env.example .env       # macOS/Linux

# Edit .env and set your ANTHROPIC_API_KEY
notepad .env   # or your editor of choice

# Start the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`

---

## Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# (Optional) configure environment
copy .env.example .env   # Windows
# No changes needed for local dev — the Vite proxy handles /api

# Start dev server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Project Structure

```
AI Resume Analyzer/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point
│   │   ├── core/
│   │   │   └── config.py            # Settings from env vars
│   │   ├── api/
│   │   │   ├── routes_upload.py     # POST /api/upload
│   │   │   ├── routes_analysis.py   # POST /api/analyze, GET /api/analysis/{id}
│   │   │   └── routes_history.py    # GET /api/history
│   │   ├── models/
│   │   │   ├── database.py          # SQLAlchemy models + session
│   │   │   └── schemas.py           # Pydantic schemas
│   │   └── services/
│   │       ├── pdf_extractor.py     # PDF text extraction + section parsing
│   │       ├── ai_analyzer.py       # Claude API integration
│   │       └── scoring.py           # Heuristic ATS scoring
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── api.ts                   # Typed API client
    │   ├── types.ts                 # Shared TypeScript types
    │   ├── style.css                # Tailwind + global styles
    │   ├── components/
    │   │   ├── Layout.tsx
    │   │   ├── FileUpload.tsx
    │   │   ├── JobDescriptionInput.tsx
    │   │   ├── ProgressBar.tsx
    │   │   ├── ScoreGauge.tsx
    │   │   ├── FeedbackCard.tsx
    │   │   ├── SkillsTags.tsx
    │   │   ├── ResultsDashboard.tsx
    │   │   ├── SkeletonLoader.tsx
    │   │   └── ErrorBoundary.tsx
    │   └── pages/
    │       ├── HomePage.tsx
    │       ├── HistoryPage.tsx
    │       ├── AnalysisPage.tsx
    │       └── NotFoundPage.tsx
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    └── .env.example
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | **Yes** | — | Your Claude API key |
| `CLAUDE_MODEL` | No | `claude-3-5-sonnet-20241022` | Claude model ID |
| `MAX_FILE_SIZE_MB` | No | `10` | Max upload size |
| `DATABASE_URL` | No | `sqlite:///./resume_analyzer.db` | SQLite path |
| `FRONTEND_ORIGIN` | No | `http://localhost:5173` | CORS allowed origin |
| `DEBUG` | No | `false` | Enable debug logging |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | No | `` (uses Vite proxy) | Backend URL for production |

---

## Testing with a Sample Resume

Any text-based PDF resume will work. If you need a test file:

1. Create a simple Word document with your (or a fictional) resume and export as PDF.
2. Or download a free sample from sites like [resumegenius.com](https://resumegenius.com/resume-samples).

> **Note:** Scanned/image-only PDFs will not work — the app requires machine-readable text in the PDF.

---

## Production Deployment Notes

- Set `FRONTEND_ORIGIN` in the backend `.env` to your production frontend URL.
- Set `VITE_API_BASE_URL` in the frontend `.env` to your production backend URL.
- Use a proper WSGI server for the backend in production: `uvicorn app.main:app --workers 4`.
- Consider migrating from SQLite to PostgreSQL for concurrent production use.
- Never expose `ANTHROPIC_API_KEY` to the frontend.
