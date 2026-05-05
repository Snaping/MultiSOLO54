from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.database import engine, Base
from .api import auth, documents, versions, permissions, websocket

Base.metadata.create_all(bind=engine)

app = FastAPI(title="CoWorkDoc API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(versions.router)
app.include_router(permissions.router)
app.include_router(websocket.router)


@app.get("/")
def root():
    return {"message": "CoWorkDoc API", "version": "1.0.0"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
