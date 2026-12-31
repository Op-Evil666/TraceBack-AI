
import math
import warnings

import requests
import torch

from io import BytesIO
from urllib.parse import urlparse

from PIL import Image, UnidentifiedImageError
from transformers import CLIPModel, CLIPProcessor


MODEL_NAME = "openai/clip-vit-base-patch32"
EMBEDDING_DIMENSION = 512

MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_IMAGE_PIXELS = 25_000_000

ALLOWED_IMAGE_HOSTS = {
    "res.cloudinary.com"
}

REQUEST_TIMEOUT = (5, 15)


# Load the model and processor once
processor = CLIPProcessor.from_pretrained(MODEL_NAME)
model = CLIPModel.from_pretrained(MODEL_NAME)

model.eval()


def load_image(image_url: str) -> Image.Image:
    """
    Download and validate an image from Cloudinary.
    """

    if not image_url:
        raise ValueError("Image URL cannot be empty.")

    parsed_url = urlparse(image_url)

    if (
        parsed_url.scheme != "https"
        or parsed_url.hostname not in ALLOWED_IMAGE_HOSTS
        or parsed_url.username
        or parsed_url.password
        or parsed_url.port not in (None, 443)
    ):
        raise ValueError("Invalid or untrusted image URL.")

    try:
        with requests.get(
            image_url,
            timeout=REQUEST_TIMEOUT,
            stream=True,
            allow_redirects=False
        ) as response:

            response.raise_for_status()

            content_type = response.headers.get(
                "Content-Type", ""
            ).split(";")[0].lower()

            if not content_type.startswith("image/"):
                raise ValueError("URL does not point to an image.")

            content_length = response.headers.get("Content-Length")

            if content_length:
                try:
                    if int(content_length) > MAX_IMAGE_SIZE:
                        raise ValueError("Image exceeds 10 MB limit.")
                except ValueError as exc:
                    if str(exc) == "Image exceeds 10 MB limit.":
                        raise
                    raise ValueError("Invalid image content length.") from exc

            image_data = bytearray()

            for chunk in response.iter_content(chunk_size=8192):
                if not chunk:
                    continue

                image_data.extend(chunk)

                if len(image_data) > MAX_IMAGE_SIZE:
                    raise ValueError("Image exceeds 10 MB limit.")

    except requests.RequestException as exc:
        raise RuntimeError("Unable to download image from Cloudinary.") from exc

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)

            with Image.open(BytesIO(image_data)) as image:

                if image.width * image.height > MAX_IMAGE_PIXELS:
                    raise ValueError("Image dimensions are too large.")

                image.load()

                return image.convert("RGB")

    except (UnidentifiedImageError, OSError,
            Image.DecompressionBombError,
            Image.DecompressionBombWarning) as exc:

        raise ValueError("Invalid or corrupted image.") from exc


def get_image_embedding(image_url: str) -> list[float]:
    """
    Generate a normalized 512-dimensional CLIP image embedding.
    """

    image = load_image(image_url)

    inputs = processor(
        images=image,
        return_tensors="pt"
    )

    with torch.inference_mode():

        outputs = model.vision_model(
            pixel_values=inputs["pixel_values"]
        )

        image_features = model.visual_projection(
            outputs.pooler_output
        )

        image_features = torch.nn.functional.normalize(
            image_features,
            p=2,
            dim=-1
        )

    embedding = image_features.squeeze(0).cpu().tolist()

    if len(embedding) != EMBEDDING_DIMENSION:
        raise RuntimeError("Unexpected CLIP embedding dimensions.")

    return embedding


def calculate_image_similarity(
    embedding1: list[float],
    embedding2: list[float]
) -> float:
    """
    Calculate cosine similarity between two stored CLIP embeddings.
    """

    if (
        len(embedding1) != EMBEDDING_DIMENSION
        or len(embedding2) != EMBEDDING_DIMENSION
    ):
        raise ValueError("Invalid CLIP embedding dimensions.")

    if not all(
        math.isfinite(value)
        for value in embedding1 + embedding2
    ):
        raise ValueError("Embeddings contain invalid values.")

    tensor1 = torch.tensor(embedding1, dtype=torch.float32)
    tensor2 = torch.tensor(embedding2, dtype=torch.float32)

    if tensor1.norm().item() == 0 or tensor2.norm().item() == 0:
        raise ValueError("Embeddings cannot be zero vectors.")

    similarity = torch.nn.functional.cosine_similarity(
        tensor1,
        tensor2,
        dim=0
    )

    return float(similarity.item())
