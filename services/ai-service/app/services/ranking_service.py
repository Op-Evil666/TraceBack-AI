
from datetime import date, datetime
from math import exp
from typing import Any

from rapidfuzz import fuzz


# Initial weights. These are tunable, not probabilities.
WEIGHTS = {
    "semantic": 0.30,
    "image": 0.25,
    "category": 0.20,
    "location": 0.15,
    "date": 0.10,
}

DATE_DECAY_DAYS = 30


def normalize_text(value: str) -> str:
    return " ".join(value.lower().strip().split())


def calculate_text_similarity(value1: str, value2: str) -> float:
    if not value1 or not value2:
        return 0.0

    return fuzz.token_set_ratio(
        normalize_text(value1),
        normalize_text(value2)
    ) / 100.0


def parse_date(value: Any) -> date | None:
    if not value:
        return None

    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        return datetime.fromisoformat(
            value.replace("Z", "+00:00")
        ).date()

    return None


def calculate_date_similarity(
    lost_date: Any,
    found_date: Any
) -> float | None:

    lost = parse_date(lost_date)
    found = parse_date(found_date)

    if lost is None or found is None:
        return None

    difference = (found - lost).days

    if difference < 0:
        return 0.0

    return exp(-difference / DATE_DECAY_DAYS)


def rank_candidates(
    query_item: dict[str, Any],
    candidates: list[dict[str, Any]],
) -> list[dict[str, Any]]:

    ranked_results = []

    for candidate in candidates:

        scores = {}

        # Text similarity
        semantic = candidate.get("semantic_score")
        if semantic is not None:
            scores["semantic"] = max(0.0, min(float(semantic), 1.0))

        # CLIP image similarity
        image = candidate.get("image_score")
        if image is not None:
            scores["image"] = max(0.0, min(float(image), 1.0))

        # Category similarity
        category = calculate_text_similarity(
            query_item.get("category", ""),
            candidate.get("category", "")
        )

        if query_item.get("category") and candidate.get("category"):
            scores["category"] = category

        # Location similarity
        if query_item.get("location") and candidate.get("location"):
            scores["location"] = calculate_text_similarity(
                query_item["location"],
                candidate["location"]
            )

        # Date similarity
        query_type = query_item.get("record_type")
        candidate_type = candidate.get("record_type")

        if query_type == "LOST" and candidate_type == "FOUND":
            lost_date = query_item.get("item_date")
            found_date = candidate.get("item_date")

        elif query_type == "FOUND" and candidate_type == "LOST":
            lost_date = candidate.get("item_date")
            found_date = query_item.get("item_date")

        else:
            continue

        date_score = calculate_date_similarity(
            lost_date,
            found_date
        )

        if date_score is not None:
            scores["date"] = date_score

        # Redistribute weights across available signals.
        available_weight = sum(
            WEIGHTS[name] for name in scores
        )

        if available_weight == 0:
            continue

        final_score = sum(
            score * WEIGHTS[name]
            for name, score in scores.items()
        ) / available_weight

        result = candidate.copy()

        result["ranking"] = {
            **{
                f"{name}_score": round(score, 4)
                for name, score in scores.items()
            },
            "final_score": round(final_score, 4)
        }

        ranked_results.append(result)

    ranked_results.sort(
        key=lambda item: item["ranking"]["final_score"],
        reverse=True
    )

    return ranked_results
