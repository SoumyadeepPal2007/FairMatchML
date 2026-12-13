def get_demo_dashboard() -> dict:
    """Return synthetic dashboard overview data for Demo Mode."""
    return {
        "is_demo": True,
        "summary": {
            "total_sample_analyses": 3,
            "average_match_score": 78.5,
            "top_matched_skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            "top_missing_skills": ["Kubernetes", "AWS"],
        },
        "recent_analyses": [
            {
                "id": "demo-analysis-1",
                "role_title": "Senior Backend Engineer (Sample)",
                "overall_score": 82.4,
                "status": "completed",
            },
            {
                "id": "demo-analysis-2",
                "role_title": "ML Platform Engineer (Sample)",
                "overall_score": 74.6,
                "status": "completed",
            },
        ],
    }


def get_demo_results() -> dict:
    """Return synthetic matching results for Demo Mode."""
    return {
        "is_demo": True,
        "analysis_id": "demo-analysis-1",
        "overall_score": 82.4,
        "text_similarity": 0.71,
        "skill_coverage": 0.9,
        "required_skill_coverage": 0.85,
        "preferred_skill_coverage": 1.0,
        "matched_skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "REST API"],
        "missing_skills": ["Kubernetes"],
        "missing_required_skills": ["Kubernetes"],
        "missing_preferred_skills": [],
        "summary": "Synthetic demo match result: 82.4/100.",
    }


def get_demo_skill_gaps() -> dict:
    """Return synthetic skill-gap analysis for Demo Mode."""
    return {
        "is_demo": True,
        "analysis_id": "demo-analysis-1",
        "strengths": ["Python", "FastAPI", "PostgreSQL", "Docker"],
        "missing_required": [
            {
                "skill": "Kubernetes",
                "category": "tool",
                "importance": "required",
                "priority": "medium",
            }
        ],
        "missing_preferred": [
            {
                "skill": "AWS",
                "category": "cloud",
                "importance": "preferred",
                "priority": "low",
            }
        ],
        "recommendations": [
            {
                "skill": "Kubernetes",
                "priority": "medium",
                "topics": ["Pods & Deployments", "Services & Ingress"],
                "suggested_exercise": "Deploy a stateless API to a local cluster",
            }
        ],
        "guidance_note": "Synthetic demo data for exploration only.",
    }


def get_demo_fairness() -> dict:
    """Return synthetic counterfactual fairness report for Demo Mode."""
    return {
        "is_demo": True,
        "baseline_score": 82.4,
        "attributes_tested": ["name", "gender_cues", "institution"],
        "variants": [
            {
                "attribute": "name",
                "variant_label": "name:Alex Taylor",
                "baseline_score": 82.4,
                "counterfactual_score": 82.4,
                "absolute_difference": 0.0,
                "percentage_difference": 0.0,
            },
            {
                "attribute": "gender_cues",
                "variant_label": "gender:neutral",
                "baseline_score": 82.4,
                "counterfactual_score": 82.4,
                "absolute_difference": 0.0,
                "percentage_difference": 0.0,
            },
        ],
        "statistics": {
            "sample_size": 2,
            "mean_difference": 0.0,
            "median_difference": 0.0,
            "std_dev": 0.0,
            "effect_size": 0.0,
            "p_value": 1.0,
            "note": "Synthetic demo fairness report.",
        },
        "interpretation": "Synthetic demo data: no score variation.",
    }


def get_demo_models() -> dict:
    """Return synthetic model info and metrics for Demo Mode."""
    return {
        "is_demo": True,
        "models": [
            {"name": "tfidf_baseline", "status": "active"},
            {"name": "skill_extractor", "status": "active"},
            {"name": "hybrid_matcher", "status": "active"},
        ],
        "skill_extraction": {"precision": 1.0, "recall": 1.0, "f1": 1.0},
    }
