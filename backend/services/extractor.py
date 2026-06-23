import json
import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from services.model_client import ModelClient

EXTRACTION_PROMPT = """You are a knowledge extraction engine for project documentation.
Analyze the document below and extract structured information.

Return ONLY valid JSON (no markdown fences, no preamble) with this exact schema:

{
  "summary": "2-3 sentence description of this document",
  "document_type": "paper|requirement|meeting|report|design|general",
  "decisions": ["decision A", "decision B"],
  "tasks": ["task A", "task B"],
  "risks": ["risk A", "risk B"],
  "requirements": ["requirement A", "requirement B"],
  "technologies": ["tech A", "tech B"],
  "research_insights": ["insight A", "insight B"],
  "key_topics": ["topic A", "topic B"]
}

Include only fields that have real content. Empty arrays are fine.

DOCUMENT:
"""


async def extract_knowledge(content: str, client: "ModelClient") -> dict:
    """Extract structured project knowledge from document content."""
    if not client.is_configured():
        return {}

    # Limit content to avoid token limits
    truncated = content[:5000]

    try:
        raw = await client.chat(
            messages=[{"role": "user", "content": EXTRACTION_PROMPT + truncated}],
            system="You are a precise knowledge extraction system. Output ONLY valid JSON.",
            max_tokens=1024,
        )

        # Strip any accidental markdown fences
        cleaned = re.sub(r"```(?:json)?|```", "", raw).strip()

        # Find the JSON object
        m = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if m:
            return json.loads(m.group())

    except Exception as e:
        print(f"[extractor] Error: {e}")

    return {}
