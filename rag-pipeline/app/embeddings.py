from sentence_transformers import SentenceTransformer
import numpy as np
from typing import List
import pickle
import os


class EmbeddingsEngine:
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model_name = model_name
        self.model = None
        self.embeddings = []
        self.chunks = []

    def load_model(self):
        if self.model is None:
            print(f"Loading model: {self.model_name}")
            self.model = SentenceTransformer(self.model_name)
            print("Model loaded successfully")

    def create_embeddings(self, chunks: List[dict]) -> np.ndarray:
        self.load_model()
        self.chunks = chunks

        texts = [chunk["text"] for chunk in chunks]

        print(f"Creating embeddings for {len(texts)} chunks...")
        embeddings = self.model.encode(texts, show_progress_bar=True)

        self.embeddings = embeddings
        return embeddings

    def save_index(self, filepath: str):
        data = {
            "chunks": self.chunks,
            "embeddings": self.embeddings,
            "model_name": self.model_name,
        }
        with open(filepath, "wb") as f:
            pickle.dump(data, f)
        print(f"Index saved to {filepath}")

    def load_index(self, filepath: str):
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Index file not found: {filepath}")

        with open(filepath, "rb") as f:
            data = pickle.load(f)

        self.chunks = data["chunks"]
        self.embeddings = data["embeddings"]
        self.model_name = data["model_name"]
        self.load_model()

        print(f"Loaded index with {len(self.chunks)} chunks")
        return self.chunks, self.embeddings


def create_and_save_index(chunks: List[dict], output_path: str):
    engine = EmbeddingsEngine()
    embeddings = engine.create_embeddings(chunks)
    engine.save_index(output_path)
    return engine


def load_index(index_path: str) -> EmbeddingsEngine:
    engine = EmbeddingsEngine()
    chunks, embeddings = engine.load_index(index_path)
    return engine


if __name__ == "__main__":
    import sys

    sys.path.insert(0, ".")
    from chunker import chunk_documents

    chunks = chunk_documents("documents")
    engine = create_and_save_index(chunks, "embeddings.pkl")
    print("Done!")
