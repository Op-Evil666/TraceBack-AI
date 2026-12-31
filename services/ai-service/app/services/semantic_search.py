
from typing import Any

import torch
import torch.nn.functional as F


TEXT_DIMENSION = 384


def semantic_search(
    query_embedding: list[float] | None,
    candidates: list[dict[str, Any]],
    top_k: int = 100000,
) -> list[dict[str, Any]]:

    if not candidates:
        return []

    query_vector = None

    if query_embedding and len(query_embedding) == TEXT_DIMENSION:
        vector = torch.tensor(
            query_embedding,
            dtype=torch.float32
        )

        if torch.isfinite(vector).all() and vector.norm().item() > 0:
            query_vector = F.normalize(vector, p=2, dim=0)

    ranked_candidates = []

    for candidate in candidates:
        result = candidate.copy()
        result["semantic_score"] = None

        embedding = candidate.get("embedding_text")

        if query_vector is not None and embedding:
            if len(embedding) == TEXT_DIMENSION:
                candidate_vector = torch.tensor(
                    embedding,
                    dtype=torch.float32
                )

                if (
                    torch.isfinite(candidate_vector).all()
                    and candidate_vector.norm().item() > 0
                ):
                    candidate_vector = F.normalize(
                        candidate_vector,
                        p=2,
                        dim=0
                    )

                    similarity = torch.dot(
                        query_vector,
                        candidate_vector
                    ).item()

                    result["semantic_score"] = max(
                        0.0,
                        min(float(similarity), 1.0)
                    )

        ranked_candidates.append(result)

    return ranked_candidates[:top_k]
