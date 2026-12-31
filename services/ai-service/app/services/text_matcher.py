from functools import lru_cache

from sentence_transformers import SentenceTransformer, util


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_model() -> SentenceTransformer:
    """
    Load the embedding model once and reuse it.
    """
    return SentenceTransformer(MODEL_NAME)


def prepare_item_text(title: str, description: str) -> str:
    """
    Combine the title and description into one text input.
    """
    return f"{title.strip()}. {description.strip()}"


def generate_embedding(text: str):
    """
    Convert text into a normalized numerical embedding.
    """
    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")

    model = get_model()

    embedding = model.encode(
    text,
    convert_to_tensor=True,
    normalize_embeddings=True,
    show_progress_bar=False
)

    return embedding


def calculate_similarity(embedding1, embedding2) -> float:
    """
    Calculate cosine similarity between two embeddings.
    """
    similarity = util.cos_sim(embedding1, embedding2)

    return float(similarity.item())


def compare_items(
    title1: str,
    description1: str,
    title2: str,
    description2: str
) -> float:
    """
    Compare two items using their titles and descriptions.
    """

    text1 = prepare_item_text(title1, description1)
    text2 = prepare_item_text(title2, description2)

    embedding1 = generate_embedding(text1)
    embedding2 = generate_embedding(text2)

    return calculate_similarity(embedding1, embedding2)

def generate_item_embedding(
    title: str,
    description: str
) -> list[float]:
    """
    Generate a persistent embedding for an item.
    """

    text = prepare_item_text(title, description)

    embedding = generate_embedding(text)

    return embedding.cpu().tolist()
