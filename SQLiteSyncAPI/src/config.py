import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000/api")
    DB_PATH = os.getenv("DB_PATH", "./data/sync.db")
    SYNC_INTERVAL = int(os.getenv("SYNC_INTERVAL", 30))
    AUTO_RESOLVE_CONFLICTS = os.getenv("AUTO_RESOLVE_CONFLICTS", "true").lower() == "true"
    
    @staticmethod
    def ensure_data_dir():
        data_dir = os.path.dirname(Config.DB_PATH)
        if data_dir and not os.path.exists(data_dir):
            os.makedirs(data_dir)

Config.ensure_data_dir()