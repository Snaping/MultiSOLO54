import json
from datetime import datetime
import uuid

class CRDTConflictResolver:
    @staticmethod
    def resolve(local_data, remote_data, local_version, remote_version):
        if local_version > remote_version:
            return local_data, 'local'
        elif remote_version > local_version:
            return remote_data, 'remote'
        else:
            return CRDTConflictResolver._merge_data(local_data, remote_data), 'merged'
    
    @staticmethod
    def _merge_data(local, remote):
        merged = {}
        
        for key in set(local.keys()).union(remote.keys()):
            local_val = local.get(key)
            remote_val = remote.get(key)
            
            if key == 'updated_at':
                merged[key] = max(local_val, remote_val) if local_val and remote_val else local_val or remote_val
            elif key == 'created_at':
                merged[key] = min(local_val, remote_val) if local_val and remote_val else local_val or remote_val
            elif isinstance(local_val, dict) and isinstance(remote_val, dict):
                merged[key] = CRDTConflictResolver._merge_data(local_val, remote_val)
            elif isinstance(local_val, list) and isinstance(remote_val, list):
                merged[key] = CRDTConflictResolver._merge_lists(local_val, remote_val)
            elif local_val is None:
                merged[key] = remote_val
            elif remote_val is None:
                merged[key] = local_val
            elif local_val == remote_val:
                merged[key] = local_val
            else:
                merged[key] = remote_val
        
        return merged
    
    @staticmethod
    def _merge_lists(list1, list2):
        merged = []
        seen = set()
        
        for item in list1 + list2:
            item_key = json.dumps(item, sort_keys=True) if isinstance(item, dict) else str(item)
            if item_key not in seen:
                seen.add(item_key)
                merged.append(item)
        
        return merged
    
    @staticmethod
    def generate_id():
        return str(uuid.uuid4())
    
    @staticmethod
    def get_timestamp():
        return datetime.utcnow().isoformat()
    
    @staticmethod
    def compare_versions(local_version, remote_version):
        if local_version > remote_version:
            return 'local_newer'
        elif remote_version > local_version:
            return 'remote_newer'
        return 'equal'