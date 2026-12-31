
from enum import Enum
from datetime import date, datetime

from pydantic import BaseModel, Field


class EmbeddingRequest(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1, max_length=2000)


class ImageEmbeddingRequest(BaseModel):
    image_url: str = Field(min_length=1)


class EmbeddingResponse(BaseModel):
    success: bool
    model: str
    embedding_version: str
    embedding: list[float]


class RecordType(str, Enum):
    LOST = "LOST"
    FOUND = "FOUND"


class MatchingRecord(BaseModel):
    record_id: str
    user_id: str

    record_type: RecordType

    title: str
    description: str
    category: str
    location: str

    item_date: date | datetime | str | None = None

    embedding_text: list[float] | None = None
    embedding_image: list[float] | None = None


class MatchingRequest(BaseModel):
    query_record: MatchingRecord
