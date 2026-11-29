
from fastapi import APIRouter

from app.schemas.matching import (
    MatchingRequest,
    MatchingResponse,
    MatchResult,
    ComponentScores,
    SimilarityLevel
)

from app.ai.hybrid_matcher import match_reports


router = APIRouter(prefix="/internal", tags=["Internal"])


@router.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "TraceBack AI Matching Service",
        "message": "AI service is running successfully"
    }


@router.post("/matches/rank", response_model=MatchingResponse)
def rank_matches(request: MatchingRequest):

    query_report = request.query_report

    candidates = [
        candidate
        for candidate in request.candidates
        if candidate.report_type != query_report.report_type
    ]

    results = []

    for candidate in candidates:

        match_result = match_reports(
            query_report,
            candidate
        )

        score = match_result["final_score"]
        component_scores = match_result["component_scores"]

        if score >= 0.80:
            level = SimilarityLevel.HIGH

        elif score >= 0.60:
            level = SimilarityLevel.POTENTIAL

        elif score >= 0.40:
            level = SimilarityLevel.WEAK

        else:
            continue

        available_signals = [
            name
            for name, value in component_scores.items()
            if value is not None
        ]

        reasons = [
            f"{name.capitalize()} similarity: {value}"
            for name, value in component_scores.items()
            if value is not None
        ]

        results.append(
            MatchResult(
                report_id=candidate.report_id,
                final_score=score,
                similarity_level=level,
                component_scores=ComponentScores(
                    **component_scores
                ),
                available_signals=available_signals,
                reasons=reasons
            )
        )

    results.sort(
        key=lambda result: result.final_score,
        reverse=True
    )

    return MatchingResponse(
        query_report_id=query_report.report_id,
        matches=results,
        model_version="all-MiniLM-L6-v2 + CLIP"
    )
