from sqlalchemy import Column, String, Text, DateTime, Boolean, Integer, JSON
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import uuid

Base = declarative_base()

class SyncRecord(Base):
    __tablename__ = 'sync_records'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(36), nullable=False)
    operation = Column(String(10), nullable=False)
    data = Column(JSON, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    synced = Column(Boolean, default=False)
    server_version = Column(Integer, default=0)
    local_version = Column(Integer, default=1)
    
    __table_args__ = (
        {'sqlite_autoincrement': False},
    )

class ConflictRecord(Base):
    __tablename__ = 'conflicts'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(36), nullable=False)
    local_data = Column(JSON, nullable=False)
    remote_data = Column(JSON, nullable=False)
    local_version = Column(Integer, nullable=False)
    remote_version = Column(Integer, nullable=False)
    resolved = Column(Boolean, default=False)
    resolved_by = Column(String(50))
    resolved_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)

class FileChunk(Base):
    __tablename__ = 'file_chunks'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    file_id = Column(String(36), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    chunk_data = Column(Text, nullable=False)
    checksum = Column(String(64), nullable=False)
    uploaded = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class SyncMetadata(Base):
    __tablename__ = 'sync_metadata'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    last_sync_time = Column(DateTime)
    last_sync_success = Column(Boolean, default=False)
    sync_status = Column(String(20), default='idle')
    total_records_synced = Column(Integer, default=0)
    total_conflicts = Column(Integer, default=0)
    
    @staticmethod
    def get_or_create(session):
        meta = session.query(SyncMetadata).first()
        if not meta:
            meta = SyncMetadata()
            session.add(meta)
            session.commit()
        return meta

class User(Base):
    __tablename__ = 'users'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    phone = Column(String(20))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
    version = Column(Integer, default=1)
    deleted = Column(Boolean, default=False)

class Product(Base):
    __tablename__ = 'products'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(200), nullable=False)
    description = Column(Text)
    price = Column(Integer, nullable=False)
    stock = Column(Integer, default=0)
    category = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
    version = Column(Integer, default=1)
    deleted = Column(Boolean, default=False)

class Order(Base):
    __tablename__ = 'orders'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False)
    status = Column(String(20), default='pending')
    total_amount = Column(Integer, nullable=False)
    items = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
    version = Column(Integer, default=1)
    deleted = Column(Boolean, default=False)