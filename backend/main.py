import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import chat, files, models, project

app = FastAPI(
    title="PIA – Project Intelligence Assistant",
    description="AI-powered project knowledge management backend",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(files.router, prefix="/api/files", tags=["Files"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(project.router, prefix="/api/project", tags=["Project"])
app.include_router(models.router, prefix="/api/models", tags=["Models"])


@app.get("/")
def root():
    return {"status": "running", "app": "PIA Backend v1.0"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
