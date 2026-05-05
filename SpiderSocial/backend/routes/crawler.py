from fastapi import APIRouter, Body
from services.crawler import crawl_weibo_comments_mock, crawl_douyin_comments_mock

router = APIRouter()

@router.post("/weibo")
async def crawl_weibo(url: str = Body(..., embed=True)):
    class MockTask:
        def __init__(self):
            self.id = "mock_task"
    
    task = MockTask()
    comments = await crawl_weibo_comments_mock(url, task)
    return {"message": "微博评论爬取完成", "count": len(comments)}

@router.post("/douyin")
async def crawl_douyin(url: str = Body(..., embed=True)):
    class MockTask:
        def __init__(self):
            self.id = "mock_task"
    
    task = MockTask()
    comments = await crawl_douyin_comments_mock(url, task)
    return {"message": "抖音评论爬取完成", "count": len(comments)}

@router.get("/tasks")
async def get_tasks():
    return {"tasks": []}