from typing import Dict, List
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

# Load the embedding model once when the server starts (~90 MB download on first run)
model = SentenceTransformer("all-MiniLM-L6-v2")


class StudyVectorStore:
    def __init__(self) -> None:
        self.index: faiss.IndexFlatIP | None = None
        self.chunks: List[Dict[str, object]] = []
        self.filename: str = ""

    def build_index(self, filename: str, chunks: List[Dict[str, object]]) -> None:
        """Encodes all text chunks into normalized embeddings and stores them in FAISS."""
        if not chunks:
            raise ValueError("Cannot build vector index from empty chunks.")

        texts = [str(chunk["text"]) for chunk in chunks]
        embeddings = model.encode(texts, convert_to_numpy=True).astype("float32")

        # Normalize vectors so inner product = cosine similarity
        faiss.normalize_L2(embeddings)

        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatIP(dimension)
        self.index.add(embeddings)

        self.chunks = chunks
        self.filename = filename

    def search(self, query: str, top_k: int = 3) -> List[Dict[str, object]]:
        """Finds the top_k most semantically relevant chunks for a user query."""
        if self.index is None or not self.chunks:
            return []

        query_vector = model.encode([query], convert_to_numpy=True).astype("float32")
        faiss.normalize_L2(query_vector)

        k = min(top_k, len(self.chunks))
        scores, indices = self.index.search(query_vector, k)

        results: List[Dict[str, object]] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:
                continue
            chunk = self.chunks[idx]
            results.append(
                {
                    "chunk_id": chunk["chunk_id"],
                    "score": round(float(score), 4),
                    "text": chunk["text"],
                }
            )
        return results
    