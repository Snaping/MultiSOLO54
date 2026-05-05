from .crawler import router as crawler_router
from .sentiment import router as sentiment_router
from .analysis import router as analysis_router

router = [crawler_router, sentiment_router, analysis_router]

__all__ = ["router", "crawler_router", "sentiment_router", "analysis_router"]