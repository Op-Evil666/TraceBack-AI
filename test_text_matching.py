from app.ai.text_matcher import calculate_similarity

lost_description = "I lost my black Samsung phone near the park"

found_description = "Someone found a dark Samsung mobile close to the park"

unrelated_description = "A red bicycle was found near the railway station"

score1 = calculate_similarity(
    lost_description,
    found_description
)

score2 = calculate_similarity(
    lost_description,
    unrelated_description
)

print("Lost vs Found similarity:", round(score1, 4))
print("Lost vs Unrelated similarity:", round(score2, 4))