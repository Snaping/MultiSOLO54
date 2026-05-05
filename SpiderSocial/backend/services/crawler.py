import asyncio
import aiohttp
import random
from datetime import datetime, timedelta
from bs4 import BeautifulSoup
from database.mongo import get_collection
from services.sentiment_analyzer import analyze_sentiment

weibo_mock_comments = [
    "这个产品真的很棒，使用体验非常好！",
    "服务态度很差，不会再购买了",
    "一般般吧，没什么特别的感觉",
    "质量很好，物流也快，好评！",
    "价格太贵了，不值这个钱",
    "还可以，符合预期",
    "非常满意，下次还会再来",
    "客服回复很慢，体验不好",
    "整体来说不错，可以推荐",
    "包装很精美，送人很有面子",
    "发货速度快，商品质量好",
    "和描述不符，有点失望",
    "性价比很高，值得购买",
    "售后处理及时，点赞",
    "物流太慢了，等了好几天"
]

douyin_mock_comments = [
    "太好看了吧！",
    "这也太棒了",
    "哈哈哈哈笑死了",
    "这个必须点赞",
    "一般般吧",
    "不太喜欢",
    "强烈推荐！",
    "看哭了",
    "太搞笑了",
    "内容很精彩",
    "支持支持！",
    "感觉一般",
    "有点失望",
    "非常棒的视频",
    "建议大家都看看"
]

async def crawl_weibo_comments_mock(url: str, task):
    collection = await get_collection("comments")
    tasks_collection = await get_collection("tasks")
    
    comments = []
    sample_size = random.randint(5, 15)
    sampled_comments = random.sample(weibo_mock_comments, sample_size)
    
    for content in sampled_comments:
        sentiment = analyze_sentiment(content)
        comment = {
            "platform": "weibo",
            "content": content,
            "author": f"用户{random.randint(1000, 9999)}",
            "created_at": datetime.now() - timedelta(hours=random.randint(0, 24), minutes=random.randint(0, 60)),
            "likes": random.randint(0, 500),
            "reposts": random.randint(0, 100),
            "comments": random.randint(0, 50),
            "source_url": url,
            "sentiment_score": sentiment.sentiment_score,
            "sentiment_label": sentiment.sentiment_label,
            "crawled_at": datetime.now()
        }
        comments.append(comment)
    
    if comments:
        await collection.insert_many(comments)
    
    await tasks_collection.update_one(
        {"_id": task.id},
        {"$set": {
            "status": "completed",
            "total_count": len(comments),
            "crawled_count": len(comments),
            "completed_at": datetime.now()
        }}
    )
    
    return comments

async def crawl_douyin_comments_mock(url: str, task):
    collection = await get_collection("comments")
    tasks_collection = await get_collection("tasks")
    
    comments = []
    sample_size = random.randint(5, 15)
    sampled_comments = random.sample(douyin_mock_comments, sample_size)
    
    for content in sampled_comments:
        sentiment = analyze_sentiment(content)
        comment = {
            "platform": "douyin",
            "content": content,
            "author": f"抖音用户{random.randint(10000, 99999)}",
            "created_at": datetime.now() - timedelta(hours=random.randint(0, 24), minutes=random.randint(0, 60)),
            "likes": random.randint(0, 2000),
            "reposts": random.randint(0, 500),
            "comments": random.randint(0, 200),
            "source_url": url,
            "sentiment_score": sentiment.sentiment_score,
            "sentiment_label": sentiment.sentiment_label,
            "crawled_at": datetime.now()
        }
        comments.append(comment)
    
    if comments:
        await collection.insert_many(comments)
    
    await tasks_collection.update_one(
        {"_id": task.id},
        {"$set": {
            "status": "completed",
            "total_count": len(comments),
            "crawled_count": len(comments),
            "completed_at": datetime.now()
        }}
    )
    
    return comments

async def crawl_weibo_comments(url: str, task):
    collection = await get_collection("comments")
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Cookie": ""
    }
    
    try:
        async with aiohttp.ClientSession(headers=headers) as session:
            async with session.get(url) as response:
                html = await response.text()
                soup = BeautifulSoup(html, "html.parser")
                
                comments = []
                for item in soup.select(".comment-item"):
                    content = item.select_one(".comment-text").get_text(strip=True) if item.select_one(".comment-text") else ""
                    author = item.select_one(".comment-user").get_text(strip=True) if item.select_one(".comment-user") else ""
                    time_str = item.select_one(".comment-time").get_text(strip=True) if item.select_one(".comment-time") else ""
                    likes = int(item.select_one(".comment-like").get_text(strip=True)) if item.select_one(".comment-like") else 0
                    
                    if content:
                        sentiment = analyze_sentiment(content)
                        comment = {
                            "platform": "weibo",
                            "content": content,
                            "author": author,
                            "created_at": datetime.now(),
                            "likes": likes,
                            "reposts": 0,
                            "comments": 0,
                            "source_url": url,
                            "sentiment_score": sentiment.sentiment_score,
                            "sentiment_label": sentiment.sentiment_label,
                            "crawled_at": datetime.now()
                        }
                        comments.append(comment)
                
                if comments:
                    await collection.insert_many(comments)
                    task.total_count = len(comments)
                    task.crawled_count = len(comments)
                    task.status = "completed"
                    task.completed_at = datetime.now()
                
    except Exception as e:
        task.status = "failed"
        print(f"爬取微博评论失败: {e}")

async def crawl_douyin_comments(url: str, task):
    collection = await get_collection("comments")
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://www.douyin.com/",
        "Cookie": ""
    }
    
    try:
        video_id = url.split("/")[-1].split("?")[0] if "/video/" in url else ""
        api_url = f"https://www.douyin.com/aweme/v1/web/comment/list/?aweme_id={video_id}&cursor=0&count=20"
        
        async with aiohttp.ClientSession(headers=headers) as session:
            async with session.get(api_url) as response:
                data = await response.json()
                
                comments = []
                for comment in data.get("comments", []):
                    content = comment.get("text", "")
                    author = comment.get("user", {}).get("nickname", "")
                    created_at = datetime.fromtimestamp(comment.get("create_time", 0))
                    likes = comment.get("digg_count", 0)
                    replies = comment.get("reply_comment_total", 0)
                    
                    if content:
                        sentiment = analyze_sentiment(content)
                        comment_doc = {
                            "platform": "douyin",
                            "content": content,
                            "author": author,
                            "created_at": created_at,
                            "likes": likes,
                            "reposts": 0,
                            "comments": replies,
                            "source_url": url,
                            "sentiment_score": sentiment.sentiment_score,
                            "sentiment_label": sentiment.sentiment_label,
                            "crawled_at": datetime.now()
                        }
                        comments.append(comment_doc)
                
                if comments:
                    await collection.insert_many(comments)
                    task.total_count = len(comments)
                    task.crawled_count = len(comments)
                    task.status = "completed"
                    task.completed_at = datetime.now()
                
    except Exception as e:
        task.status = "failed"
        print(f"爬取抖音评论失败: {e}")