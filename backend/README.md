# FairMatchML Backend

FastAPI backend foundation for FairMatchML, an explainable ML-based Resume–Job Match Analyzer with skill-gap analysis and counterfactual fairness auditing.

## Setup

1. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # Linux/macOS:
   source .venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and adjust values as needed.

## Run Locally

```bash
uvicorn app.main:app --reload
```

- Health check: `GET /api/v1/health`
- Resume parsing: `POST /api/v1/resume/parse` (PDF/DOCX upload)
- Job description parsing: `POST /api/v1/job/parse` (plain-text JSON)
- Swagger UI: `/docs`

## Run Tests

```bash
pytest
```
