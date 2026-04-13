import numpy as np
from typing import List, Dict, Tuple
from sentence_transformers import SentenceTransformer


class RetrievalEngine:
    def __init__(self, embedding_engine):
        self.engine = embedding_engine
        self.model = embedding_engine.model

    def search(self, query: str, top_k: int = 5) -> List[Dict]:
        if not self.engine.chunks or len(self.engine.embeddings) == 0:
            raise ValueError("No embeddings loaded. Load index first.")

        query_embedding = self.model.encode([query])

        similarities = self._cosine_similarity(query_embedding, self.engine.embeddings)

        top_indices = np.argsort(similarities[0])[-top_k:][::-1]

        results = []
        for idx in top_indices:
            if similarities[0][idx] > 0.3:
                chunk = self.engine.chunks[idx].copy()
                chunk["score"] = float(similarities[0][idx])
                results.append(chunk)

        return results

    def _cosine_similarity(self, a: np.ndarray, b: np.ndarray) -> np.ndarray:
        a = a / np.linalg.norm(a, axis=1, keepdims=True)
        b = b / np.linalg.norm(b, axis=1, keepdims=True)
        return np.dot(a, b.T)


def build_prompt(query: str, results: List[Dict]) -> str:
    context_parts = []

    for i, result in enumerate(results, 1):
        source = result.get("source", "Unknown")
        text = result["text"]
        context_parts.append(f"[Source {i}: {source}]\n{text}\n")

    context = "\n\n".join(context_parts)

    prompt = f"""You are an HR policy assistant. Answer the user's question based ONLY on the provided context.

Context:
{context}

Question: {query}

Instructions:
- Provide a clear, helpful answer based ONLY on the context above
- Include the source document name in your response (e.g., "According to the benefits policy...")
- If the context doesn't contain enough information to answer, say so honestly
- Keep your answer concise and actionable

Answer:"""

    return prompt
