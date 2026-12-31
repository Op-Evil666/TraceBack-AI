
from app.services.matching_service import find_best_match


complaint = {
    "title": "Lost black leather wallet",
    "description": "I lost my wallet near the college library.",
    "category": "Wallet",
    "location": "College library",
    "lostDate": "2026-11-10T00:00:00.000Z"
}

reports = [
    {
        "id": "R1",
        "title": "Found dark wallet",
        "description": "Found a men's wallet near the university reading room.",
        "category": "Wallet",
        "location": "College library",
        "dateFound": "2026-11-12T00:00:00.000Z"
    },
    {
        "id": "R3",
        "title": "Black purse discovered",
        "description": "A black leather purse was found near the college entrance.",
        "category": "Wallet",
        "location": "College entrance",
        "dateFound": "2026-11-11T00:00:00.000Z"
    },
    {
        "id": "R2",
        "title": "Found silver bottle",
        "description": "Found a metal bottle near the football ground.",
        "category": "Bottle",
        "location": "Football ground",
        "dateFound": "2026-11-12T00:00:00.000Z"
    }
]

result = find_best_match(
    query_item=complaint,
    candidates=reports,
    query_type="complaint",
)

if result:
    print("MATCH FOUND")
    print("Candidate:", result["candidate"]["id"])
    print("Score:", result["score"])
else:
    print("No qualifying match found.")
