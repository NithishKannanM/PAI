import pickle
from pathlib import Path
from typing import List, Tuple

import numpy as np

from config import EMBEDDING_MODEL


class RAGPipeline:
    """FAISS-backed RAG pipeline using local sentence-transformer embeddings."""

    def __init__(self):
        self._embedder = None
        # In-memory cache: project_path_str -> {index, chunks, metadata}
        self._stores: dict = {}

    @property
    def embedder(self):
        if self._embedder is None:
            from sentence_transformers import SentenceTransformer
            print(f"Loading embedding model: {EMBEDDING_MODEL}")
            self._embedder = SentenceTransformer(EMBEDDING_MODEL)
        return self._embedder

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def add_document(
        self,
        project_path: Path,
        doc_path: Path,
        content: str,
        metadata: dict,
    ) -> int:
        """Chunk, embed, and store a document. Returns chunk count."""
        import faiss
        from langchain_text_splitters import RecursiveCharacterTextSplitter

        splitter = RecursiveCharacterTextSplitter(chunk_size=512, chunk_overlap=64)
        chunks = splitter.split_text(content)
        if not chunks:
            return 0

        embeddings = self.embedder.encode(chunks, show_progress_bar=False)
        embeddings = np.array(embeddings, dtype="float32")

        store = self._load_store(project_path)

        if store["index"] is None:
            dim = embeddings.shape[1]
            store["index"] = faiss.IndexFlatL2(dim)

        store["index"].add(embeddings)
        for chunk in chunks:
            store["chunks"].append(chunk)
            store["metadata"].append(
                {**metadata, "doc_path": str(doc_path)}
            )

        self._save_store(project_path, store)
        return len(chunks)

    def retrieve(
        self, project_path: Path, query: str, top_k: int = 5
    ) -> List[Tuple[str, dict]]:
        """Semantic search. Returns list of (chunk_text, metadata)."""
        store = self._load_store(project_path)
        if store["index"] is None or store["index"].ntotal == 0:
            return []

        q_emb = self.embedder.encode([query], show_progress_bar=False)
        q_emb = np.array(q_emb, dtype="float32")

        k = min(top_k, store["index"].ntotal)
        distances, indices = store["index"].search(q_emb, k)

        results = []
        for idx in indices[0]:
            if 0 <= idx < len(store["chunks"]):
                results.append((store["chunks"][idx], store["metadata"][idx]))
        return results

    def rebuild_project(self, project_path: Path):
        """Drop cached store so it reloads from disk on next access."""
        self._stores.pop(str(project_path), None)

    def vector_count(self, project_path: Path) -> int:
        store = self._load_store(project_path)
        return store["index"].ntotal if store["index"] else 0

    # ------------------------------------------------------------------ #
    # Internal helpers                                                     #
    # ------------------------------------------------------------------ #

    def _store_dir(self, project_path: Path) -> Path:
        d = project_path / "vector_store"
        d.mkdir(exist_ok=True)
        return d

    def _load_store(self, project_path: Path) -> dict:
        import faiss

        key = str(project_path)
        if key in self._stores:
            return self._stores[key]

        store: dict = {"index": None, "chunks": [], "metadata": []}
        sd = self._store_dir(project_path)
        idx_file = sd / "index.faiss"
        dat_file = sd / "data.pkl"

        if idx_file.exists() and dat_file.exists():
            store["index"] = faiss.read_index(str(idx_file))
            with open(dat_file, "rb") as f:
                saved = pickle.load(f)
                store["chunks"] = saved["chunks"]
                store["metadata"] = saved["metadata"]

        self._stores[key] = store
        return store

    def _save_store(self, project_path: Path, store: dict):
        import faiss

        sd = self._store_dir(project_path)
        if store["index"] is not None:
            faiss.write_index(store["index"], str(sd / "index.faiss"))
        with open(sd / "data.pkl", "wb") as f:
            pickle.dump({"chunks": store["chunks"], "metadata": store["metadata"]}, f)
        self._stores[str(project_path)] = store


# Singleton
rag_pipeline = RAGPipeline()
