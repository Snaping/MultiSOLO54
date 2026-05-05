from fastapi import APIRouter
from typing import List
from models.schemas import SentimentResult
from services.sentiment_analyzer import analyze_sentiment, analyze_batch_sentiment

router = APIRouter()

@router.post("/analyze", response_model=SentimentResult)
async def analyze_single(text: str):
    return analyze_sentiment(text)

@router.post("/batch", response_model=List[SentimentResult])
async def analyze_batch(texts: List[str]):
    return analyze_batch_sentiment(texts)