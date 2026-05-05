from PyQt6.QtWidgets import (QDialog, QVBoxLayout, QHBoxLayout, QLabel,
                             QLineEdit, QPushButton, QSpinBox, QCheckBox,
                             QFileDialog, QMessageBox)
from PyQt6.QtCore import Qt
from src.config import Config
import os

class ConfigDialog(QDialog):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Settings")
        self.setGeometry(200, 200, 400, 300)
        
        self.init_ui()
        self.load_config()
    
    def init_ui(self):
        layout = QVBoxLayout()
        
        api_group = QVBoxLayout()
        api_group.addWidget(QLabel("API Base URL:"))
        self.api_url_edit = QLineEdit()
        api_group.addWidget(self.api_url_edit)
        layout.addLayout(api_group)
        
        db_group = QHBoxLayout()
        db_group.addWidget(QLabel("Database Path:"))
        self.db_path_edit = QLineEdit()
        db_group.addWidget(self.db_path_edit)
        self.db_browse_btn = QPushButton("Browse")
        self.db_browse_btn.clicked.connect(self.browse_db_path)
        db_group.addWidget(self.db_browse_btn)
        layout.addLayout(db_group)
        
        sync_group = QHBoxLayout()
        sync_group.addWidget(QLabel("Sync Interval (seconds):"))
        self.sync_interval_spin = QSpinBox()
        self.sync_interval_spin.setRange(10, 300)
        sync_group.addWidget(self.sync_interval_spin)
        layout.addLayout(sync_group)
        
        self.auto_resolve_check = QCheckBox("Auto Resolve Conflicts")
        layout.addWidget(self.auto_resolve_check)
        
        button_layout = QHBoxLayout()
        self.save_btn = QPushButton("Save")
        self.save_btn.clicked.connect(self.save_config)
        self.cancel_btn = QPushButton("Cancel")
        self.cancel_btn.clicked.connect(self.reject)
        button_layout.addWidget(self.save_btn)
        button_layout.addWidget(self.cancel_btn)
        layout.addLayout(button_layout)
        
        self.setLayout(layout)
    
    def load_config(self):
        self.api_url_edit.setText(Config.API_BASE_URL)
        self.db_path_edit.setText(Config.DB_PATH)
        self.sync_interval_spin.setValue(Config.SYNC_INTERVAL)
        self.auto_resolve_check.setChecked(Config.AUTO_RESOLVE_CONFLICTS)
    
    def browse_db_path(self):
        file_path, _ = QFileDialog.getSaveFileName(
            self, "Select Database File", "", "SQLite Database (*.db)"
        )
        if file_path:
            self.db_path_edit.setText(file_path)
    
    def save_config(self):
        api_url = self.api_url_edit.text()
        db_path = self.db_path_edit.text()
        sync_interval = self.sync_interval_spin.value()
        auto_resolve = self.auto_resolve_check.isChecked()
        
        if not api_url:
            QMessageBox.warning(self, "Warning", "API URL cannot be empty")
            return
        
        if not db_path:
            QMessageBox.warning(self, "Warning", "Database path cannot be empty")
            return
        
        env_path = os.path.join(os.path.dirname(__file__), '..', '..', '.env')
        env_path = os.path.abspath(env_path)
        
        with open(env_path, 'w') as f:
            f.write(f"API_BASE_URL={api_url}\n")
            f.write(f"DB_PATH={db_path}\n")
            f.write(f"SYNC_INTERVAL={sync_interval}\n")
            f.write(f"AUTO_RESOLVE_CONFLICTS={str(auto_resolve).lower()}\n")
        
        QMessageBox.information(self, "Success", "Configuration saved successfully\nRestart the application for changes to take effect")
        self.accept()