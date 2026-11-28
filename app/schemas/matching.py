
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class ReportType(str, Enum):
    LOST = "LOST"
    FOUND = "FOUND"


class SimilarityLevel(str, Enum):
    HIGH = "HIGH"
    POTENTIAL = "POTENTIAL"
    WEAK = "WEAK"


class ReportInput(BaseModel):
    report_id: str
    report_type: ReportType

    description: str = Field(min_length=3)

    category: str
    subcategory: Optional[str] = None

    color: Optional[str] = None
    brand: Optional[str] = None
    distinguishing_features: Optional[str] = None

    latitude: Optional[float] = None
    longitude: Optional[float] = None

    report_date: Optional[str] = None

    image_urls: list[str] = Field(default_factory=list)


class MatchingRequest(BaseModel):
    query_report: ReportInput
    candidates: list[ReportInput]


class ComponentScores(BaseModel):
    text: Optional[float] = Field(default=None, ge=0, le=1)
    image: Optional[float] = Field(default=None, ge=0, le=1)
    category: Optional[float] = Field(default=None, ge=0, le=1)
    location: Optional[float] = Field(default=None, ge=0, le=1)
    date: Optional[float] = Field(default=None, ge=0, le=1)


class MatchResult(BaseModel):
    report_id: str

    final_score: float = Field(ge=0, le=1)

    similarity_level: SimilarityLevel

    component_scores: ComponentScores

    available_signals: list[str]

    reasons: list[str]


class MatchingResponse(BaseModel):
    query_report_id: str

    matches: list[MatchResult]

    model_version: str
