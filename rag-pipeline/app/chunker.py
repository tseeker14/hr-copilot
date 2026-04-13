import os
import re
from typing import List
from pathlib import Path


class Chunker:
    def __init__(self, chunk_size: int = 500, overlap: int = 50):
        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk_document(self, content: str, source: str) -> List[dict]:
        chunks = []
        paragraphs = self._split_into_paragraphs(content)

        current_chunk = ""

        for para in paragraphs:
            if len(current_chunk) + len(para) > self.chunk_size:
                if current_chunk:
                    chunks.append(
                        {
                            "text": current_chunk.strip(),
                            "source": source,
                            "chunk_id": len(chunks),
                        }
                    )

                if len(current_chunk) > self.overlap:
                    current_chunk = current_chunk[-self.overlap :]
                else:
                    current_chunk = ""

            current_chunk += para + "\n"

        if current_chunk.strip():
            chunks.append(
                {
                    "text": current_chunk.strip(),
                    "source": source,
                    "chunk_id": len(chunks),
                }
            )

        return chunks

    def _split_into_paragraphs(self, content: str) -> List[str]:
        content = re.sub(r"\n\n+", "\n", content)
        content = re.sub(r" +", " ", content)

        lines = content.split("\n")
        paragraphs = []
        current = ""

        for line in lines:
            line = line.strip()
            if not line:
                if current:
                    paragraphs.append(current)
                    current = ""
            elif line.startswith("#"):
                if current:
                    paragraphs.append(current)
                    current = ""
                paragraphs.append(line)
            else:
                current += " " + line if current else line

        if current:
            paragraphs.append(current)

        return [p for p in paragraphs if p.strip()]


def chunk_documents(documents_dir: str) -> List[dict]:
    chunker = Chunker(chunk_size=500, overlap=50)
    all_chunks = []

    docs_path = Path(documents_dir)

    for file_path in docs_path.glob("*.md"):
        content = file_path.read_text(encoding="utf-8")
        source = file_path.name
        chunks = chunker.chunk_document(content, source)
        all_chunks.extend(chunks)

    return all_chunks


if __name__ == "__main__":
    chunks = chunk_documents("documents")
    print(f"Created {len(chunks)} chunks")
    for chunk in chunks[:3]:
        print(f"\n--- {chunk['source']} (chunk {chunk['chunk_id']}) ---")
        print(chunk["text"][:200] + "...")
