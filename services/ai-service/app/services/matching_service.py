
from typing import Any

import requests

from fastapi import HTTPException

from app.config import settings
from app.models.schemas import MatchingRecord
from app.services.semantic_search import semantic_search
from app.services.ranking_service import rank_candidates
from app.services.image_matcher import calculate_image_similarity


TIMEOUT = 20


def get_headers(api_key) -> dict:
    if api_key is None:
        raise RuntimeError("Required internal API key is not configured")

    return {
        "X-Internal-API-Key": api_key.get_secret_value()
    }


def fetch_candidates(record_type: str) -> list[dict[str, Any]]:
    """
    LOST query -> retrieve FOUND reports.
    FOUND query -> retrieve LOST complaints.
    """

    if record_type == "LOST":
        base_url = settings.report_service_url
        api_key = settings.ai_report_api_key

    elif record_type == "FOUND":
        base_url = settings.complaint_service_url
        api_key = settings.ai_complaint_api_key

    else:
        raise ValueError("Invalid record type")

    url = f"{base_url.rstrip('/')}/internal/matching/candidates"

    try:
        response = requests.get(
            url,
            headers=get_headers(api_key),
            timeout=TIMEOUT
        )

        response.raise_for_status()

        data = response.json()

        return data.get("candidates", [])

    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Unable to retrieve opposite records: {exc}"
        )


def send_notification(
    recipient: str,
    report_id: str,
    complaint_id: str,
    message: str
):
    payload = {
        "recipient": recipient,
        "type": "MATCH_FOUND",
        "title": "Potential Item Match Found",
        "message": message,
        "relatedReport": report_id,
        "relatedComplaint": complaint_id
    }

    try:
        response = requests.post(
            settings.notification_service_url,
            json=payload,
            headers=get_headers(settings.ai_notification_api_key),
            timeout=TIMEOUT
        )

        response.raise_for_status()

    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Notification delivery failed: {exc}"
        )


def update_record_status(
    base_url: str,
    api_key,
    record_id: str
):
    url = f"{base_url.rstrip('/')}/{record_id}/ai-match"

    try:
        response = requests.patch(
            url,
            json={"status": "in_progress"},
            headers=get_headers(api_key),
            timeout=TIMEOUT
        )

        response.raise_for_status()

    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Unable to update matched record status: {exc}"
        )


def process_matching(query: MatchingRecord) -> dict:
    """
    Find the highest-scoring opposite record,
    notify both owners and update both statuses.
    """

    query_data = query.model_dump(mode="json")

    query_type = query_data["record_type"]

    candidates = fetch_candidates(query_type)

    # Only opposite record types are valid.
    opposite_type = "FOUND" if query_type == "LOST" else "LOST"

    candidates = [
        candidate
        for candidate in candidates
        if candidate.get("record_type") == opposite_type
        and candidate.get("record_id") != query.record_id
    ]

    if not candidates:
        return {
            "success": True,
            "matched": False,
            "message": "No eligible opposite records found."
        }

    # Calculate semantic similarity using stored MiniLM vectors.
    candidates = semantic_search(
        query_embedding=query.embedding_text,
        candidates=candidates,
        top_k=len(candidates)
    )

    # Calculate CLIP similarity when both records have image vectors.
    for candidate in candidates:

        candidate["image_score"] = None

        query_image = query.embedding_image
        candidate_image = candidate.get("embedding_image")

        if query_image and candidate_image:
            try:
                similarity = calculate_image_similarity(
                    query_image,
                    candidate_image
                )

                candidate["image_score"] = max(
                    0.0,
                    min(float(similarity), 1.0)
                )

            except (ValueError, TypeError):
                candidate["image_score"] = None

    # Rank all candidates using the existing ranking algorithm.
    ranked = rank_candidates(
        query_item=query_data,
        candidates=candidates
    )

    if not ranked:
        return {
            "success": True,
            "matched": False,
            "message": "No candidates had usable matching signals."
        }

    best_match = ranked[0]

    best_score = best_match["ranking"]["final_score"]

    if best_score < settings.match_threshold:
        return {
            "success": True,
            "matched": False,
            "message": "No candidate passed the match threshold.",
            "best_score": best_score
        }

    # Resolve the report and complaint IDs and owners.
    if query_type == "LOST":
        complaint_id = query.record_id
        complaint_owner = query.user_id

        report_id = best_match["record_id"]
        report_owner = best_match["user_id"]

    else:
        report_id = query.record_id
        report_owner = query.user_id

        complaint_id = best_match["record_id"]
        complaint_owner = best_match["user_id"]

    # Notify both owners.
    send_notification(
        recipient=report_owner,
        report_id=report_id,
        complaint_id=complaint_id,
        message="A found report may match your lost item. An administrator will review it."
    )

    send_notification(
        recipient=complaint_owner,
        report_id=report_id,
        complaint_id=complaint_id,
        message="A lost-item complaint may match your found item. An administrator will review it."
    )

    # Update both records to in_progress.
    update_record_status(
        base_url=settings.report_service_url,
        api_key=settings.ai_report_api_key,
        record_id=report_id
    )

    update_record_status(
        base_url=settings.complaint_service_url,
        api_key=settings.ai_complaint_api_key,
        record_id=complaint_id
    )

    # Do not return private embeddings.
    return {
        "success": True,
        "matched": True,
        "message": "Highest-scoring match found. Both owners notified.",
        "match": {
            "report_id": report_id,
            "complaint_id": complaint_id,
            "report_owner": report_owner,
            "complaint_owner": complaint_owner,
            "final_score": best_score,
            "component_scores": best_match["ranking"]
        }
    }
