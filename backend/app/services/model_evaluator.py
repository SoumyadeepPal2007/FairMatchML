import math
import time
from dataclasses import dataclass

from scipy.stats import spearmanr

from app.services.matcher import compute_tfidf_similarity, match_resume_to_job
from app.services.skill_extractor import extract_skills

# Small, deterministic, manually labelled local evaluation fixtures
SKILL_EVAL_SAMPLES: list[tuple[str, set[str]]] = [
    ("Proficient in Python, FastAPI, and PostgreSQL.", {"Python", "FastAPI", "PostgreSQL"}),
    ("Built ML pipelines with scikit-learn and Docker.", {"Machine Learning", "scikit-learn", "Docker"}),
    ("Frontend with JS, TypeScript, and React.", {"JavaScript", "TypeScript", "React"}),
]

RANKING_JOB_TEXT = "Required: Python, FastAPI, PostgreSQL, Docker, Kubernetes"
RANKING_RESUMES: list[tuple[str, float]] = [
    ("Senior Python FastAPI PostgreSQL Docker Kubernetes engineer", 1.0),
    ("Backend developer with Python FastAPI PostgreSQL", 0.8),
    ("Python developer with Docker experience", 0.6),
    ("Frontend React TypeScript JavaScript developer", 0.2),
    ("Marketing and sales coordinator", 0.0),
]


@dataclass(frozen=True)
class SkillExtractionMetrics:
    precision: float
    recall: float
    f1: float


@dataclass(frozen=True)
class MethodEvaluation:
    method: str
    spearman_correlation: float
    ndcg_at_5: float
    avg_latency_ms: float


def compute_skill_extraction_metrics() -> SkillExtractionMetrics:
    """Evaluate skill extraction precision, recall, and F1 on local labelled samples."""
    tp = fp = fn = 0
    for text, expected in SKILL_EVAL_SAMPLES:
        predicted = {s.name for s in extract_skills(text)}
        tp += len(predicted & expected)
        fp += len(predicted - expected)
        fn += len(expected - predicted)

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    return SkillExtractionMetrics(
        precision=round(precision, 4),
        recall=round(recall, 4),
        f1=round(f1, 4),
    )


def compute_ndcg_at_5(predicted_scores: list[float], relevance_labels: list[float]) -> float:
    """Compute NDCG@5 given predicted scores and ground-truth relevance labels."""
    if not predicted_scores or len(predicted_scores) != len(relevance_labels):
        return 0.0

    paired = sorted(zip(predicted_scores, relevance_labels), key=lambda x: x[0], reverse=True)[:5]
    dcg = sum(rel / math.log2(idx + 2) for idx, (_, rel) in enumerate(paired))

    ideal = sorted(relevance_labels, reverse=True)[:5]
    idcg = sum(rel / math.log2(idx + 2) for idx, rel in enumerate(ideal))
    return round(dcg / idcg, 4) if idcg > 0 else 0.0


def compute_spearman(predicted_scores: list[float], relevance_labels: list[float]) -> float:
    """Compute Spearman rank correlation safely."""
    if len(predicted_scores) < 2:
        return 0.0
    corr, _ = spearmanr(predicted_scores, relevance_labels)
    if corr is None or math.isnan(float(corr)):
        return 0.0
    return round(float(corr), 4)


def evaluate_matching_methods() -> list[MethodEvaluation]:
    """Benchmark TF-IDF, skill-based, and hybrid matching on local ranking fixtures."""
    labels = [rel for _, rel in RANKING_RESUMES]
    texts = [text for text, _ in RANKING_RESUMES]

    methods: list[MethodEvaluation] = []

    # 1. TF-IDF
    t0 = time.perf_counter()
    tfidf_scores = [compute_tfidf_similarity(t, RANKING_JOB_TEXT) for t in texts]
    tfidf_ms = ((time.perf_counter() - t0) * 1000.0) / len(texts)
    methods.append(
        MethodEvaluation(
            method="tfidf",
            spearman_correlation=compute_spearman(tfidf_scores, labels),
            ndcg_at_5=compute_ndcg_at_5(tfidf_scores, labels),
            avg_latency_ms=round(tfidf_ms, 4),
        )
    )

    # 2. Skill-based
    t0 = time.perf_counter()
    skill_scores = [
        match_resume_to_job(t, RANKING_JOB_TEXT, tfidf_weight=0.0, skill_weight=1.0).skill_coverage
        for t in texts
    ]
    skill_ms = ((time.perf_counter() - t0) * 1000.0) / len(texts)
    methods.append(
        MethodEvaluation(
            method="skill_based",
            spearman_correlation=compute_spearman(skill_scores, labels),
            ndcg_at_5=compute_ndcg_at_5(skill_scores, labels),
            avg_latency_ms=round(skill_ms, 4),
        )
    )

    # 3. Hybrid
    t0 = time.perf_counter()
    hybrid_scores = [match_resume_to_job(t, RANKING_JOB_TEXT).overall_score for t in texts]
    hybrid_ms = ((time.perf_counter() - t0) * 1000.0) / len(texts)
    methods.append(
        MethodEvaluation(
            method="hybrid",
            spearman_correlation=compute_spearman(hybrid_scores, labels),
            ndcg_at_5=compute_ndcg_at_5(hybrid_scores, labels),
            avg_latency_ms=round(hybrid_ms, 4),
        )
    )

    return methods
