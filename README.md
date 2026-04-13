# HR Copilot - Setup Instructions

## Prerequisites
- Node.js 18+
- Python 3.10+
- (Optional) Cloudflare account for deployment

## Quick Start

### 1. Install Dependencies

**Frontend:**
```bash
cd frontend
npm install
```

**RAG Pipeline:**
```bash
cd rag-pipeline
pip install -r requirements.txt
```

### 2. Build RAG Index

```bash
cd rag-pipeline/app
python build_index.py
```

This creates `embeddings.pkl` with vector embeddings for all HR documents.

### 3. Run RAG API (Local)

```bash
cd rag-pipeline/app
python main.py
# Runs on http://localhost:8000
```

### 4. Run Frontend

```bash
cd frontend
npm run dev
# Opens on http://localhost:5173
```

### 5. (Optional) Cloudflare Backend

```bash
cd backend
npx wrangler dev
```

## Environment Variables

### Frontend
```
VITE_API_URL=http://localhost:8787
```

### Backend
```
RAG_API_URL=http://localhost:8000
```

## Project Structure

```
hr-copilot/
├── frontend/          # React + TypeScript (Vite)
│   └── src/
│       ├── App.tsx           # Main chat UI
│       ├── hooks/useChat.ts  # Chat state management
│       └── api/client.ts     # API client
├── backend/           # Cloudflare Workers
│   ├── src/index.ts          # Worker routes & handlers
│   └── wrangler.toml         # Cloudflare config
└── rag-pipeline/     # Python FastAPI
    ├── app/
    │   ├── main.py           # FastAPI server
    │   ├── retrieve.py      # Semantic search
    │   ├── embeddings.py    # Vector embeddings
    │   └── chunker.py        # Text chunking
    └── documents/           # HR policy markdown files
```

## Architecture

```
┌─────────────┐     ┌─────────────────┐     ┌──────────────┐
│   Browser   │────▶│ Cloudflare Worker│────▶│  RAG API     │
│  (React)    │◀────│   (TypeScript)   │◀────│  (Python)    │
└─────────────┘     └─────────────────┘     └──────────────┘
                                                     │
                                            ┌────────┴────────┐
                                            │  Vector Index   │
                                            │ (embeddings.pkl)│
                                            └─────────────────┘
```

## Connecting to LLM (Optional)

To get real AI-generated answers instead of mock responses:

1. Add OpenAI API key to RAG pipeline
2. Update `main.py` to call OpenAI with the built prompt
3. Or use `litellm` for unified LLM interface

## Deployment

### Frontend (Vercel/Netlify)
```bash
cd frontend
npm run build
# Deploy dist/ folder
```

### RAG Pipeline
Deploy to any Python hosting (Railway, Render, Fly.io, or Cloudflare Durable Objects)

### Cloudflare Workers
```bash
cd backend
npx wrangler deploy
```
