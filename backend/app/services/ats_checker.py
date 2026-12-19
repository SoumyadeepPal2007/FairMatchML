import re
from app.schemas.ats import ATSCategoryScore, ATSCheckResponse, ATSFinding

REQUIRED_SECTIONS = {
    "Experience": (r"\b(experience|employment|work history|career history)\b",),
    "Education": (r"\b(education|academic|university|college|bachelor|master|b\.tech|m\.tech)\b",),
    "Skills": (r"\b(skills|technical skills|core competencies|technologies|tech stack)\b",),
    "Summary": (r"\b(summary|profile|objective|about me)\b",),
}

WEAK_VERBS = (
    "helped",
    "worked on",
    "responsible for",
    "assisted",
    "handled",
    "did",
    "made",
    "tried",
    "tasked with",
    "involved in",
)

STRONG_VERBS = (
    "architected",
    "built",
    "created",
    "delivered",
    "designed",
    "developed",
    "engineered",
    "implemented",
    "improved",
    "launched",
    "led",
    "optimized",
    "reduced",
    "scaled",
    "spearheaded",
)

BUZZWORDS = (
    "synergy",
    "go-getter",
    "hardworking",
    "team player",
    "detail-oriented",
    "results-driven",
    "think outside the box",
    "self-starter",
    "guru",
    "ninja",
    "rockstar",
    "dynamic",
    "passionate",
)

COMMON_MISSPELLINGS = {
    "recieve": "receive",
    "seperate": "separate",
    "occured": "occurred",
    "definately": "definitely",
    "managment": "management",
    "enviroment": "environment",
    "experiance": "experience",
    "responsibilites": "responsibilities",
    "acheivement": "achievement",
    "developement": "development",
    "collabration": "collaboration",
    "sucessful": "successful",
    "teh": "the",
    "langauge": "language",
    "knowlege": "knowledge",
}

STOPWORDS = {
    "and", "the", "for", "with", "that", "this", "from", "your", "will", "have",
    "are", "you", "our", "all", "can", "not", "but", "into", "more", "than",
    "such", "their", "they", "what", "when", "where", "which", "who", "work",
    "role", "team", "years", "year", "experience", "required", "preferred",
    "using", "able", "strong", "good", "must", "should", "about", "across",
}


def _extract_jd_keywords(job_description: str) -> list[str]:
    tokens = re.findall(r"[A-Za-z][A-Za-z0-9+#.\-]{1,}", job_description.lower())
    seen: set[str] = set()
    keywords: list[str] = []
    for tok in tokens:
        clean = tok.strip(".,-")
        if len(clean) < 3 or clean in STOPWORDS or clean in seen:
            continue
        seen.add(clean)
        keywords.append(clean)
        if len(keywords) >= 25:
            break
    return keywords


