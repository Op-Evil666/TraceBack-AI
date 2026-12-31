
import secrets

from fastapi import HTTPException, Security
from fastapi.security import APIKeyHeader

from app.config import settings


api_key_header = APIKeyHeader(
    name="X-Internal-API-Key",
    auto_error=False,
)


def verify_internal_caller(
    api_key: str | None = Security(api_key_header),
):
    allowed_keys = [
        settings.ai_report_api_key,
        settings.ai_complaint_api_key,
    ]

    if not api_key:
        raise HTTPException(
            status_code=401,
            detail="Missing internal API key",
        )

    valid = any(
        key is not None
        and secrets.compare_digest(
            api_key,
            key.get_secret_value(),
        )
        for key in allowed_keys
    )

    if not valid:
        raise HTTPException(
            status_code=403,
            detail="Invalid internal API key",
        )

    return True
