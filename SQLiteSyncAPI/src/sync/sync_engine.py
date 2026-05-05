from datetime import datetime
from src.database.database import db_manager
from src.database.models import SyncRecord, ConflictRecord, SyncMetadata, FileChunk
from src.api.client import api_client
from src.crdt.crdt import CRDTConflictResolver
from src.config import Config

class SyncEngine:
    def __init__(self):
        self.session = db_manager.get_session()
        self.metadata = SyncMetadata.get_or_create(self.session)
    
    def sync(self):
        self.metadata.sync_status = 'syncing'
        self.session.commit()
        
        try:
            self._upload_local_changes()
            self._download_remote_changes()
            self.metadata.last_sync_time = datetime.utcnow()
            self.metadata.last_sync_success = True
            return True
        except Exception as e:
            self.metadata.last_sync_success = False
            return False
        finally:
            self.metadata.sync_status = 'idle'
            self.session.commit()
    
    def _upload_local_changes(self):
        unsynced = self.session.query(SyncRecord).filter_by(synced=False).all()
        changes = []
        
        for record in unsynced:
            changes.append({
                'id': record.id,
                'entity_type': record.entity_type,
                'entity_id': record.entity_id,
                'operation': record.operation,
                'data': record.data,
                'version': record.local_version,
                'timestamp': record.timestamp.isoformat()
            })
        
        if changes:
            result = api_client.send_changes(changes)
            if 'synced_ids' in result:
                for sync_id in result['synced_ids']:
                    record = self.session.query(SyncRecord).get(sync_id)
                    if record:
                        record.synced = True
                        self.session.commit()
            
            if 'conflicts' in result:
                self._handle_conflicts(result['conflicts'])
    
    def _download_remote_changes(self):
        last_sync = self.metadata.last_sync_time
        result = api_client.get_changes(last_sync)
        
        if 'error' in result:
            return
        
        for change in result.get('data', []):
            self._apply_remote_change(change)
    
    def _apply_remote_change(self, change):
        local_record = self.session.query(SyncRecord).filter_by(
            entity_type=change['entity_type'],
            entity_id=change['entity_id']
        ).order_by(SyncRecord.timestamp.desc()).first()
        
        local_version = local_record.local_version if local_record else 0
        remote_version = change.get('version', 1)
        
        comparison = CRDTConflictResolver.compare_versions(local_version, remote_version)
        
        if comparison == 'remote_newer':
            self._apply_change(change)
        elif comparison == 'equal':
            pass
        elif comparison == 'local_newer':
            if Config.AUTO_RESOLVE_CONFLICTS:
                resolved_data, source = CRDTConflictResolver.resolve(
                    local_record.data,
                    change['data'],
                    local_version,
                    remote_version
                )
                change['data'] = resolved_data
                self._apply_change(change)
                self._resolve_conflict(change['entity_type'], change['entity_id'], local_record.data, change['data'], local_version, remote_version, 'auto')
            else:
                self._create_conflict(change['entity_type'], change['entity_id'], local_record.data, change['data'], local_version, remote_version)
    
    def _apply_change(self, change):
        record = SyncRecord(
            entity_type=change['entity_type'],
            entity_id=change['entity_id'],
            operation=change['operation'],
            data=change['data'],
            server_version=change.get('version', 1),
            local_version=change.get('version', 1),
            synced=True
        )
        self.session.add(record)
        self.session.commit()
    
    def _handle_conflicts(self, conflicts):
        for conflict in conflicts:
            local_record = self.session.query(SyncRecord).filter_by(
                entity_type=conflict['entity_type'],
                entity_id=conflict['entity_id']
            ).first()
            
            if local_record:
                if Config.AUTO_RESOLVE_CONFLICTS:
                    resolved_data, source = CRDTConflictResolver.resolve(
                        local_record.data,
                        conflict['remote_data'],
                        local_record.local_version,
                        conflict['remote_version']
                    )
                    local_record.data = resolved_data
                    local_record.synced = True
                    self.session.commit()
                    self._resolve_conflict(conflict['entity_type'], conflict['entity_id'], local_record.data, conflict['remote_data'], local_record.local_version, conflict['remote_version'], 'auto')
                else:
                    self._create_conflict(conflict['entity_type'], conflict['entity_id'], local_record.data, conflict['remote_data'], local_record.local_version, conflict['remote_version'])
    
    def _create_conflict(self, entity_type, entity_id, local_data, remote_data, local_version, remote_version):
        existing_conflict = self.session.query(ConflictRecord).filter_by(
            entity_type=entity_type,
            entity_id=entity_id,
            resolved=False
        ).first()
        
        if not existing_conflict:
            conflict = ConflictRecord(
                entity_type=entity_type,
                entity_id=entity_id,
                local_data=local_data,
                remote_data=remote_data,
                local_version=local_version,
                remote_version=remote_version
            )
            self.session.add(conflict)
            self.session.commit()
            self.metadata.total_conflicts += 1
            self.session.commit()
    
    def _resolve_conflict(self, entity_type, entity_id, local_data, remote_data, local_version, remote_version, resolved_by):
        conflict = self.session.query(ConflictRecord).filter_by(
            entity_type=entity_type,
            entity_id=entity_id,
            resolved=False
        ).first()
        
        if conflict:
            conflict.resolved = True
            conflict.resolved_by = resolved_by
            conflict.resolved_at = datetime.utcnow()
            self.session.commit()
            self.metadata.total_conflicts -= 1
            self.session.commit()
    
    def add_local_change(self, entity_type, entity_id, operation, data):
        record = SyncRecord(
            entity_type=entity_type,
            entity_id=entity_id,
            operation=operation,
            data=data
        )
        self.session.add(record)
        self.session.commit()
    
    def get_conflicts(self):
        return self.session.query(ConflictRecord).filter_by(resolved=False).all()
    
    def resolve_conflict_manually(self, conflict_id, resolution):
        conflict = self.session.query(ConflictRecord).get(conflict_id)
        if conflict:
            if resolution == 'local':
                self.add_local_change(conflict.entity_type, conflict.entity_id, 'update', conflict.local_data)
            elif resolution == 'remote':
                self._apply_change({
                    'entity_type': conflict.entity_type,
                    'entity_id': conflict.entity_id,
                    'operation': 'update',
                    'data': conflict.remote_data,
                    'version': conflict.remote_version
                })
            elif resolution == 'merge':
                merged_data, _ = CRDTConflictResolver.resolve(
                    conflict.local_data,
                    conflict.remote_data,
                    conflict.local_version,
                    conflict.remote_version
                )
                self.add_local_change(conflict.entity_type, conflict.entity_id, 'update', merged_data)
            
            conflict.resolved = True
            conflict.resolved_by = 'manual'
            conflict.resolved_at = datetime.utcnow()
            self.session.commit()
            self.metadata.total_conflicts -= 1
            self.session.commit()
    
    def get_sync_status(self):
        return {
            'status': self.metadata.sync_status,
            'last_sync_time': self.metadata.last_sync_time,
            'last_sync_success': self.metadata.last_sync_success,
            'total_records_synced': self.metadata.total_records_synced,
            'total_conflicts': self.metadata.total_conflicts
        }
    
    def close(self):
        self.session.close()