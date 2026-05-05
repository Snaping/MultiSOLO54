from pydantic import BaseModel, Field
from typing import List, Optional

class TextInput(BaseModel):
    text: str = Field(..., description="Input text for classification", min_length=1, max_length=1000)
    top_k: Optional[int] = Field(default=3, description="Number of top predictions to return", ge=1, le=10)

class BatchTextInput(BaseModel):
    texts: List[str] = Field(..., description="List of texts for batch classification", min_length=1)
    top_k: Optional[int] = Field(default=3, description="Number of top predictions to return", ge=1, le=10)

class PredictionResult(BaseModel):
    label_id: int = Field(..., description="Label ID")
    label: str = Field(..., description="Label name")
    probability: float = Field(..., description="Prediction probability")

class ClassificationResponse(BaseModel):
    text: str = Field(..., description="Input text")
    predictions: List[PredictionResult] = Field(..., description="Top-K prediction results")
    segmented_text: Optional[List[str]] = Field(None, description="Segmented text (Chinese words)")

class BatchClassificationResponse(BaseModel):
    results: List[ClassificationResponse] = Field(..., description="Batch classification results")

class HealthResponse(BaseModel):
    status: str = Field(..., description="Service status")
    device: str = Field(..., description="Device being used (cuda/cpu)")
    model_loaded: bool = Field(..., description="Whether model is loaded")
    model_name: Optional[str] = Field(None, description="Model name")

class ModelInfo(BaseModel):
    model_name: str
    num_labels: int
    labels: List[dict]
    max_length: int
    device: str
