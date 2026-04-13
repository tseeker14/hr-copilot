import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from chunker import chunk_documents
from embeddings import create_and_save_index


def main():
    documents_dir = os.path.join(os.path.dirname(__file__), "documents")

    print("Chunking documents...")
    chunks = chunk_documents(documents_dir)
    print(
        f"Created {len(chunks)} chunks from {len(os.listdir(documents_dir))} documents"
    )

    output_path = os.path.join(os.path.dirname(__file__), "..", "embeddings.pkl")

    print("Creating embeddings...")
    create_and_save_index(chunks, output_path)

    print("\nDone! RAG index built successfully.")


if __name__ == "__main__":
    main()
