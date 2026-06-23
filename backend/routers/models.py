from typing import Optional

import httpx
from fastapi import APIRouter
from pydantic import BaseModel

from services.model_client import model_client

router = APIRouter()

ANTHROPIC_MODELS = [
    "claude-3-5-sonnet-20241022",
    "claude-3-5-haiku-20241022",
    "claude-3-opus-20240229",
]
OPENAI_MODELS = [
    "gpt-4o",
    "gpt-4o-mini",
    "gpt-4-turbo",
    "gpt-3.5-turbo",
]


class ModelConfig(BaseModel):
    provider: str  # anthropic | ollama | openai
    model: str
    api_key: Optional[str] = None
    ollama_url: Optional[str] = "http://localhost:11434"


@router.post("/configure")
def configure_model(cfg: ModelConfig):
    model_client.configure(
        provider=cfg.provider,
        model=cfg.model,
        api_key=cfg.api_key,
        ollama_url=cfg.ollama_url,
    )
    return {"status": "configured", "provider": cfg.provider, "model": cfg.model}


@router.get("/current")
def current_model():
    return {
        "provider": model_client.provider,
        "model": model_client.model,
        "ollama_url": model_client.ollama_url,
        "configured": model_client.is_configured(),
    }


@router.get("/available")
def available_models():
    return {"anthropic": ANTHROPIC_MODELS, "openai": OPENAI_MODELS}


@router.get("/ollama-models")
async def ollama_models(ollama_url: str = "http://localhost:11434"):
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"{ollama_url}/api/tags")
            data = r.json()
            return {"models": [m["name"] for m in data.get("models", [])], "available": True}
    except Exception:
        return {"models": [], "available": False}


@router.post("/test")
async def test_model():
    if not model_client.is_configured():
        return {"status": "error", "error": "No model configured"}
    try:
        resp = await model_client.chat(
            messages=[{"role": "user", "content": "Reply with exactly: OK"}],
            max_tokens=10,
        )
        return {"status": "ok", "response": resp.strip()}
    except Exception as e:
        return {"status": "error", "error": str(e)}
