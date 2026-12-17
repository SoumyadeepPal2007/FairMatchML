import re
from dataclasses import dataclass


@dataclass(frozen=True)
class ExtractedSkill:
    """Normalized skill with category, confidence, and matched evidence."""

    name: str
    category: str
    confidence: float
    evidence: str


# Curated, modular skill taxonomy: canonical_name -> (category, aliases/synonyms)
SKILL_TAXONOMY: dict[str, tuple[str, tuple[str, ...]]] = {
    # Programming Languages
    "Python": ("language", ("python", "py")),
    "JavaScript": ("language", ("javascript", "js", "ecmascript")),
    "TypeScript": ("language", ("typescript", "ts")),
    "Java": ("language", ("java",)),
    "C++": ("language", ("c++", "cpp")),
    "C#": ("language", ("c#", "csharp")),
    "Go": ("language", ("go", "golang")),
    "Rust": ("language", ("rust",)),
    "SQL": ("language", ("sql", "structured query language")),
    # Frameworks & Libraries
    "FastAPI": ("framework", ("fastapi",)),
    "Django": ("framework", ("django",)),
    "Flask": ("framework", ("flask",)),
    "React": ("framework", ("react", "reactjs", "react.js")),
    "Next.js": ("framework", ("next.js", "nextjs")),
    "Node.js": ("framework", ("node.js", "nodejs", "node")),
    "Express": ("framework", ("express", "expressjs", "express.js")),
    "PyTorch": ("framework", ("pytorch", "torch")),
    "TensorFlow": ("framework", ("tensorflow", "tf")),
    "scikit-learn": ("framework", ("scikit-learn", "sklearn")),
    "Pandas": ("framework", ("pandas",)),
    "NumPy": ("framework", ("numpy",)),
    # Databases
    "PostgreSQL": ("database", ("postgresql", "postgres", "psql")),
    "MySQL": ("database", ("mysql",)),
    "MongoDB": ("database", ("mongodb", "mongo")),
    "Redis": ("database", ("redis",)),
    "SQLite": ("database", ("sqlite",)),
    # Cloud & DevOps
    "AWS": ("cloud", ("aws", "amazon web services")),
    "GCP": ("cloud", ("gcp", "google cloud", "google cloud platform")),
    "Azure": ("cloud", ("azure", "microsoft azure")),
    "Docker": ("tool", ("docker",)),
    "Kubernetes": ("tool", ("kubernetes", "k8s")),
    "Git": ("tool", ("git", "github", "gitlab")),
    "CI/CD": ("concept", ("ci/cd", "cicd", "continuous integration")),
    "Linux": ("tool", ("linux", "ubuntu")),
    # ML & Technical Concepts
    "Machine Learning": ("concept", ("machine learning", "ml")),
    "Deep Learning": ("concept", ("deep learning", "dl")),
    "Natural Language Processing": ("concept", ("natural language processing", "nlp")),
    "REST API": ("concept", ("rest api", "restful", "rest")),
    "GraphQL": ("concept", ("graphql",)),
    "Microservices": ("concept", ("microservices",)),
    "Unit Testing": ("concept", ("unit testing", "pytest", "jest")),
    # Professional & Methodology Skills
    "Communication": ("soft_skill", ("communication skills", "written communication", "verbal communication")),
    "Agile": ("methodology", ("agile", "scrum", "agile methodology")),
}


def _compile_alias_pattern(alias: str) -> re.Pattern[str]:
    """Compile a word-boundary-safe regex for a skill alias."""
    escaped = re.escape(alias)
    return re.compile(rf"(?<![A-Za-z0-9_+#]){escaped}(?![A-Za-z0-9_+#])", re.IGNORECASE)


_COMPILED_PATTERNS: list[tuple[str, str, str, re.Pattern[str]]] = [
    (canonical, category, alias, _compile_alias_pattern(alias))
    for canonical, (category, aliases) in SKILL_TAXONOMY.items()
    for alias in aliases
]


def extract_skills(text: str) -> list[ExtractedSkill]:
    """Extract, normalize, and deduplicate skills from text."""
    if not text or not text.strip():
        return []

    found: dict[str, ExtractedSkill] = {}
    for canonical, category, alias, pattern in _COMPILED_PATTERNS:
        if canonical in found:
            continue
        match = pattern.search(text)
        if match:
            confidence = 1.0 if alias.lower() == canonical.lower() else 0.9
            found[canonical] = ExtractedSkill(
                name=canonical,
                category=category,
                confidence=confidence,
                evidence=match.group(0),
            )

    return sorted(found.values(), key=lambda s: s.name.lower())
