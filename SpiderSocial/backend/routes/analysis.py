from fastapi import APIRouter
from typing import List, Optional
from datetime import datetime
from database.mongo import get_collection

router = APIRouter()

@router.get("/comments")
async def get_comments(
    platform: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 20
):
    collection = await get_collection("comments")
    query = {}
    if platform:
        query["platform"] = platform
    
    all_comments = await collection.find(query)
    total = len(all_comments)
    
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    comments = all_comments[start_idx:end_idx]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": comments
    }

@router.get("/sentiment-stats")
async def get_sentiment_stats(platform: Optional[str] = None):
    collection = await get_collection("comments")
    query = {}
    if platform:
        query["platform"] = platform
    
    comments = await collection.find(query)
    
    stats = {"positive": 0, "negative": 0, "neutral": 0}
    for comment in comments:
        label = comment.get("sentiment_label", "neutral")
        if label in stats:
            stats[label] += 1
    
    result = [{"_id": k, "count": v} for k, v in stats.items()]
    return {"stats": result}

@router.get("/trend")
async def get_sentiment_trend(platform: Optional[str] = None):
    collection = await get_collection("comments")
    query = {}
    if platform:
        query["platform"] = platform
    
    comments = await collection.find(query)
    
    trend_data = {}
    for comment in comments:
        created_at = comment.get("created_at")
        if created_at:
            date_str = created_at.strftime("%Y-%m-%d") if hasattr(created_at, 'strftime') else "unknown"
        else:
            date_str = "unknown"
        
        if date_str not in trend_data:
            trend_data[date_str] = {"positive": 0, "negative": 0, "neutral": 0, "total": 0, "sum_score": 0}
        
        label = comment.get("sentiment_label", "neutral")
        if label in trend_data[date_str]:
            trend_data[date_str][label] += 1
        trend_data[date_str]["total"] += 1
        trend_data[date_str]["sum_score"] += comment.get("sentiment_score", 0)
    
    result = []
    for date_str in sorted(trend_data.keys()):
        data = trend_data[date_str]
        avg_score = data["sum_score"] / data["total"] if data["total"] > 0 else 0
        result.append({
            "_id": date_str,
            "avg_score": avg_score,
            "count": data["total"],
            "positive": data["positive"],
            "negative": data["negative"],
            "neutral": data["neutral"]
        })
    
    return {"trend": result}

@router.delete("/comments/{comment_id}")
async def delete_comment(comment_id: str):
    collection = await get_collection("comments")
    result = await collection.delete_one({"_id": comment_id})
    if result.deleted_count:
        return {"message": "删除成功"}
    return {"message": "未找到该评论"}