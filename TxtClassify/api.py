from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from schemas import (
    TextInput, BatchTextInput, ClassificationResponse,
    BatchClassificationResponse, HealthResponse, ModelInfo
)
from model_service import MODEL_SERVICE
from segmenter import segment_text
from config import CONFIG

app = FastAPI(
    title="Text Classification API",
    description="BERT-based Chinese text classification API with FastAPI",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

static_path = Path(__file__).parent / "static"
if static_path.exists():
    app.mount("/static", StaticFiles(directory=str(static_path)), name="static")

@app.get("/", response_class=HTMLResponse)
async def root():
    index_path = Path(__file__).parent / "index.html"
    if index_path.exists():
        return FileResponse(str(index_path))
    return {"message": "Text Classification API", "docs": "/docs"}

@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy" if MODEL_SERVICE.is_model_loaded() else "model_not_loaded",
        device=str(MODEL_SERVICE.device),
        model_loaded=MODEL_SERVICE.is_model_loaded(),
        model_name=CONFIG['model_name'] if MODEL_SERVICE.is_model_loaded() else None
    )

@app.get("/model/info", response_model=ModelInfo)
async def get_model_info():
    if not MODEL_SERVICE.is_model_loaded():
        raise HTTPException(status_code=503, detail="Model not loaded")
    return MODEL_SERVICE.get_model_info()

@app.post("/classify", response_model=ClassificationResponse)
async def classify_text(input_data: TextInput):
    if not MODEL_SERVICE.is_model_loaded():
        raise HTTPException(status_code=503, detail="Model not loaded")

    try:
        segmented = segment_text(input_data.text)

        results = MODEL_SERVICE.predict(input_data.text, top_k=input_data.top_k)

        return ClassificationResponse(
            text=input_data.text,
            predictions=results[0]['predictions'],
            segmented_text=segmented
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/classify/batch", response_model=BatchClassificationResponse)
async def classify_batch(input_data: BatchTextInput):
    if not MODEL_SERVICE.is_model_loaded():
        raise HTTPException(status_code=503, detail="Model not loaded")

    try:
        results = MODEL_SERVICE.predict(input_data.texts, top_k=input_data.top_k)

        batch_results = []
        for i, result in enumerate(results):
            segmented = segment_text(input_data.texts[i])
            batch_results.append(ClassificationResponse(
                text=input_data.texts[i],
                predictions=result['predictions'],
                segmented_text=segmented
            ))

        return BatchClassificationResponse(results=batch_results)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/segment")
async def segment_endpoint(input_data: TextInput):
    try:
        segmented = segment_text(input_data.text)
        return {
            "text": input_data.text,
            "segmented_text": segmented,
            "word_count": len(segmented)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
