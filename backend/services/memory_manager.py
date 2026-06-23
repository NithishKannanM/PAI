from datetime import datetime
from pathlib import Path
from typing import List, Dict


class MemoryManager:
    """Manages persistent .md knowledge files and project context."""

    # ------------------------------------------------------------------ #
    # Setup                                                                #
    # ------------------------------------------------------------------ #

    def initialize_project(self, project_path: Path):
        """Create default knowledge base files for a new project."""
        kb = self._kb(project_path)
        skills = self._skills(project_path)  # noqa: F841

        defaults = {
            "project_summary.md": "# Project Summary\n\n*No summary yet. Upload documents to generate one.*\n",
            "decisions.md": "# Decisions\n\n*No decisions recorded yet.*\n",
            "requirements.md": "# Requirements\n\n*No requirements extracted yet.*\n",
            "tasks.md": "# Tasks\n\n*No tasks recorded yet.*\n",
            "risks.md": "# Risks\n\n*No risks identified yet.*\n",
            "meetings.md": "# Meeting Notes\n\n*No meeting notes yet.*\n",
            "research_insights.md": "# Research Insights\n\n*No insights extracted yet.*\n",
        }
        for name, content in defaults.items():
            p = kb / name
            if not p.exists():
                p.write_text(content, encoding="utf-8")

        ctx = project_path / "context.md"
        if not ctx.exists():
            now = datetime.now().strftime("%Y-%m-%d %H:%M")
            ctx.write_text(
                f"# Project Context\n\nCreated: {now}\n\n*Chat context is saved here automatically.*\n",
                encoding="utf-8",
            )

    # ------------------------------------------------------------------ #
    # Knowledge base updates from extractions                             #
    # ------------------------------------------------------------------ #

    def update_from_extraction(self, project_path: Path, extraction: dict, doc_name: str):
        """Append extracted knowledge to the appropriate .md files."""
        kb = self._kb(project_path)
        ts = datetime.now().strftime("%Y-%m-%d %H:%M")
        source = f"From: **{doc_name}** ({ts})"

        mappings = {
            "decisions": kb / "decisions.md",
            "tasks": kb / "tasks.md",
            "risks": kb / "risks.md",
            "requirements": kb / "requirements.md",
            "research_insights": kb / "research_insights.md",
        }

        for field, filepath in mappings.items():
            items = extraction.get(field, [])
            if items:
                self._append_items(filepath, items, source)

        summary = extraction.get("summary")
        if summary:
            f = kb / "project_summary.md"
            content = f.read_text(encoding="utf-8") if f.exists() else "# Project Summary\n\n"
            # Replace placeholder if still default
            if "*No summary yet" in content:
                content = "# Project Summary\n\n"
            content += f"\n## {doc_name} ({ts})\n\n{summary}\n"
            f.write_text(content, encoding="utf-8")

    def _append_items(self, filepath: Path, items: List[str], source: str):
        content = filepath.read_text(encoding="utf-8") if filepath.exists() else f"# {filepath.stem.replace('_', ' ').title()}\n\n"
        # Remove placeholder if present
        content = content.replace("*No decisions recorded yet.*\n", "")
        content = content.replace("*No tasks recorded yet.*\n", "")
        content = content.replace("*No risks identified yet.*\n", "")
        content = content.replace("*No requirements extracted yet.*\n", "")
        content = content.replace("*No insights extracted yet.*\n", "")
        content += f"\n### {source}\n\n"
        for item in items:
            content += f"- {item}\n"
        content += "\n"
        filepath.write_text(content, encoding="utf-8")

    # ------------------------------------------------------------------ #
    # Context persistence                                                  #
    # ------------------------------------------------------------------ #

    def save_context(self, project_path: Path, chat_history: list, model_info: dict):
        """Persist recent chat and model config to context.md."""
        ctx = project_path / "context.md"
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        lines = [
            "# Project Context\n",
            f"\nLast saved: {ts}\n",
            "\n## Model Configuration\n",
            f"\n- Provider: `{model_info.get('provider', 'unknown')}`",
            f"\n- Model: `{model_info.get('model', 'unknown')}`\n",
        ]

        if chat_history:
            lines.append("\n## Recent Conversation (last 10 messages)\n")
            for msg in chat_history[-10:]:
                role = msg.get("role", "?").upper()
                text = msg.get("content", "")
                preview = text[:300] + ("…" if len(text) > 300 else "")
                lines.append(f"\n**{role}**: {preview}\n")

        ctx.write_text("".join(lines), encoding="utf-8")

    def load_context(self, project_path: Path) -> Dict:
        ctx = project_path / "context.md"
        if ctx.exists():
            return {"context": ctx.read_text(encoding="utf-8")}
        return {}

    # ------------------------------------------------------------------ #
    # File listing                                                         #
    # ------------------------------------------------------------------ #

    def list_md_files(self, project_path: Path) -> List[Dict]:
        files = []
        for f in project_path.rglob("*.md"):
            rel = f.relative_to(project_path)
            files.append(
                {
                    "name": f.name,
                    "path": str(rel),
                    "size": f.stat().st_size,
                    "modified": f.stat().st_mtime,
                }
            )
        return sorted(files, key=lambda x: x["modified"], reverse=True)

    def read_md_file(self, project_path: Path, relative_path: str) -> str:
        p = project_path / relative_path
        if p.exists() and p.suffix == ".md":
            return p.read_text(encoding="utf-8")
        return ""

    def write_md_file(self, project_path: Path, relative_path: str, content: str):
        p = project_path / relative_path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")

    def get_skills(self, project_path: Path) -> List[Dict]:
        skills_dir = self._skills(project_path)
        skills = []
        for f in skills_dir.glob("*.md"):
            skills.append(
                {
                    "name": f.name,
                    "path": str(f.relative_to(project_path)),
                    "preview": f.read_text(encoding="utf-8")[:150],
                }
            )
        return skills

    def get_kb_files(self, project_path: Path) -> List[Dict]:
        kb = self._kb(project_path)
        result = []
        for f in kb.glob("*.md"):
            result.append(
                {
                    "name": f.name,
                    "path": str(f.relative_to(project_path)),
                    "size": f.stat().st_size,
                }
            )
        return result

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    def _kb(self, project_path: Path) -> Path:
        p = project_path / "knowledge_base"
        p.mkdir(exist_ok=True)
        return p

    def _skills(self, project_path: Path) -> Path:
        p = project_path / "skills"
        p.mkdir(exist_ok=True)
        return p


memory_manager = MemoryManager()
