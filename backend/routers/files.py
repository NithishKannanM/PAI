import shutil
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from config import DOC_CATEGORIES, PROJECTS_DIR
from services.extractor import extract_knowledge
from services.memory_manager import memory_manager
from services.model_client import model_client
from services.rag_pipeline import rag_pipeline

router = APIRouter()


# ------------------------------------------------------------------ #
# Helpers                                                              #
# ------------------------------------------------------------------ #

def require_project(name: str) -> Path:
    p = PROJECTS_DIR / name
    if not p.exists():
        raise HTTPException(status_code=404, detail=f"Project '{name}' not found")
    return p


def auto_classify(filename: str) -> str:
    n = filename.lower()
    if any(k in n for k in ["paper", "research", "survey", "arxiv", "journal"]):
        return "papers"
    if any(k in n for k in ["req", "requirement", "spec", "srs", "brd"]):
        return "requirements"
    if any(k in n for k in ["meeting", "minutes", "mom", "standup", "sync"]):
        return "meetings"
    if any(k in n for k in ["report", "progress", "status", "update"]):
        return "reports"
    if any(k in n for k in ["design", "architecture", "diagram", "wireframe", "ui", "ux"]):
        return "design"
    return "general"


def extract_text(file_path: Path) -> str:
    suffix = file_path.suffix.lower()
    try:
        if suffix in (".txt", ".md", ".rst", ".csv"):
            return file_path.read_text(errors="ignore")

        if suffix == ".pdf":
            import fitz
            doc = fitz.open(str(file_path))
            return "".join(page.get_text() for page in doc)

        if suffix in (".docx", ".doc"):
            from docx import Document
            return "\n".join(p.text for p in Document(str(file_path)).paragraphs)

        if suffix == ".pptx":
            from pptx import Presentation
            prs = Presentation(str(file_path))
            parts = []
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        parts.append(shape.text)
            return "\n".join(parts)

        # Fallback: try reading as text
        return file_path.read_text(errors="ignore")

    except Exception as e:
        return f"[Could not extract text from {file_path.name}: {e}]"


# ------------------------------------------------------------------ #
# Endpoints                                                            #
# ------------------------------------------------------------------ #

@router.post("/upload/{project_name}")
async def upload_file(
    project_name: str,
    file: UploadFile = File(...),
    category: Optional[str] = Form(None),
):
    """Upload a document, extract text, add to RAG, and extract knowledge."""
    project_path = require_project(project_name)

    cat = category if (category and category in DOC_CATEGORIES) else auto_classify(file.filename)
    dest_dir = project_path / "documents" / cat
    dest_dir.mkdir(parents=True, exist_ok=True)

    file_path = dest_dir / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    content = extract_text(file_path)
    text_ok = content and not content.startswith("[Could not")

    chunks = 0
    if text_ok:
        chunks = rag_pipeline.add_document(
            project_path,
            file_path,
            content,
            {"filename": file.filename, "category": cat, "project": project_name},
        )

    extraction: dict = {}
    if text_ok and model_client.is_configured():
        extraction = await extract_knowledge(content, model_client)
        if extraction:
            memory_manager.update_from_extraction(project_path, extraction, file.filename)

    return {
        "status": "success",
        "filename": file.filename,
        "category": cat,
        "chunks_indexed": chunks,
        "knowledge_extracted": bool(extraction),
        "document_type": extraction.get("document_type", cat),
        "summary": extraction.get("summary", ""),
    }


@router.get("/list/{project_name}")
def list_files(project_name: str):
    """Return all documents grouped by category."""
    project_path = require_project(project_name)
    docs = project_path / "documents"
    result: dict = {cat: [] for cat in DOC_CATEGORIES}

    if docs.exists():
        for cat_dir in docs.iterdir():
            if cat_dir.is_dir() and cat_dir.name in DOC_CATEGORIES:
                result[cat_dir.name] = [
                    {
                        "name": f.name,
                        "size": f.stat().st_size,
                        "path": str(f.relative_to(project_path)),
                    }
                    for f in cat_dir.iterdir()
                    if f.is_file()
                ]
    return result


@router.delete("/delete/{project_name}/{category}/{filename}")
def delete_file(project_name: str, category: str, filename: str):
    """Delete a document and rebuild the vector store index."""
    project_path = require_project(project_name)
    file_path = project_path / "documents" / category / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    file_path.unlink()
    rag_pipeline.rebuild_project(project_path)
    return {"status": "deleted", "filename": filename}
