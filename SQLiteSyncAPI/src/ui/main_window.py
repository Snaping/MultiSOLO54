from PyQt6.QtWidgets import (QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
                             QPushButton, QLabel, QListWidget, QListWidgetItem,
                             QProgressBar, QTextEdit, QComboBox, QSplitter,
                             QMessageBox, QFileDialog, QGroupBox, QStatusBar,
                             QTabWidget, QTableWidget, QTableWidgetItem,
                             QLineEdit, QGridLayout, QDialog)
from PyQt6.QtCore import Qt, QTimer, pyqtSignal, QThread
from PyQt6.QtGui import QAction
from src.sync.sync_engine import SyncEngine
from src.sync.file_sync import FileSyncEngine
from src.api.client import api_client
from src.api.mock_server import MockApiServer
from src.ui.config_dialog import ConfigDialog
from src.database.database import db_manager
from src.database.models import User, Product, Order
from datetime import datetime
import uuid

class SyncThread(QThread):
    sync_finished = pyqtSignal(bool)
    sync_error = pyqtSignal(str)
    
    def run(self):
        try:
            engine = SyncEngine()
            result = engine.sync()
            engine.close()
            self.sync_finished.emit(result)
        except Exception as e:
            self.sync_error.emit(str(e))

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("SQLite Sync Client")
        self.setGeometry(100, 100, 1200, 700)
        
        self.sync_engine = SyncEngine()
        self.file_sync_engine = FileSyncEngine()
        self.mock_server = MockApiServer()
        self.mock_server_running = False
        
        self.init_ui()
        self.start_auto_sync()
    
    def init_ui(self):
        menubar = self.menuBar()
        file_menu = menubar.addMenu("File")
        settings_action = QAction("Settings", self)
        settings_action.triggered.connect(self.open_settings)
        file_menu.addAction(settings_action)
        
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        layout = QHBoxLayout(central_widget)
        
        left_panel = QWidget()
        left_layout = QVBoxLayout(left_panel)
        
        status_group = QGroupBox("Sync Status")
        status_layout = QVBoxLayout(status_group)
        self.status_label = QLabel("Status: Idle")
        self.last_sync_label = QLabel("Last Sync: Never")
        self.conflict_count_label = QLabel("Conflicts: 0")
        status_layout.addWidget(self.status_label)
        status_layout.addWidget(self.last_sync_label)
        status_layout.addWidget(self.conflict_count_label)
        left_layout.addWidget(status_group)
        
        control_group = QGroupBox("Controls")
        control_layout = QVBoxLayout(control_group)
        
        self.sync_button = QPushButton("Sync Now")
        self.sync_button.clicked.connect(self.start_sync)
        control_layout.addWidget(self.sync_button)
        
        self.mock_server_button = QPushButton("Start Mock Server")
        self.mock_server_button.clicked.connect(self.toggle_mock_server)
        control_layout.addWidget(self.mock_server_button)
        
        self.upload_button = QPushButton("Upload File")
        self.upload_button.clicked.connect(self.upload_file)
        control_layout.addWidget(self.upload_button)
        
        self.download_button = QPushButton("Download File")
        self.download_button.clicked.connect(self.download_file)
        control_layout.addWidget(self.download_button)
        
        self.settings_button = QPushButton("Settings")
        self.settings_button.clicked.connect(self.open_settings)
        control_layout.addWidget(self.settings_button)
        
        left_layout.addWidget(control_group)
        
        connection_group = QGroupBox("Connection")
        connection_layout = QVBoxLayout(connection_group)
        self.connection_status = QLabel("Connecting...")
        self.test_connection_button = QPushButton("Test Connection")
        self.test_connection_button.clicked.connect(self.test_connection)
        connection_layout.addWidget(self.connection_status)
        connection_layout.addWidget(self.test_connection_button)
        left_layout.addWidget(connection_group)
        
        left_panel.setMinimumWidth(220)
        layout.addWidget(left_panel)
        
        right_panel = QWidget()
        right_layout = QVBoxLayout(right_panel)
        
        tab_widget = QTabWidget()
        
        data_tab = QWidget()
        data_layout = QVBoxLayout(data_tab)
        self.data_type_combo = QComboBox()
        self.data_type_combo.addItems(["Users", "Products", "Orders"])
        self.data_type_combo.currentTextChanged.connect(self.load_data)
        data_layout.addWidget(self.data_type_combo)
        
        self.data_table = QTableWidget()
        data_layout.addWidget(self.data_table)
        
        data_buttons_layout = QHBoxLayout()
        self.add_data_button = QPushButton("Add")
        self.add_data_button.clicked.connect(self.add_data)
        self.edit_data_button = QPushButton("Edit")
        self.edit_data_button.clicked.connect(self.edit_data)
        self.delete_data_button = QPushButton("Delete")
        self.delete_data_button.clicked.connect(self.delete_data)
        data_buttons_layout.addWidget(self.add_data_button)
        data_buttons_layout.addWidget(self.edit_data_button)
        data_buttons_layout.addWidget(self.delete_data_button)
        data_layout.addLayout(data_buttons_layout)
        tab_widget.addTab(data_tab, "Data")
        
        conflicts_tab = QWidget()
        conflicts_layout = QVBoxLayout(conflicts_tab)
        self.conflicts_list = QListWidget()
        conflicts_layout.addWidget(self.conflicts_list)
        
        conflict_actions_layout = QHBoxLayout()
        self.resolve_local_button = QPushButton("Resolve with Local")
        self.resolve_local_button.clicked.connect(lambda: self.resolve_conflict('local'))
        self.resolve_remote_button = QPushButton("Resolve with Remote")
        self.resolve_remote_button.clicked.connect(lambda: self.resolve_conflict('remote'))
        self.resolve_merge_button = QPushButton("Merge Both")
        self.resolve_merge_button.clicked.connect(lambda: self.resolve_conflict('merge'))
        conflict_actions_layout.addWidget(self.resolve_local_button)
        conflict_actions_layout.addWidget(self.resolve_remote_button)
        conflict_actions_layout.addWidget(self.resolve_merge_button)
        conflicts_layout.addLayout(conflict_actions_layout)
        tab_widget.addTab(conflicts_tab, "Conflicts")
        
        log_tab = QWidget()
        log_layout = QVBoxLayout(log_tab)
        self.log_text = QTextEdit()
        self.log_text.setReadOnly(True)
        log_layout.addWidget(self.log_text)
        tab_widget.addTab(log_tab, "Log")
        
        right_layout.addWidget(tab_widget)
        layout.addWidget(right_panel)
        
        self.status_bar = QStatusBar()
        self.setStatusBar(self.status_bar)
        
        self.update_status()
        self.load_data()
        self.load_conflicts()
    
    def open_settings(self):
        dialog = ConfigDialog(self)
        dialog.exec()
    
    def toggle_mock_server(self):
        if not self.mock_server_running:
            if self.mock_server.start():
                self.mock_server_running = True
                self.mock_server_button.setText("Stop Mock Server")
                self.log_text.append(f"[{self.get_timestamp()}] Mock server started on http://localhost:8000")
                self.test_connection()
            else:
                self.log_text.append(f"[{self.get_timestamp()}] Failed to start mock server")
        else:
            self.mock_server.stop()
            self.mock_server_running = False
            self.mock_server_button.setText("Start Mock Server")
            self.log_text.append(f"[{self.get_timestamp()}] Mock server stopped")
    
    def start_sync(self):
        if self.sync_button.text() == "Sync Now":
            self.sync_button.setText("Cancel")
            self.status_label.setText("Status: Syncing...")
            self.log_text.append(f"[{self.get_timestamp()}] Starting sync...")
            
            self.sync_thread = SyncThread()
            self.sync_thread.sync_finished.connect(self.on_sync_finished)
            self.sync_thread.sync_error.connect(self.on_sync_error)
            self.sync_thread.start()
    
    def on_sync_finished(self, success):
        self.sync_button.setText("Sync Now")
        if success:
            self.status_label.setText("Status: Synced")
            self.log_text.append(f"[{self.get_timestamp()}] Sync completed successfully")
        else:
            self.status_label.setText("Status: Sync Failed")
            self.log_text.append(f"[{self.get_timestamp()}] Sync failed")
        self.update_status()
        self.load_conflicts()
        self.load_data()
    
    def on_sync_error(self, error):
        self.sync_button.setText("Sync Now")
        self.status_label.setText("Status: Error")
        self.log_text.append(f"[{self.get_timestamp()}] Sync error: {error}")
    
    def start_auto_sync(self):
        self.timer = QTimer()
        self.timer.timeout.connect(self.auto_sync)
        self.timer.start(30000)
    
    def auto_sync(self):
        if self.status_label.text() == "Status: Idle":
            self.start_sync()
    
    def test_connection(self):
        self.connection_status.setText("Testing...")
        if api_client.ping():
            self.connection_status.setText("Connected")
            self.log_text.append(f"[{self.get_timestamp()}] Connection test successful")
        else:
            self.connection_status.setText("Disconnected")
            self.log_text.append(f"[{self.get_timestamp()}] Connection test failed")
    
    def upload_file(self):
        file_path, _ = QFileDialog.getOpenFileName(self, "Select File to Upload")
        if file_path:
            try:
                file_id = self.file_sync_engine.upload_file(file_path)
                self.log_text.append(f"[{self.get_timestamp()}] File uploaded: {file_path} (ID: {file_id})")
            except Exception as e:
                self.log_text.append(f"[{self.get_timestamp()}] Upload failed: {str(e)}")
    
    def download_file(self):
        file_id, ok = QFileDialog.getSaveFileName(self, "Save File As")
        if ok and file_id:
            try:
                success = self.file_sync_engine.download_file(file_id, file_id)
                if success:
                    self.log_text.append(f"[{self.get_timestamp()}] File downloaded: {file_id}")
                else:
                    self.log_text.append(f"[{self.get_timestamp()}] Download failed")
            except Exception as e:
                self.log_text.append(f"[{self.get_timestamp()}] Download failed: {str(e)}")
    
    def load_data(self):
        data_type = self.data_type_combo.currentText().lower()
        session = db_manager.get_session()
        
        try:
            if data_type == "users":
                records = session.query(User).filter_by(deleted=False).all()
                columns = ["ID", "Name", "Email", "Phone", "Created At", "Version"]
            elif data_type == "products":
                records = session.query(Product).filter_by(deleted=False).all()
                columns = ["ID", "Name", "Description", "Price", "Stock", "Category", "Created At", "Version"]
            elif data_type == "orders":
                records = session.query(Order).filter_by(deleted=False).all()
                columns = ["ID", "User ID", "Status", "Total Amount", "Created At", "Version"]
            
            self.data_table.setRowCount(0)
            self.data_table.setColumnCount(len(columns))
            self.data_table.setHorizontalHeaderLabels(columns)
            
            for row, record in enumerate(records):
                self.data_table.insertRow(row)
                if data_type == "users":
                    self.data_table.setItem(row, 0, QTableWidgetItem(record.id))
                    self.data_table.setItem(row, 1, QTableWidgetItem(record.name))
                    self.data_table.setItem(row, 2, QTableWidgetItem(record.email))
                    self.data_table.setItem(row, 3, QTableWidgetItem(record.phone or ""))
                    self.data_table.setItem(row, 4, QTableWidgetItem(str(record.created_at)))
                    self.data_table.setItem(row, 5, QTableWidgetItem(str(record.version)))
                elif data_type == "products":
                    self.data_table.setItem(row, 0, QTableWidgetItem(record.id))
                    self.data_table.setItem(row, 1, QTableWidgetItem(record.name))
                    self.data_table.setItem(row, 2, QTableWidgetItem(record.description or ""))
                    self.data_table.setItem(row, 3, QTableWidgetItem(str(record.price)))
                    self.data_table.setItem(row, 4, QTableWidgetItem(str(record.stock)))
                    self.data_table.setItem(row, 5, QTableWidgetItem(record.category or ""))
                    self.data_table.setItem(row, 6, QTableWidgetItem(str(record.created_at)))
                    self.data_table.setItem(row, 7, QTableWidgetItem(str(record.version)))
                elif data_type == "orders":
                    self.data_table.setItem(row, 0, QTableWidgetItem(record.id))
                    self.data_table.setItem(row, 1, QTableWidgetItem(record.user_id))
                    self.data_table.setItem(row, 2, QTableWidgetItem(record.status))
                    self.data_table.setItem(row, 3, QTableWidgetItem(str(record.total_amount)))
                    self.data_table.setItem(row, 4, QTableWidgetItem(str(record.created_at)))
                    self.data_table.setItem(row, 5, QTableWidgetItem(str(record.version)))
            
            self.data_table.resizeColumnsToContents()
        finally:
            session.close()
    
    def add_data(self):
        data_type = self.data_type_combo.currentText().lower()
        dialog = DataEditDialog(data_type, self)
        if dialog.exec():
            session = db_manager.get_session()
            try:
                if data_type == "users":
                    user = User(
                        id=str(uuid.uuid4()),
                        name=dialog.name_edit.text(),
                        email=dialog.email_edit.text(),
                        phone=dialog.phone_edit.text()
                    )
                    session.add(user)
                    self.sync_engine.add_local_change('user', user.id, 'create', {
                        'id': user.id,
                        'name': user.name,
                        'email': user.email,
                        'phone': user.phone,
                        'created_at': user.created_at.isoformat(),
                        'updated_at': user.updated_at.isoformat(),
                        'version': user.version,
                        'deleted': user.deleted
                    })
                elif data_type == "products":
                    product = Product(
                        id=str(uuid.uuid4()),
                        name=dialog.name_edit.text(),
                        description=dialog.desc_edit.toPlainText(),
                        price=int(dialog.price_edit.text()) if dialog.price_edit.text() else 0,
                        stock=int(dialog.stock_edit.text()) if dialog.stock_edit.text() else 0,
                        category=dialog.category_edit.text()
                    )
                    session.add(product)
                    self.sync_engine.add_local_change('product', product.id, 'create', {
                        'id': product.id,
                        'name': product.name,
                        'description': product.description,
                        'price': product.price,
                        'stock': product.stock,
                        'category': product.category,
                        'created_at': product.created_at.isoformat(),
                        'updated_at': product.updated_at.isoformat(),
                        'version': product.version,
                        'deleted': product.deleted
                    })
                elif data_type == "orders":
                    order = Order(
                        id=str(uuid.uuid4()),
                        user_id=dialog.user_id_edit.text(),
                        status=dialog.status_edit.text(),
                        total_amount=int(dialog.amount_edit.text()) if dialog.amount_edit.text() else 0,
                        items=[]
                    )
                    session.add(order)
                    self.sync_engine.add_local_change('order', order.id, 'create', {
                        'id': order.id,
                        'user_id': order.user_id,
                        'status': order.status,
                        'total_amount': order.total_amount,
                        'items': order.items,
                        'created_at': order.created_at.isoformat(),
                        'updated_at': order.updated_at.isoformat(),
                        'version': order.version,
                        'deleted': order.deleted
                    })
                session.commit()
                self.log_text.append(f"[{self.get_timestamp()}] Added {data_type[:-1]}")
                self.load_data()
            except Exception as e:
                session.rollback()
                self.log_text.append(f"[{self.get_timestamp()}] Failed to add {data_type[:-1]}: {str(e)}")
            finally:
                session.close()
    
    def edit_data(self):
        selected = self.data_table.selectedItems()
        if not selected:
            QMessageBox.warning(self, "Warning", "Please select a row")
            return
        
        row = selected[0].row()
        data_id = self.data_table.item(row, 0).text()
        data_type = self.data_type_combo.currentText().lower()
        
        session = db_manager.get_session()
        try:
            if data_type == "users":
                record = session.query(User).get(data_id)
            elif data_type == "products":
                record = session.query(Product).get(data_id)
            elif data_type == "orders":
                record = session.query(Order).get(data_id)
            
            if record:
                dialog = DataEditDialog(data_type, self, record)
                if dialog.exec():
                    if data_type == "users":
                        record.name = dialog.name_edit.text()
                        record.email = dialog.email_edit.text()
                        record.phone = dialog.phone_edit.text()
                    elif data_type == "products":
                        record.name = dialog.name_edit.text()
                        record.description = dialog.desc_edit.toPlainText()
                        record.price = int(dialog.price_edit.text()) if dialog.price_edit.text() else 0
                        record.stock = int(dialog.stock_edit.text()) if dialog.stock_edit.text() else 0
                        record.category = dialog.category_edit.text()
                    elif data_type == "orders":
                        record.user_id = dialog.user_id_edit.text()
                        record.status = dialog.status_edit.text()
                        record.total_amount = int(dialog.amount_edit.text()) if dialog.amount_edit.text() else 0
                    record.version += 1
                    record.updated_at = datetime.utcnow()
                    session.commit()
                    self.log_text.append(f"[{self.get_timestamp()}] Updated {data_type[:-1]}: {data_id}")
                    self.load_data()
        finally:
            session.close()
    
    def delete_data(self):
        selected = self.data_table.selectedItems()
        if not selected:
            QMessageBox.warning(self, "Warning", "Please select a row")
            return
        
        row = selected[0].row()
        data_id = self.data_table.item(row, 0).text()
        data_type = self.data_type_combo.currentText().lower()
        
        if QMessageBox.question(self, "Confirm", f"Are you sure you want to delete this {data_type[:-1]}?") == QMessageBox.StandardButton.Yes:
            session = db_manager.get_session()
            try:
                if data_type == "users":
                    record = session.query(User).get(data_id)
                elif data_type == "products":
                    record = session.query(Product).get(data_id)
                elif data_type == "orders":
                    record = session.query(Order).get(data_id)
                
                if record:
                    record.deleted = True
                    record.version += 1
                    record.updated_at = datetime.utcnow()
                    session.commit()
                    self.log_text.append(f"[{self.get_timestamp()}] Deleted {data_type[:-1]}: {data_id}")
                    self.load_data()
            finally:
                session.close()
    
    def load_conflicts(self):
        self.conflicts_list.clear()
        conflicts = self.sync_engine.get_conflicts()
        
        for conflict in conflicts:
            item = QListWidgetItem(f"{conflict.entity_type}: {conflict.entity_id}")
            item.setData(Qt.ItemDataRole.UserRole, conflict.id)
            self.conflicts_list.addItem(item)
        
        self.conflict_count_label.setText(f"Conflicts: {len(conflicts)}")
    
    def resolve_conflict(self, resolution):
        selected_items = self.conflicts_list.selectedItems()
        if selected_items:
            conflict_id = selected_items[0].data(Qt.ItemDataRole.UserRole)
            self.sync_engine.resolve_conflict_manually(conflict_id, resolution)
            self.log_text.append(f"[{self.get_timestamp()}] Conflict resolved: {resolution}")
            self.load_conflicts()
        else:
            QMessageBox.warning(self, "Warning", "Please select a conflict")
    
    def update_status(self):
        status = self.sync_engine.get_sync_status()
        self.status_label.setText(f"Status: {status['status']}")
        if status['last_sync_time']:
            self.last_sync_label.setText(f"Last Sync: {status['last_sync_time'].strftime('%Y-%m-%d %H:%M:%S')}")
        self.conflict_count_label.setText(f"Conflicts: {status['total_conflicts']}")
    
    def get_timestamp(self):
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    def closeEvent(self, event):
        if self.mock_server_running:
            self.mock_server.stop()
        self.sync_engine.close()
        self.file_sync_engine.close()
        event.accept()

