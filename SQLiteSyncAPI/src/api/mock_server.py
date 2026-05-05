from flask import Flask, request, jsonify
from datetime import datetime
import uuid
import threading
import time

class MockApiServer:
    def __init__(self):
        self.app = Flask(__name__)
        self.data = {
            'users': {},
            'products': {},
            'orders': {}
        }
        self.changes = []
        self.setup_routes()
        self.server_thread = None
        self.running = False
        
        self._init_sample_data()
    
    def _init_sample_data(self):
        user1 = {
            'id': str(uuid.uuid4()),
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '1234567890',
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat(),
            'version': 1,
            'deleted': False
        }
        self.data['users'][user1['id']] = user1
        self.changes.append({
            'id': str(uuid.uuid4()),
            'entity_type': 'user',
            'entity_id': user1['id'],
            'operation': 'create',
            'data': user1,
            'version': 1,
            'timestamp': user1['created_at']
        })
        
        product1 = {
            'id': str(uuid.uuid4()),
            'name': 'Sample Product',
            'description': 'A sample product',
            'price': 100,
            'stock': 10,
            'category': 'Electronics',
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat(),
            'version': 1,
            'deleted': False
        }
        self.data['products'][product1['id']] = product1
        self.changes.append({
            'id': str(uuid.uuid4()),
            'entity_type': 'product',
            'entity_id': product1['id'],
            'operation': 'create',
            'data': product1,
            'version': 1,
            'timestamp': product1['created_at']
        })
    
    def setup_routes(self):
        @self.app.route('/api/ping', methods=['GET'])
        def ping():
            return jsonify({'status': 'ok'})
        
        @self.app.route('/api/changes', methods=['GET'])
        def get_changes():
            since = request.args.get('since')
            if since:
                filtered = [c for c in self.changes if c['timestamp'] > since]
            else:
                filtered = self.changes.copy()
            return jsonify({'data': filtered})
        
        @self.app.route('/api/sync', methods=['POST'])
        def sync():
            data = request.get_json()
            changes = data.get('changes', [])
            synced_ids = []
            conflicts = []
            
            for change in changes:
                entity_type = change['entity_type']
                entity_id = change['entity_id']
                operation = change['operation']
                version = change.get('version', 1)
                
                if entity_type not in self.data:
                    self.data[entity_type] = {}
                
                existing = self.data[entity_type].get(entity_id)
                
                if existing:
                    if existing['version'] < version:
                        self._apply_change(entity_type, change)
                        synced_ids.append(change['id'])
                    elif existing['version'] > version:
                        conflicts.append({
                            'entity_type': entity_type,
                            'entity_id': entity_id,
                            'remote_data': existing,
                            'remote_version': existing['version']
                        })
                    else:
                        synced_ids.append(change['id'])
                else:
                    self._apply_change(entity_type, change)
                    synced_ids.append(change['id'])
            
            return jsonify({'synced_ids': synced_ids, 'conflicts': conflicts})
        
        @self.app.route('/api/users', methods=['GET'])
        def get_users():
            return jsonify(list(self.data['users'].values()))
        
        @self.app.route('/api/products', methods=['GET'])
        def get_products():
            return jsonify(list(self.data['products'].values()))
        
        @self.app.route('/api/orders', methods=['GET'])
        def get_orders():
            return jsonify(list(self.data['orders'].values()))
        
        @self.app.route('/api/files/<file_id>/chunks/<int:chunk_index>', methods=['GET', 'POST'])
        def file_chunks(file_id, chunk_index):
            if request.method == 'GET':
                return jsonify({
                    'data': 'sample chunk data',
                    'checksum': 'abc123'
                })
            else:
                return jsonify({'success': True})
        
        @self.app.route('/api/files/<file_id>', methods=['GET'])
        def get_file_metadata(file_id):
            return jsonify({
                'file_id': file_id,
                'total_chunks': 1,
                'size': 1024
            })
    
    def _apply_change(self, entity_type, change):
        data = change['data'].copy()
        data['updated_at'] = datetime.utcnow().isoformat()
        data['version'] = data.get('version', 1) + 1
        self.data[entity_type][change['entity_id']] = data
        
        self.changes.append({
            'id': str(uuid.uuid4()),
            'entity_type': entity_type,
            'entity_id': change['entity_id'],
            'operation': change['operation'],
            'data': data,
            'version': data['version'],
            'timestamp': data['updated_at']
        })
    
    def start(self, port=8000):
        if not self.running:
            self.running = True
            self.server_thread = threading.Thread(
                target=self.app.run,
                kwargs={'port': port, 'debug': False, 'use_reloader': False}
            )
            self.server_thread.daemon = True
            self.server_thread.start()
            time.sleep(1)
            return True
        return False
    
    def stop(self):
        self.running = False
        if self.server_thread:
            self.server_thread.join()

if __name__ == '__main__':
    server = MockApiServer()
    server.start()
    print("Mock API server running on http://localhost:8000")
    while True:
        time.sleep(1)