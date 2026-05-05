from models.schemas import SentimentResult
from typing import List
import random

positive_words = ["棒", "好", "赞", "优秀", "喜欢", "满意", "推荐", "精彩", "好看", "太棒", "不错", "完美", "开心", "高兴", "成功", "好评", "支持", "给力", "厉害"]
negative_words = ["差", "烂", "糟糕", "失望", "不好", "讨厌", "失败", "垃圾", "浪费", "慢", "贵", "不值", "恶心", "差", "失望", "差", "差"]

def analyze_sentiment(text: str) -> SentimentResult:
    pos_count = sum(1 for word in positive_words if word in text)
    neg_count = sum(1 for word in negative_words if word in text)
    
    if pos_count > neg_count:
        label = "positive"
        score = 0.7 + random.random() * 0.3
    elif neg_count > pos_count:
        label = "negative"
        score = 0.7 + random.random() * 0.3
    else:
        label = "neutral"
        score = 0.5 + random.random() * 0.3
    
    positive_prob = 0.0
    negative_prob = 0.0
    neutral_prob = 0.0
    
    if label == "positive":
        positive_prob = score
        negative_prob = (1 - score) / 2
        neutral_prob = (1 - score) / 2
    elif label == "negative":
        negative_prob = score
        positive_prob = (1 - score) / 2
        neutral_prob = (1 - score) / 2
    else:
        neutral_prob = score
        positive_prob = (1 - score) / 2
        negative_prob = (1 - score) / 2
    
    return SentimentResult(
        text=text,
        sentiment_score=score if label == "positive" else -score if label == "negative" else 0,
        sentiment_label=label,
        positive_prob=positive_prob,
        negative_prob=negative_prob,
        neutral_prob=neutral_prob
    )

def analyze_batch_sentiment(texts: List[str]) -> List[SentimentResult]:
    results = []
    for text in texts:
        results.append(analyze_sentiment(text))
    return results