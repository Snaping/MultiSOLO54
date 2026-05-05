import re
import logging
from typing import List, Dict

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class PunctuationRestorer:
    def __init__(self):
        self.punctuation_map = {
            '。': '.',
            '，': ',',
            '、': ',',
            '！': '!',
            '？': '?',
            '；': ';',
            '：': ':',
            '"': '"',
            '"': '"',
            ''': "'",
            ''': "'",
            '（': '(',
            '）': ')',
            '【': '[',
            '】': ']',
            '——': '--',
            '…': '...'
        }

    def restore_punctuation(self, text):
        text = re.sub(r'\s+', ' ', text)

        if '"' in text or '"' in text:
            text = re.sub(r'"([^"]*)"', r'"\1"', text)
            text = re.sub(r'"([^"]*)"', r'"\1"', text)

        sentence_enders = r'([。！？\?!])(\s*)'
        text = re.sub(sentence_enders, r'\1\n', text)

        return text.strip()

    def add_punctuation_to_segments(self, segments):
        for i, segment in enumerate(segments):
            text = segment['text']
            if i < len(segments) - 1:
                next_start = segments[i + 1]['start']
                current_end = segment['end']
                duration = next_start - current_end

                if duration > 2.0:
                    text = text.rstrip() + '。'
                elif duration > 1.0:
                    text = text.rstrip() + ','
            segments[i]['text'] = text
        return segments


class TimestampAligner:
    def align_timestamps(self, segments, word_timestamps=None):
        if not word_timestamps:
            return self._align_segment_timestamps(segments)
        return self._align_word_timestamps(segments, word_timestamps)

    def _align_segment_timestamps(self, segments):
        aligned = []
        for i, seg in enumerate(segments):
            text = seg['text']
            start = seg['start']
            end = seg['end']

            if i > 0 and aligned:
                prev_end = aligned[i-1]['end']
                if start < prev_end:
                    start = prev_end

            if end <= start:
                end = start + 1.0

            aligned.append({
                'id': i,
                'start': round(start, 2),
                'end': round(end, 2),
                'text': text,
                'duration': round(end - start, 2)
            })

        return aligned

    def _align_word_timestamps(self, segments, word_timestamps):
        aligned_words = []
        current_segment_id = 0

        for word_info in word_timestamps:
            while current_segment_id < len(segments):
                seg = segments[current_segment_id]
                if word_info['end'] <= seg['end']:
                    aligned_words.append({
                        'word': word_info['word'],
                        'start': round(word_info['start'], 2),
                        'end': round(word_info['end'], 2),
                        'segment_id': current_segment_id
                    })
                    break
                current_segment_id += 1

        return {
            'segments': segments,
            'words': aligned_words
        }

    def export_to_srt(self, segments, output_path):
        with open(output_path, 'w', encoding='utf-8') as f:
            for i, seg in enumerate(segments, 1):
                start_time = self._format_timestamp(seg['start'])
                end_time = self._format_timestamp(seg['end'])
                f.write(f"{i}\n")
                f.write(f"{start_time} --> {end_time}\n")
                f.write(f"{seg['text']}\n\n")

    def export_to_vtt(self, segments, output_path):
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write("WEBVTT\n\n")
            for i, seg in enumerate(segments, 1):
                start_time = self._format_timestamp(seg['start'], vtt=True)
                end_time = self._format_timestamp(seg['end'], vtt=True)
                f.write(f"{i}\n")
                f.write(f"{start_time} --> {end_time}\n")
                f.write(f"{seg['text']}\n\n")

    def _format_timestamp(self, seconds, vtt=False):
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        millis = int((seconds % 1) * 1000)

        if vtt:
            return f"{hours:02d}:{minutes:02d}:{secs:02d}.{millis:03d}"
        else:
            return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


class PostProcessor:
    def __init__(self):
        self.punctuation_restorer = PunctuationRestorer()
        self.timestamp_aligner = TimestampAligner()

    def process(self, transcription_result, add_punctuation=True, output_format='json'):
        segments = transcription_result.get('segments', [])

        if add_punctuation:
            segments = self.punctuation_restorer.add_punctuation_to_segments(segments)

        segments = self.timestamp_aligner.align_timestamps(segments)

        text = ' '.join([seg['text'] for seg in segments])

        result = {
            'text': text,
            'segments': segments,
            'language': transcription_result.get('language', 'zh'),
            'duration': transcription_result.get('duration', 0)
        }

        if output_format == 'srt':
            return self.timestamp_aligner.export_to_srt(segments, None)
        elif output_format == 'vtt':
            return self.timestamp_aligner.export_to_vtt(segments, None)

        return result

    def export_formats(self, segments, base_path):
        formats = {}
        try:
            self.timestamp_aligner.export_to_srt(segments, f"{base_path}.srt")
            formats['srt'] = f"{base_path}.srt"
        except Exception as e:
            logger.error(f"Error exporting SRT: {e}")

        try:
            self.timestamp_aligner.export_to_vtt(segments, f"{base_path}.vtt")
            formats['vtt'] = f"{base_path}.vtt"
        except Exception as e:
            logger.error(f"Error exporting VTT: {e}")

        return formats
