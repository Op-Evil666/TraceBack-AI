
from app.ai.metadata_matcher import (
    calculate_category_similarity,
    calculate_location_similarity,
    calculate_date_similarity
)

category_score = calculate_category_similarity(
    "Electronics",
    "Electronics"
)

location_score = calculate_location_similarity(
    17.3850, 78.4867,
    17.3900, 78.4900
)

date_score = calculate_date_similarity(
    "2026-11-10",
    "2026-11-12"
)

print("Category Score:", category_score)
print("Location Score:", location_score)
print("Date Score:", date_score)
