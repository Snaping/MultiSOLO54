import asyncio
from services.sentiment_analyzer import load_model

async def main():
    print("加载情感分析模型...")
    load_model()
    print("模型加载完成")
    
    from main import app
    import uvicorn
    
    config = uvicorn.Config(app, host="0.0.0.0", port=8000)
    server = uvicorn.Server(config)
    await server.serve()

if __name__ == "__main__":
    asyncio.run(main())