from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime

class Comment(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    platform: str
    content: str
    author: str
    created_at: datetime
    likes: int = 0
    reposts: int = 0
    comments: int = 0
    source_url: str
    sentiment_score: Optional[float] = None
    sentiment_label: Optional[str] = None
    crawled_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True

class SentimentResult(BaseModel):
    text: str
    sentiment_score: float
    sentiment_label: str
    positive_prob: float
    negative_prob: float
    neutral_prob: float

class CrawlTask(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    platform: str
    target_url: str
    status: str = "pending"
    total_count: int = 0
    crawled_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None

class AnalysisResult(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    task_id: str
    total_comments: int
    positive_count: int
    negative_count: int
    neutral_count: int
    avg_sentiment_score: float
    trend_data: List[Dict[str, float]]
    created_at: datetime = Field(default_factory=datetime.utcnow)