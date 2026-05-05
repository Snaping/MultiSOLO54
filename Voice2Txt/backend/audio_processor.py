import os
import subprocess
import logging
import struct
import wave
import numpy as np

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class AudioProcessor:
    SUPPORTED_FORMATS = ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'wma', 'aac']

    def __init__(self, upload_folder='uploads'):
        self.upload_folder = upload_folder
        os.makedirs(upload_folder, exist_ok=True)

    def convert_to_wav(self, input_path, output_path=None):
        try:
            if output_path is None:
                output_path = os.path.splitext(input_path)[0] + '_converted.wav'

            result = subprocess.run(
                ['ffmpeg', '-i', input_path, '-ar', '16000', '-ac', '1', '-acodec', 'pcm_s16le', output_path, '-y'],
                capture_output=True,
                text=True
            )

            if result.returncode != 0:
                raise Exception(f"FFmpeg error: {result.stderr}")

            logger.info(f"Converted {input_path} to {output_path}")
            return output_path
        except Exception as e:
            logger.error(f"Error converting audio: {e}")
            raise

    def denoise(self, input_path, output_path=None):
        try:
            if output_path is None:
                output_path = os.path.splitext(input_path)[0] + '_denoised.wav'

            audio_data, sample_rate = self._read_wav(input_path)

            noise_clip = audio_data[:int(len(audio_data) * 0.1)]
            noise_profile = np.mean(noise_clip, axis=0) if len(noise_clip.shape) > 1 else np.mean(noise_clip)

            if len(audio_data.shape) > 1:
                audio_data = np.mean(audio_data, axis=1)

            reduced_noise = self._simple_denoise(audio_data, noise_profile)

            self._write_wav(output_path, reduced_noise, sample_rate)
            logger.info(f"Denoised audio saved to {output_path}")
            return output_path
        except Exception as e:
            logger.error(f"Error denoising audio: {e}")
            raise

    def _simple_denoise(self, audio_data, noise_profile, threshold=1.5):
        denoised = np.copy(audio_data)
        noise_threshold = np.abs(noise_profile) * threshold

        mask = np.abs(audio_data) < noise_threshold
        denoised[mask] = audio_data[mask] * 0.3

        return denoised

    def _read_wav(self, filepath):
        with wave.open(filepath, 'rb') as wav_file:
            sample_rate = wav_file.getframerate()
            n_frames = wav_file.getnframes()
            audio_bytes = wav_file.readframes(n_frames)

            if wav_file.getsampwidth() == 2:
                audio_data = np.frombuffer(audio_bytes, dtype=np.int16)
            elif wav_file.getsampwidth() == 4:
                audio_data = np.frombuffer(audio_bytes, dtype=np.int32)
            else:
                audio_data = np.frombuffer(audio_bytes, dtype=np.int8)

            if wav_file.getnchannels() == 2:
                audio_data = audio_data.reshape(-1, 2)

            audio_data = audio_data.astype(np.float32) / 32768.0

        return audio_data, sample_rate

    def _write_wav(self, filepath, audio_data, sample_rate):
        audio_int16 = (audio_data * 32767).astype(np.int16)

        with wave.open(filepath, 'wb') as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_int16.tobytes())

    def process_audio(self, file_path, denoise=True):
        filename = os.path.basename(file_path)
        name, ext = os.path.splitext(filename)
        ext = ext[1:].lower()

        if ext not in self.SUPPORTED_FORMATS:
            raise ValueError(f"Unsupported format: {ext}. Supported: {self.SUPPORTED_FORMATS}")

        converted_path = os.path.join(self.upload_folder, f"{name}_converted.wav")
        self.convert_to_wav(file_path, converted_path)

        if denoise:
            processed_path = os.path.join(self.upload_folder, f"{name}_processed.wav")
            final_path = self.denoise(converted_path, processed_path)
        else:
            final_path = converted_path

        return final_path

    def validate_audio(self, file_path):
        try:
            with wave.open(file_path, 'rb') as wav_file:
                return {
                    'duration': wav_file.getnframes() / wav_file.getframerate(),
                    'channels': wav_file.getnchannels(),
                    'sample_rate': wav_file.getframerate(),
                    'format': 'wav'
                }
        except Exception as e:
            logger.error(f"Audio validation error: {e}")
            return None
