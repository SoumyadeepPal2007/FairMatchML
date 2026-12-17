# FairMatchML

Explainable ML-based Resume–Job Match Analyzer with DistilBERT classification, skill-gap analysis, counterfactual fairness auditing, and persistent SQLite user/analysis storage.

## Features
- **Resume & Job Parsing:** PDF/DOCX text extraction, section detection, and job description normalization.
- **Hybrid + DistilBERT Matching:** Combines TF-IDF similarity, skill coverage (required vs. preferred), and a locally fine-tuned DistilBERT sequence classifier (`No Fit`, `Potential Fit`, `Good Fit`) with confidence and class probabilities.
- **Skill Gap & Learning Plan:** Extracts matched and missing required/preferred skills, supporting resume evidence, and prioritized learning recommendations.
- **Counterfactual Fairness Laboratory:** Evaluates demographic cue perturbations (`name`, `gender_cues`, `institution`) across `tfidf`, `sentence_bert`, and `hybrid` modes with descriptive statistics, 95% confidence intervals, and paired permutation p-values.
- **Persistent Auth & History:** SQLite-backed user accounts (`bcrypt`), JWT revocation, and user-isolated analysis history (`/api/v1/history`).

## Tech Stack
- **Frontend:** Next.js 16 (React 19, TypeScript, Tailwind CSS, Recharts, SWR)
- **Backend:** FastAPI, Pydantic, Uvicorn, SQLite (`sqlite3`), `scikit-learn`, `PyJWT`, `bcrypt`
- **ML:** PyTorch, Hugging Face `transformers`, `safetensors`, `ml/models/fairmatchml_distilbert`

## Prerequisites
- **Python:** 3.11+
- **Node.js:** 20+ with `pnpm`

## Local Setup & Startup

### 1. Backend (Port `8000`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example` (optional for local dev; defaults are provided):
- `CORS_ORIGINS=http://localhost:3000,http://localhost:5173`
- `JWT_SECRET_KEY=<your-random-secret>`
- `DATABASE_PATH=data/fairmatchml.db`

Start the FastAPI server:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
- Health check: `http://localhost:8000/api/v1/health`
- Interactive API docs: `http://localhost:8000/docs`

### 2. Frontend (Port `3000`)
```powershell
cd frontend
pnpm install
pnpm dev
```
- Application URL: `http://localhost:3000`

### 3. Trained DistilBERT Model
The trained model and tokenizer live locally at `ml/models/fairmatchml_distilbert/` and are loaded with `local_files_only=True` by `backend/app/services/trained_model.py`.

## Key API Endpoints
- `GET /api/v1/health` — Service health check
- `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout` — Authentication
- `POST /api/v1/resume/parse`, `POST /api/v1/job/parse` — Input parsing
- `POST /api/v1/match` — Hybrid + DistilBERT match analysis
- `GET /api/v1/explain/{analysis_id}`, `GET /api/v1/skill-gaps/{analysis_id}` — Explanations & skill gaps
- `GET /api/v1/history`, `DELETE /api/v1/history/{analysis_id}` — User analysis history
- `POST /api/v1/fairness-audit` — Counterfactual fairness evaluation

## Testing
- **Backend:** `cd backend; .\.venv\Scripts\python.exe -m pytest -q` (40 passed)
- **Frontend build:** `cd frontend; pnpm build` (21/21 routes built)
