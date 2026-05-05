import whisper
import torch
import logging
import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class WhisperModel:
    def __init__(self, model_size='base', device=None):
        if device is None:
            device = 'cuda' if torch.cuda.is_available() else 'cpu'

        self.device = device
        self.model_size = model_size
        logger.info(f"Loading Whisper {model_size} model on {device}...")
        self.model = whisper.load_model(model_size, device=device)
        logger.info("Whisper model loaded successfully")

    def transcribe(self, audio_path, language='zh', task='transcribe', verbose=False):
        try:
            logger.info(f"Transcribing audio file: {audio_path}")

            result = self.model.transcribe(
                audio_path,
                language=language,
                task=task,
                verbose=verbose,
                word_timestamps=True
            )

            segments = []
            for segment in result['segments']:
                segments.append({
                    'start': segment['start'],
                    'end': segment['end'],
                    'text': segment['text'].strip()
                })

            full_text = ' '.join([seg['text'] for seg in segments])

            return {
                'text': full_text,
                'segments': segments,
                'language': result.get('language', language),
                'duration': result.get('duration', 0)
            }

        except Exception as e:
            logger.error(f"Transcription error: {e}")
            raise

    def transcribe_with_word_timestamps(self, audio_path, language='zh'):
        try:
            result = self.model.transcribe(
                audio_path,
                language=language,
                word_timestamps=True
            )

            word_timestamps = []
            for segment in result['segments']:
                if 'words' in segment:
                    for word_info in segment['words']:
                        word_timestamps.append({
                            'word': word_info['word'],
                            'start': word_info['start'],
                            'end': word_info['end']
                        })

            return {
                'word_timestamps': word_timestamps,
                'segments': [{
                    'start': seg['start'],
                    'end': seg['end'],
                    'text': seg['text'].strip()
                } for seg in result['segments']]
            }

        except Exception as e:
            logger.error(f"Transcription with word timestamps error: {e}")
            raise


class TranscriptionService:
    def __init__(self, model_size='base'):
        self.model_size = model_size
        self.model = WhisperModel(model_size=model_size)

    def transcribe_audio(self, audio_path, language='zh'):
        return self.model.transcribe(audio_path, language=language)

    def get_word_timestamps(self, audio_path, language='zh'):
        return self.model.transcribe_with_word_timestamps(audio_path, language=language)

    def transcribe_batch(self, audio_paths, language='zh'):
        results = []
        for path in audio_paths:
            try:
                result = self.transcribe_audio(path, language)
                results.append({
                    'file': path,
                    'status': 'success',
                    'result': result
                })
            except Exception as e:
                results.append({
                    'file': path,
                    'status': 'error',
                    'error': str(e)
                })
        return results
