import json
import torch
from pathlib import Path

BASE_DIR = Path(__file__).parent
CONFIG_PATH = BASE_DIR / "config.json"
LABELS_PATH = BASE_DIR / "labels.json"

def load_config():
    with open(CONFIG_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_labels():
    with open(LABELS_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

CONFIG = load_config()
LABELS = load_labels()

def get_device():
    if CONFIG['device'] == 'cuda' and torch.cuda.is_available():
        return torch.device('cuda')
    return torch.device('cpu')

DEVICE = get_device()
