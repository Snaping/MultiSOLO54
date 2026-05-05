import requests
from src.config import Config

class ApiClient:
    def __init__(self):
        self.base_url = Config.API_BASE_URL
        self.session = requests.Session()
    
    def get_changes(self, last_sync_time=None):
        params = {}
        if last_sync_time:
            params['since'] = last_sync_time.isoformat()
        try:
            response = self.session.get(f"{self.base_url}/changes", params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {'error': str(e), 'data': []}
    
    def send_changes(self, changes):
        try:
            response = self.session.post(f"{self.base_url}/sync", json={'changes': changes})
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {'error': str(e), 'synced_ids': [], 'conflicts': []}
    
    def get_file_chunk(self, file_id, chunk_index):
        try:
            response = self.session.get(f"{self.base_url}/files/{file_id}/chunks/{chunk_index}")
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {'error': str(e)}
    
    def upload_file_chunk(self, file_id, chunk_index, chunk_data, checksum):
        try:
            response = self.session.post(
                f"{self.base_url}/files/{file_id}/chunks/{chunk_index}",
                json={'data': chunk_data, 'checksum': checksum}
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {'error': str(e), 'success': False}
    
    def get_file_metadata(self, file_id):
        try:
            response = self.session.get(f"{self.base_url}/files/{file_id}")
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            return {'error': str(e)}
    
    def ping(self):
        try:
            response = self.session.get(f"{self.base_url}/ping")
            return response.status_code == 200
        except requests.exceptions.RequestException:
            return False

api_client = ApiClient()