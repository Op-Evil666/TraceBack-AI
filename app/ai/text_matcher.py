
from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

MODEL_VERSION = "all-MiniLM-L6-v2"


def calculate_similarity(text1, text2):

    embedding1 = model.encode(text1, convert_to_tensor=True)
    embedding2 = model.encode(text2, convert_to_tensor=True)

    similarity = util.cos_sim(embedding1, embedding2)

    return float(similarity.item())


def rank_text_matches(query_text, candidate_texts):

    if not candidate_texts:
        return []

    query_embedding = model.encode(
        query_text,
        convert_to_tensor=True,
        normalize_embeddings=True
    )

    candidate_embeddings = model.encode(
        candidate_texts,
        convert_to_tensor=True,
        normalize_embeddings=True
    )

    similarities = util.cos_sim(
        query_embedding,
        candidate_embeddings
    )[0]

    return [
        max(0.0, float(score))
        for score in similarities
    ]
