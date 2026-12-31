
from fastapi import APIRouter, Depends

from app.utils.auth import verify_internal_caller

from app.models.schemas import (
    EmbeddingRequest,
    ImageEmbeddingRequest,
    EmbeddingResponse,
)

from app.services.text_matcher import generate_item_embedding
from app.services.image_matcher import get_image_embedding


router = APIRouter(
    prefix="/internal/embeddings",
    tags=["Internal Embeddings"],
)


TEXT_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
TEXT_EMBEDDING_VERSION = "minilm-v1"

IMAGE_MODEL_NAME = "openai/clip-vit-base-patch32"
IMAGE_EMBEDDING_VERSION = "clip-vit-b32-v1"


@router.post(
    "/text",
    response_model=EmbeddingResponse,
    dependencies=[Depends(verify_internal_caller)],
)
def create_text_embedding(payload: EmbeddingRequest):

    embedding = generate_item_embedding(
        title=payload.title,
        description=payload.description,
    )

    return {
        "success": True,
        "model": TEXT_MODEL_NAME,
        "embedding_version": TEXT_EMBEDDING_VERSION,
        "embedding": embedding,
    }


@router.post(
    "/image",
    response_model=EmbeddingResponse,
    dependencies=[Depends(verify_internal_caller)],
)
def create_image_embedding(payload: ImageEmbeddingRequest):

    embedding = get_image_embedding(payload.image_url)

    return {
        "success": True,
        "model": IMAGE_MODEL_NAME,
        "embedding_version": IMAGE_EMBEDDING_VERSION,
        "embedding": embedding,
    }
