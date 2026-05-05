from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional, Dict
import os
import uuid
import asyncio
from pathlib import Path

from diarization import SpeakerDiarization
from audio_utils import AudioProcessor

app = FastAPI(title="Speaker Diarization API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

diarization_service = SpeakerDiarization()
audio_processor = AudioProcessor()

class Segment(BaseModel):
    start: float
    end: float
    speaker: str
    text: Optional[str] = None

class DiarizationResult(BaseModel):
    file_id: str
    duration: float
    speakers: List[str]
    segments: List[Segment]

class AnnotationUpdate(BaseModel):
    segment_index: int
    speaker: Optional[str] = None
    text: Optional[str] = None

results_store: Dict[str, DiarizationResult] = {}

@app.post("/api/upload", response_model=DiarizationResult)
async def upload_audio(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in [".mp3", ".wav", ".m4a", ".mp4", ".avi", ".mov", ".flac"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Supported: mp3, wav, m4a, mp4, avi, mov, flac"
        )

    file_id = str(uuid.uuid4())
    file_path = UPLOAD_DIR / f"{file_id}{file_ext}"

    try:
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        audio_path, duration = audio_processor.convert_to_wav(file_path)

        diarization_segments = await asyncio.to_thread(
            diarization_service.process, audio_path
        )

        speakers = sorted(list(set(seg["speaker"] for seg in diarization_segments)))

        segments = [
            Segment(
                start=seg["start"],
                end=seg["end"],
                speaker=seg["speaker"]
            )
            for seg in diarization_segments
        ]

        result = DiarizationResult(
            file_id=file_id,
            duration=duration,
            speakers=speakers,
            segments=segments
        )

        results_store[file_id] = result

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")
    finally:
        if file_path.exists():
            file_path.unlink()

@app.get("/api/result/{file_id}", response_model=DiarizationResult)
async def get_result(file_id: str):
    if file_id not in results_store:
        raise HTTPException(status_code=404, detail="Result not found")
    return results_store[file_id]

@app.patch("/api/annotate/{file_id}", response_model=DiarizationResult)
async def update_annotation(file_id: str, update: AnnotationUpdate):
    if file_id not in results_store:
        raise HTTPException(status_code=404, detail="Result not found")

    result = results_store[file_id]
    if update.segment_index < 0 or update.segment_index >= len(result.segments):
        raise HTTPException(status_code=400, detail="Invalid segment index")

    segment = result.segments[update.segment_index]
    if update.speaker is not None:
        segment.speaker = update.speaker
        if update.speaker not in result.speakers:
            result.speakers.append(update.speaker)
            result.speakers.sort()
    if update.text is not None:
        segment.text = update.text

    return result

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "model_loaded": diarization_service.is_loaded()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
