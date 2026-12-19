import re
from app.schemas.intelligence import (
    AchievementFinding,
    AchievementQualityResult,
    CareerReadinessResult,
    CompletenessResult,
    ConsistencyIssue,
    ConsistencyResult,
    ResumeIntelligenceResponse,
    SectionCompleteness,
)
from app.services.ats_checker import WEAK_VERBS, evaluate_ats

COMPLETENESS_SECTIONS = {
    "Education": r"\b(education|academic|university|college|bachelor|master|b\.tech|m\.tech)\b",
    "Projects": r"\b(projects?|personal projects?|academic projects?)\b",
    "Experience": r"\b(experience|employment|work history|internships?)\b",
    "Skills": r"\b(skills|technical skills|core competencies|tech stack)\b",
    "Certifications": r"\b(certifications?|certificates?|licensed|aws certified|coursera|udemy)\b",
    "Achievements": r"\b(achievements?|awards?|honors?|publications?|hackathon)\b",
}

SKILL_ALIASES = [
    ("JavaScript / JS", (r"\bjavascript\b", r"\bjs\b")),
    ("TypeScript / TS", (r"\btypescript\b", r"\bts\b")),
    ("React / ReactJS", (r"\breact\b", r"\breact\.?js\b")),
    ("PostgreSQL / Postgres", (r"\bpostgresql\b", r"\bpostgres\b")),
    ("Node.js / NodeJS", (r"\bnode\.js\b", r"\bnodejs\b")),
]

VAGUE_PHRASES = ("various tasks", "etc.", "many things", "several projects", "helped with", "worked on")


def analyze_resume_intelligence(
    file_name: str,
    resume_text: str,
    job_description: str | None = None,
) -> ResumeIntelligenceResponse:
    """Run all rule-based Resume Intelligence evaluations on extracted text."""
    ats = evaluate_ats(file_name=file_name, resume_text=resume_text, job_description=job_description)
    text_lower = resume_text.lower()
    lines = [ln.strip() for ln in resume_text.split("\n") if ln.strip()]

    # 1. Achievement Quality Analyzer
    bullets = [ln for ln in lines if re.match(r"^[•\-\*]\s+", ln)]
    quantified_count = len(
        re.findall(r"\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:users?|clients?|requests?|ms|x|projects?)\b", text_lower)
    )
    weak_bullets = [
        b for b in bullets
        if any(re.search(rf"\b{re.escape(w)}\b", b.lower()) for w in WEAK_VERBS + VAGUE_PHRASES)
    ]

    ach_findings: list[AchievementFinding] = []
    if quantified_count < 2:
        ach_findings.append(
            AchievementFinding(
                severity="warning",
                title="Low quantified impact",
                evidence=f"Found {quantified_count} measurable outcome(s) across {len(bullets)} bullet(s).",
                suggestion="Add concrete numbers (%, latency, users, revenue) to at least 2–3 key bullets.",
            )
        )
    for wb in weak_bullets[:4]:
        ach_findings.append(
            AchievementFinding(
                severity="info",
                title="Weak or vague bullet phrasing",
                evidence=wb[:120],
                suggestion="Start with a strong action verb (Built, Architected, Optimized) and state the measurable result.",
            )
        )
    ach_score = max(0, min(100, 60 + min(40, quantified_count * 10) - len(weak_bullets) * 8))

    achievement_quality = AchievementQualityResult(
        score=ach_score,
        quantified_count=quantified_count,
        weak_bullet_count=len(weak_bullets),
        findings=ach_findings,
    )

    # 2. Resume Completeness Index
    sections: list[SectionCompleteness] = []
    for name, pattern in COMPLETENESS_SECTIONS.items():
        detected = bool(re.search(pattern, text_lower))
        sections.append(
            SectionCompleteness(
                section=name,
                detected=detected,
                score=100 if detected else 0,
                missing_info="Section present." if detected else f"No '{name}' heading or content detected.",
            )
        )
    completeness_score = round(sum(s.score for s in sections) / len(sections))
    completeness = CompletenessResult(overall_score=completeness_score, sections=sections)

    # 3. Resume Consistency Auditor
    consistency_issues: list[ConsistencyIssue] = []
    seen_lines: dict[str, int] = {}
    for ln in lines:
        norm = re.sub(r"\s+", " ", ln.lower())
        if len(norm) > 25:
            seen_lines[norm] = seen_lines.get(norm, 0) + 1
    dups = [k for k, count in seen_lines.items() if count > 1]
    if dups:
        consistency_issues.append(
            ConsistencyIssue(
                severity="warning",
                title="Duplicate descriptions detected",
                evidence=dups[0][:100],
                explanation="Repeated lines reduce readability and waste space.",
            )
        )

    for label, variants in SKILL_ALIASES:
        matched_variants = [v for v in variants if re.search(v, text_lower)]
        if len(matched_variants) > 1:
            consistency_issues.append(
                ConsistencyIssue(
                    severity="info",
                    title=f"Inconsistent skill naming ({label})",
                    evidence="Both forms appear in resume.",
                    explanation="Use one consistent canonical name (e.g., JavaScript, React, PostgreSQL) throughout.",
                )
            )

    consistency_score = max(0, 100 - len(consistency_issues) * 15)
    consistency = ConsistencyResult(score=consistency_score, issues=consistency_issues)

    # 4. Career Readiness Index
    readiness_score = round(
        ats.overall_score * 0.4 + ach_score * 0.25 + completeness_score * 0.2 + consistency_score * 0.15
    )
    strengths: list[str] = []
    weaknesses: list[str] = []
    improvement_areas: list[str] = []

    if ats.overall_score >= 75:
        strengths.append(f"Strong ATS compatibility ({ats.overall_score}/100).")
    else:
        weaknesses.append(f"ATS compatibility is below target ({ats.overall_score}/100).")
        improvement_areas.extend(ats.suggestions[:2])

    if quantified_count >= 2:
        strengths.append(f"Demonstrates {quantified_count} quantified achievement(s).")
    else:
        weaknesses.append("Insufficient quantified achievements.")
        improvement_areas.append("Add measurable outcomes (%, scale, latency) to Experience and Projects.")

    if completeness_score >= 80:
        strengths.append("Comprehensive section coverage.")
    else:
        missing_sec = [s.section for s in sections if not s.detected]
        weaknesses.append(f"Missing sections: {', '.join(missing_sec[:3])}.")
        improvement_areas.append(f"Add missing sections: {', '.join(missing_sec[:3])}.")

    return ResumeIntelligenceResponse(
        file_name=file_name,
        ats=ats,
        career_readiness=CareerReadinessResult(
            score=readiness_score,
            explanation="Weighted from ATS compatibility (40%), Achievement Quality (25%), Completeness (20%), and Consistency (15%).",
            strengths=strengths,
            weaknesses=weaknesses,
            improvement_areas=improvement_areas,
        ),
        achievement_quality=achievement_quality,
        completeness=completeness,
        consistency=consistency,
    )
