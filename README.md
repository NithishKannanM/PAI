# PIA — Project Intelligence Assistant

> Phase 1: AI-powered project knowledge management with RAG pipeline, local file storage, and multi-model LLM support.

---

## What PIA Does

- **Upload documents** (PDF, DOCX, PPTX, TXT, MD) → auto-classified and stored locally
- **RAG pipeline** — FAISS vector search over your documents with local sentence-transformer embeddings
- **Knowledge extraction** — LLM automatically pulls decisions, tasks, risks, requirements into `.md` files
- **Persistent context** — reopening a project restores all documents, knowledge base, and chat context
- **Multi-model** — Anthropic Claude, OpenAI GPT, or Ollama local models (Llama, Qwen, DeepSeek…)
- **Left sidebar** — Documents, Knowledge Base, MD Files, Skills — all clickable and editable

---

## Project Storage

Everything lives in `~/.pia/projects/<your-project>/`:

```
my_project/
├── documents/
│   ├── papers/         ← research papers
│   ├── requirements/   ← specs, SRS
│   ├── meetings/       ← meeting notes
│   ├── reports/        ← progress reports
│   ├── design/         ← architecture docs
│   └── general/        ← everything else
├── knowledge_base/
│   ├── project_summary.md
│   ├── decisions.md
│   ├── requirements.md
│   ├── tasks.md
│   ├── risks.md
│   ├── meetings.md
│   └── research_insights.md
├── skills/             ← custom skill .md files
├── vector_store/       ← FAISS index (auto-managed)
└── context.md          ← auto-saved chat context
```

Override the base path: `export PIA_HOME=/your/path`

---

## Setup

### Prerequisites

- Python 3.10+
- Node.js 18+

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Backend runs at **http://localhost:8000**

> First run downloads the embedding model (~90MB). Subsequent starts are instant.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:3000**

---

## Quick Start

1. Open **http://localhost:3000**
2. Click **"Setup API"** (top right) → enter your Anthropic API key → Save
3. Click **"Open Project"** → **New Project** → name it → Create
4. Drag a PDF/DOCX into the upload area in the sidebar
5. PIA indexes it and extracts knowledge automatically
6. Ask questions in the chat: *"What decisions were made?"*, *"Summarize all papers"*

---

## Supported File Types

| Format | Extension | Notes |
|--------|-----------|-------|
| PDF    | `.pdf`    | Full text extraction via PyMuPDF |
| Word   | `.docx`   | python-docx |
| PowerPoint | `.pptx` | python-pptx |
| Text   | `.txt`, `.md`, `.rst`, `.csv` | Direct read |

---

## Model Support

### Anthropic (Claude)
- Key format: `sk-ant-...`
- Recommended: `claude-3-5-haiku-20241022` (fast + affordable)

### OpenAI
- Key format: `sk-...`
- Models: `gpt-4o`, `gpt-4o-mini`, etc.

### Ollama (Local, no API key needed)
1. Install Ollama: https://ollama.ai
2. Pull a model: `ollama pull llama3.2` or `ollama pull qwen2.5`
3. In PIA: select Ollama, click Fetch Models, select model

---

## Architecture

```
React Frontend (Vite + Tailwind)
        │
        │  HTTP (localhost:8000/api)
        ▼
FastAPI Backend
   ├── /api/files   → upload, list, delete documents
   ├── /api/chat    → RAG chat endpoint
   ├── /api/project → create, open, save context
   └── /api/models  → configure LLM provider
        │
   ┌────┴────────────────────────────────┐
   │  RAG Pipeline                        │
   │  sentence-transformers (local emb.) │
   │  FAISS vector store (per project)   │
   │  LangChain text splitter            │
   └────────────────────────────────────┘
        │
   ┌────┴──────────────────────┐
   │  Knowledge Extraction      │
   │  LLM → structured JSON    │
   │  → decisions.md           │
   │  → tasks.md               │
   │  → risks.md  …etc.        │
   └───────────────────────────┘
        │
   ~/.pia/projects/<name>/   (local filesystem)
```

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/project/list` | GET | List all projects |
| `/api/project/create` | POST | Create project |
| `/api/project/open/{name}` | GET | Open project + load all data |
| `/api/project/save-context` | POST | Save chat context to .md |
| `/api/project/md/{name}/{path}` | GET/PUT | Read/write .md files |
| `/api/files/upload/{name}` | POST | Upload + index document |
| `/api/files/list/{name}` | GET | List project documents |
| `/api/files/delete/{name}/{cat}/{file}` | DELETE | Remove document |
| `/api/chat/` | POST | RAG-powered chat |
| `/api/models/configure` | POST | Set LLM provider |
| `/api/models/test` | POST | Test connection |
| `/api/models/ollama-models` | GET | List Ollama models |

Interactive docs: **http://localhost:8000/docs**

---

## Phase Roadmap

- **Phase 1** (complete) — Interface, RAG pipeline, file upload, knowledge extraction, context persistence
- **Phase 2** — Codebase intelligence, repository knowledge graph
- **Phase 3** — Multi-project workspace, team collaboration, agentic workflows, hybrid search (BM25 + dense)
