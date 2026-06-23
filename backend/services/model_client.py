import httpx
from typing import Optional, List, Dict


class ModelClient:
    def __init__(self):
        self.api_key: Optional[str] = None
        self.provider: str = "anthropic"
        self.model: str = "claude-3-5-haiku-20241022"
        self.ollama_url: str = "http://localhost:11434"

    def configure(
        self,
        provider: str,
        model: str,
        api_key: Optional[str] = None,
        ollama_url: Optional[str] = None,
    ):
        self.provider = provider
        self.model = model
        self.api_key = api_key
        if ollama_url:
            self.ollama_url = ollama_url

    def is_configured(self) -> bool:
        if self.provider == "ollama":
            return True
        return bool(self.api_key)

    async def chat(
        self,
        messages: List[Dict],
        system: Optional[str] = None,
        max_tokens: int = 2048,
    ) -> str:
        if self.provider == "anthropic":
            return await self._anthropic_chat(messages, system, max_tokens)
        elif self.provider == "ollama":
            return await self._ollama_chat(messages, system)
        elif self.provider == "openai":
            return await self._openai_chat(messages, system, max_tokens)
        else:
            raise ValueError(f"Unknown provider: {self.provider}")

    async def _anthropic_chat(
        self, messages: List[Dict], system: Optional[str], max_tokens: int
    ) -> str:
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        body: Dict = {"model": self.model, "max_tokens": max_tokens, "messages": messages}
        if system:
            body["system"] = system

        async with httpx.AsyncClient(timeout=90) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages", headers=headers, json=body
            )
            resp.raise_for_status()
            return resp.json()["content"][0]["text"]

    async def _ollama_chat(self, messages: List[Dict], system: Optional[str]) -> str:
        ollama_msgs = []
        if system:
            ollama_msgs.append({"role": "system", "content": system})
        ollama_msgs.extend(messages)

        body = {"model": self.model, "messages": ollama_msgs, "stream": False}

        async with httpx.AsyncClient(timeout=180) as client:
            resp = await client.post(f"{self.ollama_url}/api/chat", json=body)
            resp.raise_for_status()
            return resp.json()["message"]["content"]

    async def _openai_chat(
        self, messages: List[Dict], system: Optional[str], max_tokens: int
    ) -> str:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        oai_msgs = []
        if system:
            oai_msgs.append({"role": "system", "content": system})
        oai_msgs.extend(messages)

        body = {"model": self.model, "messages": oai_msgs, "max_tokens": max_tokens}

        async with httpx.AsyncClient(timeout=90) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions", headers=headers, json=body
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]


# Singleton instance shared across routers
model_client = ModelClient()
