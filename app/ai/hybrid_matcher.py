
from app.ai.text_matcher import rank_text_matches
from app.ai.image_matcher import calculate_image_similarity
from app.ai.metadata_matcher import (
    calculate_category_similarity,
    calculate_location_similarity,
    calculate_date_similarity
)

WEIGHTS = {
    "text": 0.35,
    "image": 0.30,
    "category": 0.15,
    "location": 0.10,
    "date": 0.10
}


def calculate_hybrid_score(component_scores):

    weighted_score = 0
    available_weight = 0

    for component, weight in WEIGHTS.items():

        score = component_scores.get(component)

        if score is not None:
            weighted_score += score * weight
            available_weight += weight

    if available_weight == 0:
        return 0.0

    return round(weighted_score / available_weight, 4)


def match_reports(query_report, candidate):

    component_scores = {}

    text_score = rank_text_matches(
        query_report.description,
        [candidate.description]
    )[0]

    component_scores["text"] = text_score

    image_score = None

    if query_report.image_urls and candidate.image_urls:

        try:
            image_score = calculate_image_similarity(
                query_report.image_urls[0],
                candidate.image_urls[0]
            )
        except Exception:
            image_score = None

    component_scores["image"] = image_score

    component_scores["category"] = calculate_category_similarity(
        query_report.category,
        candidate.category
    )

    component_scores["location"] = calculate_location_similarity(
        query_report.latitude,
        query_report.longitude,
        candidate.latitude,
        candidate.longitude
    )

    component_scores["date"] = calculate_date_similarity(
        query_report.report_date,
        candidate.report_date
    )

    final_score = calculate_hybrid_score(component_scores)

    return {
        "final_score": final_score,
        "component_scores": component_scores
    }
