import shutil
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import DOC_CATEGORIES, PROJECTS_DIR
from services.memory_manager import memory_manager
from services.rag_pipeline import rag_pipeline

router = APIRouter()


class CreateProjectRequest(BaseModel):
    name: str


class SaveContextRequest(BaseModel):
    project_name: str
    chat_history: list
    model_info: dict


class WriteMDRequest(BaseModel):
    content: str


# ------------------------------------------------------------------ #
# Endpoints                                                            #
# ------------------------------------------------------------------ #

@router.get("/list")
def list_projects():
    projects = []
    for p in PROJECTS_DIR.iterdir():
        if p.is_dir():
            doc_count = sum(
                1 for f in (p / "documents").rglob("*") if f.is_file()
            ) if (p / "documents").exists() else 0
            projects.append(
                {
                    "name": p.name,
                    "path": str(p),
                    "doc_count": doc_count,
                    "created": p.stat().st_ctime,
                }
            )
    return sorted(projects, key=lambda x: x["created"], reverse=True)


@router.post("/create")
def create_project(req: CreateProjectRequest):
    name = req.name.strip().replace(" ", "_").replace("/", "_").replace("\\", "_")
    if not name:
        raise HTTPException(status_code=400, detail="Project name cannot be empty")

    path = PROJECTS_DIR / name
    if path.exists():
        raise HTTPException(status_code=409, detail=f"Project '{name}' already exists")

    # Build directory tree
    path.mkdir(parents=True)
    for cat in DOC_CATEGORIES:
        (path / "documents" / cat).mkdir(parents=True)

    memory_manager.initialize_project(path)
    return {"status": "created", "project": name, "path": str(path)}


@router.get("/open/{project_name}")
def open_project(project_name: str):
    path = PROJECTS_DIR / project_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    return {
        "project": project_name,
        "path": str(path),
        "files": _list_docs(path),
        "kb_files": memory_manager.get_kb_files(path),
        "md_files": memory_manager.list_md_files(path),
        "skills": memory_manager.get_skills(path),
        "context": memory_manager.load_context(path),
        "vector_count": rag_pipeline.vector_count(path),
    }


@router.post("/save-context")
def save_context(req: SaveContextRequest):
    path = PROJECTS_DIR / req.project_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Project not found")
    memory_manager.save_context(path, req.chat_history, req.model_info)
    return {"status": "saved"}


@router.get("/md/{project_name}/{file_path:path}")
def read_md(project_name: str, file_path: str):
    path = PROJECTS_DIR / project_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Project not found")
    content = memory_manager.read_md_file(path, file_path)
    return {"content": content, "path": file_path}


@router.put("/md/{project_name}/{file_path:path}")
def write_md(project_name: str, file_path: str, body: WriteMDRequest):
    path = PROJECTS_DIR / project_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Project not found")
    memory_manager.write_md_file(path, file_path, body.content)
    return {"status": "saved", "path": file_path}


@router.delete("/{project_name}")
def delete_project(project_name: str):
    path = PROJECTS_DIR / project_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Project not found")
    shutil.rmtree(path)
    return {"status": "deleted", "project": project_name}


# ------------------------------------------------------------------ #
# Helpers                                                              #
# ------------------------------------------------------------------ #

def _list_docs(project_path: Path) -> dict:
    docs = project_path / "documents"
    result: dict = {cat: [] for cat in DOC_CATEGORIES}
    if docs.exists():
        for cat_dir in docs.iterdir():
            if cat_dir.is_dir() and cat_dir.name in result:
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
