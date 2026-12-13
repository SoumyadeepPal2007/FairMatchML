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
- Resume–Job matching: `POST /api/v1/match` (skill extraction + hybrid scoring)
- Match explainability: `GET /api/v1/explain/{analysis_id}` (score breakdown + evidence)
- Skill gap analysis: `GET /api/v1/skill-gaps/{analysis_id}` (prioritized gaps + learning guidance)
- Fairness audit: `POST /api/v1/fairness-audit` (counterfactual sensitivity + statistics)
- Models info & metrics: `GET /api/v1/models`, `GET /api/v1/models/metrics`
- Authentication: `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/demo`, `GET /api/v1/auth/me`
- Demo data: `GET /api/v1/demo/dashboard`, `/results`, `/skill-gaps`, `/fairness`, `/models`
- Swagger UI: `/docs`

## ML Skill Extraction & Matching Architecture (Phase 3)

- **Skill Extraction** (`app/services/skill_extractor.py`): Rule-based extraction using a curated, modular taxonomy with synonym normalization (e.g., `JS` → `JavaScript`, `ML` → `Machine Learning`, `k8s` → `Kubernetes`), deduplication, and confidence/evidence metadata.
- **TF-IDF Baseline** (`app/services/matcher.py`): `scikit-learn` `TfidfVectorizer` + `cosine_similarity` with safe handling for empty/invalid text.
- **Hybrid Scoring Formula**:
  $$\text{Overall Score} = \left(w_{\text{tfidf}} \cdot \text{Text Similarity} + w_{\text{skill}} \cdot \text{Skill Coverage}\right) \times 100$$
  where $\text{Skill Coverage} = w_{\text{req}} \cdot \text{Required Coverage} + w_{\text{pref}} \cdot \text{Preferred Coverage}$ (when both are present). Default weights: `TFIDF_WEIGHT=0.4`, `SKILL_WEIGHT=0.6`, `REQUIRED_SKILL_WEIGHT=0.75`, `PREFERRED_SKILL_WEIGHT=0.25`.
- **Semantic Matching Assessment**: `all-MiniLM-L6-v2` (even quantized ONNX + `onnxruntime` + `tokenizers`) is disabled by default (`ENABLE_SEMANTIC_MATCHING=false`) to preserve headroom under Render's 512 MB RAM limit. TF-IDF + skill-based matching serves as the production engine with graceful fallback.

## Explainability & Skill-Gap Analysis (Phase 4)

- **Ephemeral Analysis Store** (`app/services/analysis_store.py`): Bounded, TTL-expiring in-memory store (`ANALYSIS_TTL_SECONDS=1800`, `ANALYSIS_MAX_ENTRIES=100`) keyed by `analysis_id` returned from `POST /api/v1/match`.
- **Explainability** (`app/services/explainer.py`): Computes exact weighted contributions of TF-IDF similarity and skill coverage to `overall_score`, highlights strongest areas and major gaps, and maps matched skills to detected resume sections.
- **Skill-Gap Analysis** (`app/services/skill_gap_analyzer.py`): Separates missing required vs. preferred skills, prioritizes foundational required skills (`high`) over other required (`medium`) and preferred (`low`) skills, and provides curated learning topics and project exercises as general guidance.

## Fairness Audit & Model Evaluation (Phase 5)

- **Counterfactual Fairness Audit** (`app/services/fairness_audit.py`): Tests controlled substitutions for `name`, `gender_cues`, and `institution` while preserving skills and experience, reporting baseline vs. counterfactual scores, mean/median/std-dev, Cohen's $d$ effect size, 95% CI, and paired permutation $p$-value.
- **Limitations**: Counterfactual substitutions test only surface-level cues and are diagnostic only—they do not prove overall model fairness or replace human review.
- **Model Evaluation** (`app/services/model_evaluator.py`): Computes skill extraction precision/recall/F1, Spearman rank correlation, NDCG@5, and average latency (ms) across TF-IDF, skill-based, and hybrid matching on local fixtures.

## Authentication & Restricted Demo Mode

- **Password Hashing & JWT** (`app/services/auth_service.py`): Passwords are hashed with `bcrypt`. Signed JWTs (`PyJWT`) carry `role` (`authenticated` or `demo`) and `jti` for logout revocation.
- **Demo Mode Restrictions**: `POST /api/v1/auth/demo` issues a temporary `demo` token using email only. Demo tokens can access `/api/v1/demo/*` (returning synthetic data with `is_demo: true`) and are rejected with HTTP `403` on real analysis/upload endpoints (`/resume/parse`, `/job/parse`, `/match`, `/fairness-audit`).
- **Ephemeral Storage Limitation**: Registered accounts and revoked token IDs (`jti`) are stored in memory and are lost on service restart. Password recovery (`forgot-password`, `reset-password`) is not supported in this version.

## Deployment & Performance

- **Render Free Tier (Backend)**: Deploy `backend/` using `render.yaml` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/api/v1/health`). Set `JWT_SECRET_KEY` and `CORS_ORIGINS` in Render environment variables.
- **Vercel (Frontend)**: Deploy `frontend/` with `NEXT_PUBLIC_API_MODE=live` and `NEXT_PUBLIC_API_BASE_URL` pointing to the Render backend URL.
- **Memory & Latency**: Measured ~62.6 MB peak traced memory and ~25 ms matching latency on representative inputs, well within Render's 512 MB RAM limit.

## Run Tests

```bash
pytest
```