def evaluate_ats(
    file_name: str,
    resume_text: str,
    job_description: str | None = None,
) -> ATSCheckResponse:
    """Run deterministic, rule-based ATS checks on extracted resume text."""
    text_lower = resume_text.lower()
    words = re.findall(r"\b\w+\b", resume_text)
    word_count = len(words)
    findings: list[ATSFinding] = []
    suggestions: list[str] = []

    # 1. Contact Information (15 pts)
    has_email = bool(re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", resume_text))
    has_phone = bool(re.search(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}", resume_text))
    has_link = bool(re.search(r"(linkedin\.com|github\.com|https?://)", text_lower))

    contact_score = (6 if has_email else 0) + (5 if has_phone else 0) + (4 if has_link else 0)
    contact_missing = []
    if not has_email:
        contact_missing.append("email address")
        findings.append(ATSFinding(category="Contact", severity="critical", title="Missing email address", detail="ATS parsers rely on a standard email address to identify candidates."))
    if not has_phone:
        contact_missing.append("phone number")
        findings.append(ATSFinding(category="Contact", severity="warning", title="Missing phone number", detail="Include a standard phone number in the header."))
    if not has_link:
        contact_missing.append("LinkedIn or GitHub URL")
        findings.append(ATSFinding(category="Contact", severity="info", title="No portfolio/LinkedIn link detected", detail="Adding a LinkedIn or GitHub URL strengthens recruiter verification."))

    contact_expl = (
        "All primary contact details (email, phone, profile link) were detected."
        if not contact_missing
        else f"Deducted points for missing: {', '.join(contact_missing)}."
    )
    if contact_missing:
        suggestions.append(f"Add your {', '.join(contact_missing)} at the top of your resume.")

    # 2. Section Structure (20 pts)
    missing_sections: list[str] = []
    for section_name, patterns in REQUIRED_SECTIONS.items():
        if not any(re.search(p, text_lower) for p in patterns):
            missing_sections.append(section_name)
            findings.append(
                ATSFinding(
                    category="Sections",
                    severity="critical" if section_name in ("Experience", "Skills") else "warning",
                    title=f"Missing '{section_name}' section",
                    detail=f"Standard ATS parsers expect a clearly labeled {section_name} heading.",
                )
            )
    section_score = max(0, 20 - len(missing_sections) * 5)
    section_expl = (
        "All core ATS sections (Summary, Experience, Education, Skills) are present."
        if not missing_sections
        else f"Missing {len(missing_sections)} standard section(s): {', '.join(missing_sections)}."
    )
    if missing_sections:
        suggestions.append(f"Add clear headings for: {', '.join(missing_sections)}.")

    # 3. Formatting & Readability (20 pts)
    formatting_issues: list[str] = []
    if word_count < 150:
        formatting_issues.append(f"Resume is too short ({word_count} words; aim for 300–800 words).")
    elif word_count > 1200:
        formatting_issues.append(f"Resume is lengthy ({word_count} words; concise 300–800 word resumes parse better).")

    bullet_count = len(re.findall(r"(?m)^\s*[•\-\*]\s+", resume_text))
    if bullet_count < 3:
        formatting_issues.append("Few or no bullet points detected; use standard bullet lists for achievements.")

    pipe_count = resume_text.count("|")
    if pipe_count > 12:
        formatting_issues.append("Heavy table/column separators ('|') detected; multi-column tables can confuse ATS parsers.")

    formatting_score = max(0, 20 - len(formatting_issues) * 6)
    for issue in formatting_issues:
        findings.append(ATSFinding(category="Formatting", severity="warning", title="Formatting issue", detail=issue))
    formatting_expl = (
        f"Clean structure with {word_count} words and {bullet_count} bullet points."
        if not formatting_issues
        else f"Deducted points for {len(formatting_issues)} formatting issue(s) across length, bullets, or table separators."
    )
    if formatting_issues:
        suggestions.append("Use single-column layout with standard bullet points and keep length between 300 and 800 words.")

    # 4. Action Verbs, Buzzwords & Spelling (20 pts)
    found_weak = sorted({v for v in WEAK_VERBS if re.search(rf"\b{re.escape(v)}\b", text_lower)})
    found_strong = sorted({v for v in STRONG_VERBS if re.search(rf"\b{re.escape(v)}\b", text_lower)})
    found_buzzwords = sorted({b for b in BUZZWORDS if re.search(rf"\b{re.escape(b)}\b", text_lower)})
    spelling_issues = sorted(
        {f"{wrong} -> {right}" for wrong, right in COMMON_MISSPELLINGS.items() if re.search(rf"\b{wrong}\b", text_lower)}
    )

    if found_weak:
        findings.append(ATSFinding(category="Language", severity="warning", title="Weak action verbs detected", detail=f"Replace passive phrases ({', '.join(found_weak[:5])}) with strong impact verbs."))
        suggestions.append(f"Replace weak verbs ({', '.join(found_weak[:4])}) with strong verbs like Built, Designed, Optimized, or Led.")
    if found_buzzwords:
        findings.append(ATSFinding(category="Language", severity="info", title="Generic buzzwords detected", detail=f"Avoid subjective clichés ({', '.join(found_buzzwords[:5])}); show measurable outcomes instead."))
    if spelling_issues:
        findings.append(ATSFinding(category="Spelling", severity="critical", title="Possible spelling errors", detail=f"Detected: {', '.join(spelling_issues)}."))
        suggestions.append(f"Fix spelling issues: {', '.join(spelling_issues)}.")

    lang_deduction = min(20, len(found_weak) * 2 + len(found_buzzwords) * 2 + len(spelling_issues) * 4)
    lang_bonus = 2 if len(found_strong) >= 3 and lang_deduction > 0 else 0
    language_score = max(0, min(20, 20 - lang_deduction + lang_bonus))
    language_expl = (
        f"Strong action-oriented phrasing ({len(found_strong)} strong verbs) with no detected buzzwords or spelling errors."
        if lang_deduction == 0
        else f"Found {len(found_weak)} weak verb(s), {len(found_buzzwords)} buzzword(s), and {len(spelling_issues)} spelling issue(s)."
    )

    # 5. Keyword & Job Description Alignment (25 pts)
    jd_clean = (job_description or "").strip()
    has_jd = bool(jd_clean)
    matched_keywords: list[str] = []
    missing_keywords: list[str] = []

    if has_jd:
        jd_keywords = _extract_jd_keywords(jd_clean)
        for kw in jd_keywords:
            if re.search(rf"\b{re.escape(kw)}\b", text_lower):
                matched_keywords.append(kw)
            else:
                missing_keywords.append(kw)
        ratio = (len(matched_keywords) / len(jd_keywords)) if jd_keywords else 0.0
        keyword_score = round(ratio * 25)
        keyword_expl = f"Matched {len(matched_keywords)} of {len(jd_keywords)} extracted job-description keywords ({round(ratio * 100)}%)."
        if missing_keywords:
            findings.append(
                ATSFinding(
                    category="Keywords",
                    severity="warning" if ratio < 0.6 else "info",
                    title="Missing job-description keywords",
                    detail=f"Consider incorporating relevant terms: {', '.join(missing_keywords[:8])}.",
                )
            )
            suggestions.append(f"Incorporate missing job keywords naturally: {', '.join(missing_keywords[:6])}.")
    else:
        metrics_count = len(re.findall(r"\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:years?|yrs?|users?|clients?|projects?)\b", text_lower))
        keyword_score = min(25, 10 + metrics_count * 3 + min(6, len(found_strong) * 2))
        keyword_expl = f"General ATS check (no job description provided): detected {metrics_count} quantified metric(s) and {len(found_strong)} strong action verbs."
        if metrics_count < 2:
            suggestions.append("Add quantified achievements (e.g., percentages, revenue, latency, or user counts) to boost ATS ranking.")

    category_scores = [
        ATSCategoryScore(category="Contact Information", score=contact_score, max_score=15, percentage=round(contact_score / 15 * 100, 1), explanation=contact_expl),
        ATSCategoryScore(category="Section Structure", score=section_score, max_score=20, percentage=round(section_score / 20 * 100, 1), explanation=section_expl),
        ATSCategoryScore(category="Formatting & Readability", score=formatting_score, max_score=20, percentage=round(formatting_score / 20 * 100, 1), explanation=formatting_expl),
        ATSCategoryScore(category="Language & Spelling", score=language_score, max_score=20, percentage=round(language_score / 20 * 100, 1), explanation=language_expl),
        ATSCategoryScore(category="Keyword Alignment", score=keyword_score, max_score=25, percentage=round(keyword_score / 25 * 100, 1), explanation=keyword_expl),
    ]

    overall_score = sum(c.score for c in category_scores)

    return ATSCheckResponse(
        file_name=file_name,
        overall_score=overall_score,
        word_count=word_count,
        has_job_description=has_jd,
        category_scores=category_scores,
        findings=findings,
        matched_keywords=matched_keywords,
        missing_keywords=missing_keywords,
        weak_action_verbs=found_weak,
        buzzwords=found_buzzwords,
        spelling_issues=spelling_issues,
        formatting_issues=formatting_issues,
        missing_sections=missing_sections,
        suggestions=suggestions,
    )


TECH_PATTERNS = (
    "python", "java", "javascript", "typescript", "react", "next.js", "node.js",
    "fastapi", "django", "flask", "spring", "postgresql", "mysql", "mongodb",
    "redis", "docker", "kubernetes", "aws", "gcp", "azure", "git", "linux",
    "tensorflow", "pytorch", "scikit-learn", "sql", "graphql", "tailwind",
)


def analyze_project_experience(
    project_text: str,
    experience_text: str,
    job_description: str | None = None,
) -> "ProjectExperienceResponse":
    """Inspect user-provided project and experience descriptions for tech stack, metrics, and clarity."""
    from app.schemas.ats import (
        BeforeAfterSuggestion,
        ProjectExperienceFinding,
        ProjectExperienceResponse,
    )

    combined = f"{project_text}\n{experience_text}".strip()
    text_lower = combined.lower()

    technologies_found = sorted(
        {t for t in TECH_PATTERNS if re.search(rf"\b{re.escape(t)}\b", text_lower)}
    )
    metrics_found = len(
        re.findall(r"\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:users?|clients?|requests?|ms|x|projects?)\b", text_lower)
    )
    weak_verbs_found = sorted(
        {v for v in WEAK_VERBS if re.search(rf"\b{re.escape(v)}\b", text_lower)}
    )
    strong_verbs_found = sorted(
        {v for v in STRONG_VERBS if re.search(rf"\b{re.escape(v)}\b", text_lower)}
    )

    jd_matched: list[str] = []
    jd_missing: list[str] = []
    if job_description and job_description.strip():
        for kw in _extract_jd_keywords(job_description.strip()):
            if re.search(rf"\b{re.escape(kw)}\b", text_lower):
                jd_matched.append(kw)
            else:
                jd_missing.append(kw)

    strengths: list[str] = []
    findings: list[ProjectExperienceFinding] = []
    suggestions: list[str] = []
    improved_samples: list[BeforeAfterSuggestion] = []

    if len(technologies_found) >= 3:
        strengths.append(f"Names {len(technologies_found)} specific technologies ({', '.join(technologies_found[:5])}).")
    else:
        findings.append(
            ProjectExperienceFinding(
                section="General",
                severity="warning",
                title="Insufficient technical skill evidence",
                explanation=f"Only {len(technologies_found)} specific technology name(s) were detected.",
            )
        )
        suggestions.append("Explicitly name the languages, frameworks, and databases used in each project or role.")

    if metrics_found >= 2:
        strengths.append(f"Includes {metrics_found} quantified outcome(s).")
    else:
        findings.append(
            ProjectExperienceFinding(
                section="General",
                severity="warning",
                title="Missing measurable achievements",
                explanation=f"Detected {metrics_found} quantified metric(s). Numbers (%, latency, users) strengthen credibility.",
            )
        )
        suggestions.append("Add measurable outcomes (e.g., latency reduction, user count, or throughput).")

    if strong_verbs_found:
        strengths.append(f"Uses strong action verbs ({', '.join(strong_verbs_found[:4])}).")

    if weak_verbs_found:
        findings.append(
            ProjectExperienceFinding(
                section="General",
                severity="info",
                title="Weak or passive descriptions",
                explanation=f"Found passive phrases ({', '.join(weak_verbs_found[:5])}).",
            )
        )
        suggestions.append(f"Replace passive phrases ({', '.join(weak_verbs_found[:3])}) with strong ownership verbs like Built, Designed, or Optimized.")

    if not project_text.strip():
        findings.append(
            ProjectExperienceFinding(
                section="Projects",
                severity="info",
                title="No project description provided",
                explanation="Adding project details helps demonstrate hands-on implementation.",
            )
        )

    if not experience_text.strip():
        findings.append(
            ProjectExperienceFinding(
                section="Experience",
                severity="info",
                title="No work experience provided",
                explanation="Adding role responsibilities and outcomes improves recruiter clarity.",
            )
        )

    if jd_missing:
        suggestions.append(f"Consider highlighting relevant target keywords if applicable: {', '.join(jd_missing[:6])}.")

    # Build copyable before/after suggestions strictly from lines containing weak verbs
    for line in [ln.strip() for ln in combined.split("\n") if ln.strip()]:
        low = line.lower()
        for wv in weak_verbs_found:
            if re.search(rf"\b{re.escape(wv)}\b", low):
                improved = re.sub(rf"\b{re.escape(wv)}\b", "Built and optimized", line, count=1, flags=re.IGNORECASE)
                improved_samples.append(BeforeAfterSuggestion(before=line, after=improved))
                break
        if len(improved_samples) >= 3:
            break

    return ProjectExperienceResponse(
        technologies_found=technologies_found,
        metrics_found=metrics_found,
        weak_verbs_found=weak_verbs_found,
        jd_matched_keywords=jd_matched,
        jd_missing_keywords=jd_missing,
        strengths=strengths,
        findings=findings,
        suggestions=suggestions,
        improved_samples=improved_samples,
    )
