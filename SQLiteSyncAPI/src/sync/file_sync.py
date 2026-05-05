import hashlib
import os
from src.database.database import db_manager
from src.database.models import FileChunk
from src.api.client import api_client

class FileSyncEngine:
    CHUNK_SIZE = 64 * 1024
    
    def __init__(self):
        self.session = db_manager.get_session()
    
    def upload_file(self, file_path, file_id=None):
        if not file_id:
            file_id = self._generate_file_id(file_path)
        
        chunks = self._split_file(file_path)
        total_chunks = len(chunks)
        
        for index, chunk_data in enumerate(chunks):
            checksum = self._calculate_checksum(chunk_data)
            
            existing_chunk = self.session.query(FileChunk).filter_by(
                file_id=file_id,
                chunk_index=index
            ).first()
            
            if not existing_chunk or existing_chunk.checksum != checksum:
                file_chunk = FileChunk(
                    file_id=file_id,
                    chunk_index=index,
                    chunk_data=chunk_data,
                    checksum=checksum
                )
                self.session.add(file_chunk)
                self.session.commit()
                
                result = api_client.upload_file_chunk(file_id, index, chunk_data, checksum)
                if result.get('success'):
                    file_chunk.uploaded = True
                    self.session.commit()
        
        return file_id
    
    def download_file(self, file_id, output_path):
        metadata = api_client.get_file_metadata(file_id)
        if 'error' in metadata:
            return False
        
        total_chunks = metadata.get('total_chunks', 0)
        file_data = []
        
        for index in range(total_chunks):
            chunk = api_client.get_file_chunk(file_id, index)
            if 'error' in chunk:
                return False
            
            chunk_data = chunk.get('data', '')
            checksum = chunk.get('checksum', '')
            
            if self._calculate_checksum(chunk_data) != checksum:
                return False
            
            file_data.append(chunk_data)
            
            file_chunk = FileChunk(
                file_id=file_id,
                chunk_index=index,
                chunk_data=chunk_data,
                checksum=checksum,
                uploaded=True
            )
            self.session.add(file_chunk)
            self.session.commit()
        
        with open(output_path, 'wb') as f:
            for chunk in file_data:
                f.write(chunk.encode('latin-1'))
        
        return True
    
    def _split_file(self, file_path):
        chunks = []
        with open(file_path, 'rb') as f:
            while True:
                chunk = f.read(self.CHUNK_SIZE)
                if not chunk:
                    break
                chunks.append(chunk.decode('latin-1'))
        return chunks
    
    def _calculate_checksum(self, data):
        return hashlib.sha256(data.encode('utf-8')).hexdigest()
    
    def _generate_file_id(self, file_path):
        file_stat = os.stat(file_path)
        file_info = f"{file_path}{file_stat.st_mtime}{file_stat.st_size}"
        return hashlib.md5(file_info.encode()).hexdigest()
    
    def close(self):
        self.session.close()