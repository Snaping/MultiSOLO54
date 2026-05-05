from pathlib import Path
import time
from local_classifier import KeywordTextClassifier

class ModelService:
    def __init__(self):
        self.classifier = None
        self.model_path = Path(__file__).parent / "models" / "keyword_classifier"
        self.device = "cpu"
        self._load_model()

    def _load_model(self):
        print(f"Loading local model from {self.model_path}...")
        start_time = time.time()
        
        self.classifier = KeywordTextClassifier()
        self.classifier.save_model(str(self.model_path))
        
        load_time = time.time() - start_time
        print(f"Model loaded successfully in {load_time:.2f}s")
        print(f"Device: {self.device}")

    def is_model_loaded(self):
        return self.classifier is not None

    def predict(self, texts, top_k=3):
        if not self.is_model_loaded():
            raise RuntimeError("Model not loaded.")

        return self.classifier.predict(texts, top_k=top_k)

    def get_model_info(self):
        return self.classifier.get_model_info()

MODEL_SERVICE = ModelService()
