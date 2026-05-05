from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import crawler, sentiment, analysis

app = FastAPI(title="社交媒体情感分析系统", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crawler.router, prefix="/api/crawler", tags=["数据采集"])
app.include_router(sentiment.router, prefix="/api/sentiment", tags=["情感分析"])
app.include_router(analysis.router, prefix="/api/analysis", tags=["数据分析"])

@app.get("/")
def read_root():
    return {"message": "社交媒体情感分析系统 API"}