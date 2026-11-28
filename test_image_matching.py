
from app.ai.image_matcher import calculate_image_similarity

image1 = "test_images/image1.jpg"
image2 = "test_images/image2.jpg"

score = calculate_image_similarity(image1, image2)

print("Image similarity:", round(score, 4))
