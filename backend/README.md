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

## Run Tests

```bash
pytest
```