class DataEditDialog(QDialog):
    def __init__(self, data_type, parent=None, record=None):
        super().__init__(parent)
        self.data_type = data_type
        self.record = record
        self.setWindowTitle(f"{'Edit' if record else 'Add'} {data_type[:-1]}")
        self.setGeometry(200, 200, 400, 350)
        self.init_ui()
    
    def init_ui(self):
        layout = QVBoxLayout()
        
        if self.data_type == "users":
            grid = QGridLayout()
            grid.addWidget(QLabel("Name:"), 0, 0)
            self.name_edit = QLineEdit()
            grid.addWidget(self.name_edit, 0, 1)
            
            grid.addWidget(QLabel("Email:"), 1, 0)
            self.email_edit = QLineEdit()
            grid.addWidget(self.email_edit, 1, 1)
            
            grid.addWidget(QLabel("Phone:"), 2, 0)
            self.phone_edit = QLineEdit()
            grid.addWidget(self.phone_edit, 2, 1)
            layout.addLayout(grid)
            
            if self.record:
                self.name_edit.setText(self.record.name)
                self.email_edit.setText(self.record.email)
                self.phone_edit.setText(self.record.phone or "")
        
        elif self.data_type == "products":
            grid = QGridLayout()
            grid.addWidget(QLabel("Name:"), 0, 0)
            self.name_edit = QLineEdit()
            grid.addWidget(self.name_edit, 0, 1)
            
            grid.addWidget(QLabel("Description:"), 1, 0)
            self.desc_edit = QTextEdit()
            grid.addWidget(self.desc_edit, 1, 1)
            
            grid.addWidget(QLabel("Price:"), 2, 0)
            self.price_edit = QLineEdit()
            grid.addWidget(self.price_edit, 2, 1)
            
            grid.addWidget(QLabel("Stock:"), 3, 0)
            self.stock_edit = QLineEdit()
            grid.addWidget(self.stock_edit, 3, 1)
            
            grid.addWidget(QLabel("Category:"), 4, 0)
            self.category_edit = QLineEdit()
            grid.addWidget(self.category_edit, 4, 1)
            layout.addLayout(grid)
            
            if self.record:
                self.name_edit.setText(self.record.name)
                self.desc_edit.setText(self.record.description or "")
                self.price_edit.setText(str(self.record.price))
                self.stock_edit.setText(str(self.record.stock))
                self.category_edit.setText(self.record.category or "")
        
        elif self.data_type == "orders":
            grid = QGridLayout()
            grid.addWidget(QLabel("User ID:"), 0, 0)
            self.user_id_edit = QLineEdit()
            grid.addWidget(self.user_id_edit, 0, 1)
            
            grid.addWidget(QLabel("Status:"), 1, 0)
            self.status_edit = QLineEdit()
            self.status_edit.setText("pending")
            grid.addWidget(self.status_edit, 1, 1)
            
            grid.addWidget(QLabel("Total Amount:"), 2, 0)
            self.amount_edit = QLineEdit()
            grid.addWidget(self.amount_edit, 2, 1)
            layout.addLayout(grid)
            
            if self.record:
                self.user_id_edit.setText(self.record.user_id)
                self.status_edit.setText(self.record.status)
                self.amount_edit.setText(str(self.record.total_amount))
        
        button_layout = QHBoxLayout()
        ok_btn = QPushButton("OK")
        ok_btn.clicked.connect(self.accept)
        cancel_btn = QPushButton("Cancel")
        cancel_btn.clicked.connect(self.reject)
        button_layout.addWidget(ok_btn)
        button_layout.addWidget(cancel_btn)
        layout.addLayout(button_layout)
        
        self.setLayout(layout)