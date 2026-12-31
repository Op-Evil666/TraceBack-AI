
from fastapi import APIRouter, Depends

from app.utils.auth import verify_internal_caller
from app.models.schemas import MatchingRequest
from app.services.matching_service import process_matching


router = APIRouter(
    prefix="/internal/matching",
    tags=["Internal Matching"]
)


@router.post(
    "",
    dependencies=[Depends(verify_internal_caller)]
)
def match_record(payload: MatchingRequest):

    return process_matching(payload.query_record)
