from datetime import datetime
from typing import List, Dict, Optional

memory_db = {
    "comments": [],
    "tasks": []
}

next_id = 1

async def get_memory_collection(collection_name: str):
    if collection_name not in memory_db:
        memory_db[collection_name] = []
    return MemoryCollection(collection_name)

class MemoryCollection:
    def __init__(self, name: str):
        self.name = name
        self.data = memory_db[name]
    
    async def insert_one(self, document: dict):
        global next_id
        document = document.copy()
        if "_id" not in document:
            document["_id"] = str(next_id)
            next_id += 1
        self.data.append(document)
        return MockResult(inserted_id=document["_id"])
    
    async def insert_many(self, documents: List[dict]):
        global next_id
        for doc in documents:
            if "_id" not in doc:
                doc["_id"] = str(next_id)
                next_id += 1
            self.data.append(doc)
        return MockResult(inserted_ids=[doc["_id"] for doc in documents])
    
    async def update_one(self, filter: dict, update: dict):
        for i, doc in enumerate(self.data):
            if doc.get("_id") == filter.get("_id"):
                if "$set" in update:
                    doc.update(update["$set"])
                return MockResult(modified_count=1)
        return MockResult(modified_count=0)
    
    async def find(self, filter: dict = None):
        results = []
        for doc in self.data:
            match = True
            if filter:
                for key, value in filter.items():
                    if key == "_id" and doc.get(key) != value:
                        match = False
                    elif key != "_id" and doc.get(key) != value:
                        match = False
            if match:
                results.append(doc.copy())
        return results
    
    async def count_documents(self, filter: dict = None):
        count = 0
        for doc in self.data:
            match = True
            if filter:
                for key, value in filter.items():
                    if doc.get(key) != value:
                        match = False
            if match:
                count += 1
        return count
    
    async def delete_one(self, filter: dict):
        for i, doc in enumerate(self.data):
            if doc.get("_id") == filter.get("_id"):
                del self.data[i]
                return MockResult(deleted_count=1)
        return MockResult(deleted_count=0)

class MockResult:
    def __init__(self, **kwargs):
        for key, value in kwargs.items():
            setattr(self, key, value)