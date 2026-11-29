
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor
import requests
from io import BytesIO

MODEL_NAME = "openai/clip-vit-base-patch32"

processor = CLIPProcessor.from_pretrained(MODEL_NAME)
model = CLIPModel.from_pretrained(MODEL_NAME)

model.eval()

def load_image(image_source):

    if image_source.startswith("http"):
        response = requests.get(image_source, timeout=15)
        response.raise_for_status()
        image = Image.open(BytesIO(response.content))
    else:
        image = Image.open(image_source)

    return image.convert("RGB")




def get_image_embedding(image_url):

    image = load_image(image_url)

    inputs = processor(
        images=image,
        return_tensors="pt"
    )

    with torch.no_grad():

        outputs = model.vision_model(
            pixel_values=inputs["pixel_values"]
        )

        image_features = model.visual_projection(
            outputs.pooler_output
        )

        image_features = image_features / image_features.norm(
            dim=-1,
            keepdim=True
        )

    return image_features

def calculate_image_similarity(image_url1, image_url2):

    embedding1 = get_image_embedding(image_url1)
    embedding2 = get_image_embedding(image_url2)

    similarity = torch.nn.functional.cosine_similarity(
        embedding1,
        embedding2
    )

    return max(0.0, float(similarity.item()))
