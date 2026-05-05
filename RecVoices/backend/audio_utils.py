import subprocess
from pathlib import Path
from typing import Tuple
import logging
import wave
import struct

logger = logging.getLogger(__name__)

class AudioProcessor:
    def __init__(self):
        self.supported_formats = [".mp3", ".wav", ".m4a", ".flac", ".mp4", ".avi", ".mov"]

    def convert_to_wav(self, file_path: Path) -> Tuple[Path, float]:
        file_ext = file_path.suffix.lower()

        if file_ext == ".wav":
            return self._get_audio_info(file_path)

        output_path = file_path.with_suffix(".wav")

        try:
            cmd = self._get_conversion_cmd(file_path, output_path)
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=300
            )

            if result.returncode != 0:
                logger.warning(f"FFmpeg conversion failed: {result.stderr}")
                return self._get_audio_info(file_path)

            duration = self._get_duration(output_path)
            return output_path, duration

        except Exception as e:
            logger.error(f"Conversion error: {e}")
            return self._get_audio_info(file_path)

    def _get_conversion_cmd(self, input_path: Path, output_path: Path):
        if input_path.suffix.lower() in [".mp4", ".avi", ".mov"]:
            return [
                "ffmpeg", "-i", str(input_path),
                "-vn", "-acodec", "pcm_s16le",
                "-ar", "16000", "-ac", "1",
                "-y", str(output_path)
            ]
        else:
            return [
                "ffmpeg", "-i", str(input_path),
                "-acodec", "pcm_s16le",
                "-ar", "16000", "-ac", "1",
                "-y", str(output_path)
            ]

    def _get_audio_info(self, file_path: Path) -> Tuple[Path, float]:
        duration = self._get_duration(file_path)
        return file_path, duration

    def _get_duration(self, file_path: Path) -> float:
        try:
            result = subprocess.run(
                ["ffprobe", "-v", "error", "-show_entries",
                 "format=duration", "-of",
                 "default=noprint_wrappers=1:nokey=1",
                 str(file_path)],
                capture_output=True,
                text=True,
                timeout=10
            )
            return float(result.stdout.strip())
        except Exception as e:
            logger.warning(f"FFprobe failed, using wave module: {e}")
            return self._get_wav_duration(file_path)

    def _get_wav_duration(self, file_path: Path) -> float:
        try:
            with wave.open(str(file_path), 'rb') as wav_file:
                frames = wav_file.getnframes()
                rate = wav_file.getframerate()
                duration = frames / float(rate)
                return duration
        except Exception as e:
            logger.error(f"Failed to read WAV duration: {e}")
            return 0.0
