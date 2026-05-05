import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import uuid
import logging
from werkzeug.utils import secure_filename

from audio_processor import AudioProcessor
from whisper_model import TranscriptionService
from post_processor import PostProcessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024
app.config['ALLOWED_EXTENSIONS'] = {'mp3', 'wav', 'm4a', 'flac', 'ogg', 'wma', 'aac'}

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

audio_processor = AudioProcessor(upload_folder=app.config['UPLOAD_FOLDER'])
transcription_service = TranscriptionService(model_size='base')
post_processor = PostProcessor()

transcription_tasks = {}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'Voice2Txt API',
        'version': '1.0.0'
    })


@app.route('/api/upload', methods=['POST'])
def upload_audio():
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'File type not allowed'}), 400

    filename = secure_filename(file.filename)
    task_id = str(uuid.uuid4())
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], f"{task_id}_{filename}")
    file.save(file_path)

    try:
        audio_info = audio_processor.validate_audio(file_path)
        if not audio_info:
            return jsonify({'error': 'Invalid audio file'}), 400

        transcription_tasks[task_id] = {
            'status': 'uploaded',
            'filename': filename,
            'file_path': file_path,
            'audio_info': audio_info,
            'result': None
        }

        return jsonify({
            'task_id': task_id,
            'status': 'uploaded',
            'audio_info': audio_info,
            'message': 'File uploaded successfully'
        }), 200

    except Exception as e:
        logger.error(f"Upload error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/transcribe/<task_id>', methods=['POST'])
def transcribe_audio(task_id):
    if task_id not in transcription_tasks:
        return jsonify({'error': 'Task not found'}), 404

    task = transcription_tasks[task_id]

    if task['status'] == 'processing':
        return jsonify({'error': 'Transcription already in progress'}), 409

    try:
        transcription_tasks[task_id]['status'] = 'processing'

        denoise = request.json.get('denoise', True) if request.json else True
        language = request.json.get('language', 'zh') if request.json else 'zh'

        processed_audio = audio_processor.process_audio(task['file_path'], denoise=denoise)

        transcription_result = transcription_service.transcribe_audio(processed_audio, language=language)

        final_result = post_processor.process(transcription_result, add_punctuation=True)

        transcription_tasks[task_id]['status'] = 'completed'
        transcription_tasks[task_id]['result'] = final_result

        return jsonify({
            'task_id': task_id,
            'status': 'completed',
            'result': final_result
        }), 200

    except Exception as e:
        logger.error(f"Transcription error: {e}")
        transcription_tasks[task_id]['status'] = 'error'
        transcription_tasks[task_id]['error'] = str(e)
        return jsonify({'error': str(e)}), 500


@app.route('/api/status/<task_id>', methods=['GET'])
def get_task_status(task_id):
    if task_id not in transcription_tasks:
        return jsonify({'error': 'Task not found'}), 404

    task = transcription_tasks[task_id]
    return jsonify({
        'task_id': task_id,
        'status': task['status'],
        'filename': task.get('filename'),
        'audio_info': task.get('audio_info'),
        'result': task.get('result')
    }), 200


@app.route('/api/export/<task_id>', methods=['GET'])
def export_transcription(task_id):
    if task_id not in transcription_tasks:
        return jsonify({'error': 'Task not found'}), 404

    task = transcription_tasks[task_id]
    if task['status'] != 'completed' or not task.get('result'):
        return jsonify({'error': 'Transcription not completed'}), 400

    export_format = request.args.get('format', 'json')

    if export_format == 'srt':
        import tempfile
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.srt')
        post_processor.timestamp_aligner.export_to_srt(task['result']['segments'], temp_file.name)
        temp_file.close()
        return send_file(temp_file.name, as_attachment=True, download_name=f'{task_id}.srt')

    elif export_format == 'vtt':
        import tempfile
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.vtt')
        post_processor.timestamp_aligner.export_to_vtt(task['result']['segments'], temp_file.name)
        temp_file.close()
        return send_file(temp_file.name, as_attachment=True, download_name=f'{task_id}.vtt')

    else:
        return jsonify(task['result']), 200


@app.route('/api/formats', methods=['GET'])
def get_supported_formats():
    return jsonify({
        'audio_formats': AudioProcessor.SUPPORTED_FORMATS,
        'export_formats': ['json', 'srt', 'vtt'],
        'languages': [
            {'code': 'zh', 'name': 'Chinese'},
            {'code': 'en', 'name': 'English'},
            {'code': 'ja', 'name': 'Japanese'},
            {'code': 'ko', 'name': 'Korean'},
            {'code': 'auto', 'name': 'Auto Detect'}
        ]
    }), 200


# Serve frontend
@app.route('/')
def index():
    frontend_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'frontend')
    return send_file(os.path.join(frontend_dir, 'index.html'))


@app.route('/js/<path:path>')
def serve_js(path):
    frontend_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'frontend')
    return send_file(os.path.join(frontend_dir, 'js', path))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
