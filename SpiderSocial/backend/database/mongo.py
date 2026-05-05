import os
from dotenv import load_dotenv
from .memory_store import get_memory_collection

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "sentiment_analysis")

use_memory_store = True
database = None

print("Using in-memory storage for data persistence")

async def get_database():
    return database

async def get_collection(collection_name: str):
    return await get_memory_collection(collection_name)