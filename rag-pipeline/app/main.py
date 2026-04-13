from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from embeddings import load_index
from retrieve import RetrievalEngine, build_prompt


app = FastAPI(title="HR Copilot RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

retrieval_engine = None
INDEX_PATH = os.path.join(os.path.dirname(__file__), "..", "embeddings.pkl")


@app.on_event("startup")
async def startup_event():
    global retrieval_engine
    try:
        from embeddings import EmbeddingsEngine

        engine = EmbeddingsEngine()
        engine.load_index(INDEX_PATH)
        retrieval_engine = RetrievalEngine(engine)
        print("RAG system loaded successfully")
    except FileNotFoundError:
        print(f"Index not found at {INDEX_PATH}. Run build_index.py first.")


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


class Source(BaseModel):
    source: str
    text: str
    chunk_id: int
    score: float


class SearchResponse(BaseModel):
    answer: str
    sources: List[Source]
    prompt: str


@app.post("/search", response_model=SearchResponse)
async def search(request: SearchRequest):
    if retrieval_engine is None:
        raise HTTPException(status_code=500, detail="RAG system not initialized")

    results = retrieval_engine.search(request.query, top_k=request.top_k)

    prompt = build_prompt(request.query, results)

    sources = [
        Source(
            source=r.get("source", "Unknown"),
            text=r["text"][:300] + "..." if len(r["text"]) > 300 else r["text"],
            chunk_id=r.get("chunk_id", 0),
            score=r.get("score", 0.0),
        )
        for r in results
    ]

    return SearchResponse(
        answer="[AI response would be generated here - connect to OpenAI/liteLLM for full answer]",
        sources=sources,
        prompt=prompt,
    )


@app.get("/health")
async def health():
    return {"status": "healthy", "index_loaded": retrieval_engine is not None}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
