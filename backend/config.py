import os
from pathlib import Path

# PIA home directory (default: ~/.pia, override with PIA_HOME env var)
PIA_HOME = Path(os.environ.get("PIA_HOME", Path.home() / ".pia"))
PIA_HOME.mkdir(parents=True, exist_ok=True)

PROJECTS_DIR = PIA_HOME / "projects"
PROJECTS_DIR.mkdir(parents=True, exist_ok=True)

# Local embedding model (runs without any API key)
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

# Document categories for auto-classification
DOC_CATEGORIES = ["papers", "requirements", "meetings", "reports", "design", "general"]

# Knowledge base .md files maintained per project
KB_FILES = [
    "project_summary.md",
    "decisions.md",
    "requirements.md",
    "tasks.md",
    "risks.md",
    "meetings.md",
    "research_insights.md",
]
