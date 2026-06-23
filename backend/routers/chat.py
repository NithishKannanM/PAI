from pathlib import Path
from typing import List

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import PROJECTS_DIR
from services.memory_manager import memory_manager
from services.model_client import model_client
from services.rag_pipeline import rag_pipeline

router = APIRouter()


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    project_name: str
    messages: List[Message]
    use_rag: bool = True


class Source(BaseModel):
    filename: str
    category: str
    excerpt: str


class ChatResponse(BaseModel):
    response: str
    sources: List[Source] = []


@router.post("/", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not model_client.is_configured():
        raise HTTPException(
            status_code=400,
            detail="No model configured. Open API Settings and add your API key.",
        )

    project_path = PROJECTS_DIR / req.project_name
    if not project_path.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    user_query = req.messages[-1].content

    # ── RAG retrieval ──────────────────────────────────────────────── #
    sources: List[Source] = []
    rag_block = ""

    if req.use_rag:
        results = rag_pipeline.retrieve(project_path, user_query, top_k=6)
        if results:
            rag_block = "\n\n---\n## Retrieved Project Context\n"
            seen = set()
            for chunk, meta in results:
                fname = meta.get("filename", "unknown")
                cat = meta.get("category", "")
                rag_block += f"\n**[{fname} | {cat}]**\n{chunk}\n"
                key = (fname, chunk[:80])
                if key not in seen:
                    seen.add(key)
                    sources.append(
                        Source(filename=fname, category=cat, excerpt=chunk[:120] + "…")
                    )

    # ── Knowledge-base summary ─────────────────────────────────────── #
    kb_block = _load_kb_summary(project_path)

    # ── System prompt ─────────────────────────────────────────────── #
    system = (
        "You are PIA (Project Intelligence Assistant) — an expert AI assistant "
        "that helps project teams manage knowledge, track decisions, and retrieve "
        "information from their documents.\n\n"
        "Guidelines:\n"
        "- Ground answers in the retrieved context when available.\n"
        "- Cite the source document name when referencing specific information.\n"
        "- If context is insufficient, say so clearly and offer general help.\n"
        "- Format responses with markdown for readability.\n"
        "- Be concise but thorough.\n"
    )
    if kb_block:
        system += f"\n\n## Project Knowledge Base Summary\n{kb_block}"
    if rag_block:
        system += rag_block

    # ── LLM call ──────────────────────────────────────────────────── #
    messages = [{"role": m.role, "content": m.content} for m in req.messages]
    response = await model_client.chat(messages=messages, system=system)

    return ChatResponse(response=response, sources=sources)


def _load_kb_summary(project_path: Path) -> str:
    summary_file = project_path / "knowledge_base" / "project_summary.md"
    if summary_file.exists():
        return summary_file.read_text(encoding="utf-8")[:1200]
    return ""
