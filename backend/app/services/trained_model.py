
import logging
import sys
from pathlib import Path
from functools import lru_cache

_PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

logger = logging.getLogger(__name__)

MODEL_PATH = (
    _PROJECT_ROOT
    / "ml"
    / "models"
    / "fairmatchml_distilbert"
)

LABELS = {
    0: "No Fit",
    1: "Potential Fit",
    2: "Good Fit",
}


@lru_cache(maxsize=1)
def load_model():
    """Load the trained DistilBERT model and tokenizer once (lazy-imported)."""
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Trained model directory not found: {MODEL_PATH}"
        )

    tokenizer = AutoTokenizer.from_pretrained(
        str(MODEL_PATH),
        local_files_only=True,
    )

    model = AutoModelForSequenceClassification.from_pretrained(
        str(MODEL_PATH),
        local_files_only=True,
    )

    model.eval()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)

    logger.info("FairMatchML DistilBERT model loaded from %s on %s", MODEL_PATH, device)

    return tokenizer, model, device


def predict_match(resume_text: str, job_text: str) -> dict:
    """Predict resume-job compatibility using trained DistilBERT."""
    import torch
    from ml.preprocessing.text_cleaner import clean_match_inputs

    cleaned_resume, cleaned_job = clean_match_inputs(resume_text, job_text)
    tokenizer, model, device = load_model()

    encoded = tokenizer(
        cleaned_resume,
        cleaned_job,
        truncation=True,
        padding="max_length",
        max_length=512,
        return_tensors="pt",
    )

    encoded = {
        key: value.to(device)
        for key, value in encoded.items()
    }

    with torch.inference_mode():
        outputs = model(**encoded)
        probabilities = torch.softmax(outputs.logits, dim=-1)[0]

    predicted_class = int(torch.argmax(probabilities).item())

    return {
        "predicted_class": predicted_class,
        "predicted_label": LABELS[predicted_class],
        "confidence": round(float(probabilities[predicted_class]), 4),
        "probabilities": {
            LABELS[i]: round(float(probabilities[i]), 4)
            for i in range(3)
        },
    }
