from app.ai.hybrid_matcher import calculate_hybrid_score
scores = {
    "text": 0.80,
    "image": 0.90,
    "category": 1.00,
    "location": 0.70,
    "date": 0.80
}
final_score = calculate_hybrid_score(scores)
print("Hybrid Matching Score:", final_score)
print("Percentage:", final_score * 100)
