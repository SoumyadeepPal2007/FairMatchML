from dataclasses import dataclass

from app.services.analysis_store import StoredAnalysis
from app.services.skill_extractor import SKILL_TAXONOMY

FOUNDATIONAL_SKILLS = {"Python", "JavaScript", "SQL", "Git", "Linux", "REST API", "Docker"}

LEARNING_GUIDANCE: dict[str, tuple[list[str], str]] = {
    "Python": (["Data structures", "Functions & OOP", "Virtual environments"], "Build a CLI data parser"),
    "JavaScript": (["ES6+ syntax", "Async/await", "DOM & fetch API"], "Build an interactive form validator"),
    "TypeScript": (["Static typing", "Interfaces & generics", "Type narrowing"], "Convert a JS utility module to TypeScript"),
    "SQL": (["SELECT & JOINs", "Aggregations", "Indexing basics"], "Design and query a normalized 3-table schema"),
    "FastAPI": (["Path/query params", "Pydantic validation", "Dependency injection"], "Build a CRUD REST API with tests"),
    "Docker": (["Dockerfiles", "Multi-stage builds", "Container networking"], "Containerize a Python web service"),
    "Kubernetes": (["Pods & Deployments", "Services & Ingress", "ConfigMaps"], "Deploy a stateless API to a local cluster"),
    "PostgreSQL": (["Relational modeling", "Transactions", "Query plans"], "Build a migration-backed schema"),
    "AWS": (["IAM basics", "Compute & storage", "Environment configuration"], "Deploy a static site and API"),
    "Machine Learning": (["Train/test split", "Linear & tree models", "Evaluation metrics"], "Train and evaluate a classifier on tabular data"),
}


@dataclass(frozen=True)
class SkillGapData:
    skill: str
    category: str
    importance: str
    priority: str


@dataclass(frozen=True)
class RecommendationData:
    skill: str
    priority: str
    topics: list[str]
    suggested_exercise: str


@dataclass(frozen=True)
class SkillGapAnalysisData:
    analysis_id: str
    strengths: list[str]
    missing_required: list[SkillGapData]
    missing_preferred: list[SkillGapData]
    categorized_gaps: dict[str, list[str]]
    recommendations: list[RecommendationData]
    guidance_note: str


def _get_category(skill_name: str) -> str:
    entry = SKILL_TAXONOMY.get(skill_name)
    return entry[0] if entry else "other"


def analyze_skill_gaps(stored: StoredAnalysis) -> SkillGapAnalysisData:
    """Analyze missing required/preferred skills, priorities, and learning guidance."""
    result = stored.match_result
    strengths = list(result.matched_skills)

    missing_required: list[SkillGapData] = []
    for skill in result.missing_required_skills:
        priority = "high" if skill in FOUNDATIONAL_SKILLS else "medium"
        missing_required.append(
            SkillGapData(
                skill=skill,
                category=_get_category(skill),
                importance="required",
                priority=priority,
            )
        )

    missing_preferred: list[SkillGapData] = [
        SkillGapData(
            skill=skill,
            category=_get_category(skill),
            importance="preferred",
            priority="low",
        )
        for skill in result.missing_preferred_skills
    ]

    # Sort high -> medium -> low
    priority_order = {"high": 0, "medium": 1, "low": 2}
    all_gaps = sorted(
        missing_required + missing_preferred,
        key=lambda g: (priority_order.get(g.priority, 3), g.skill.lower()),
    )

    categorized_gaps: dict[str, list[str]] = {}
    for gap in all_gaps:
        categorized_gaps.setdefault(gap.category, []).append(gap.skill)

    recommendations: list[RecommendationData] = []
    for gap in all_gaps:
        topics, exercise = LEARNING_GUIDANCE.get(
            gap.skill,
            (
                [f"Core {gap.skill} fundamentals", f"{gap.skill} best practices"],
                f"Build a small sample project using {gap.skill}",
            ),
        )
        recommendations.append(
            RecommendationData(
                skill=gap.skill,
                priority=gap.priority,
                topics=topics,
                suggested_exercise=exercise,
            )
        )

    return SkillGapAnalysisData(
        analysis_id=stored.analysis_id,
        strengths=strengths,
        missing_required=missing_required,
        missing_preferred=missing_preferred,
        categorized_gaps=categorized_gaps,
        recommendations=recommendations,
        guidance_note="Learning suggestions are general guidance based on extracted skill gaps and do not guarantee career outcomes.",
    )
