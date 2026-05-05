from flask import Flask, request, jsonify, render_template, send_file
from flask_cors import CORS
import os
import uuid
import logging

app = Flask(__name__)
CORS(app)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'output'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['OUTPUT_FOLDER'] = OUTPUT_FOLDER

def safe_import():
    try:
        from ocr_engine import OCREngine
        from image_processor import ImageProcessor
        from exporter import Exporter
        return OCREngine, ImageProcessor, Exporter
    except Exception as e:
        logger.error(f"Failed to import modules: {e}")
        return None, None, None

OCREngine, ImageProcessor, Exporter = safe_import()

ocr_engine = None
image_processor = None
exporter = None

if OCREngine:
    try:
        ocr_engine = OCREngine(auto_init_easyocr=False)
        image_processor = ImageProcessor()
        exporter = Exporter()
        logger.info("Successfully initialized OCR engine and processors")
    except Exception as e:
        logger.error(f"Failed to initialize engines: {e}")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/models', methods=['GET'])
def get_models():
    if ocr_engine:
        return jsonify({'models': ocr_engine.get_available_models()})
    return jsonify({'models': []}), 503

@app.route('/api/languages', methods=['GET'])
def get_languages():
    if ocr_engine:
        return jsonify({'languages': ocr_engine.get_supported_languages()})
    return jsonify({'languages': {}}), 503

@app.route('/api/health', methods=['GET'])
def health_check():
    status = {
        'ocr_engine_ready': ocr_engine is not None,
        'image_processor_ready': image_processor is not None,
        'exporter_ready': exporter is not None,
        'models': ocr_engine.get_available_models() if ocr_engine else []
    }
    return jsonify(status)

@app.route('/api/process', methods=['POST'])
def process_image():
    try:
        if not ocr_engine or not image_processor:
            return jsonify({'error': 'OCR服务未就绪，请稍后重试'}), 503
        
        if 'image' not in request.files:
            return jsonify({'error': '未提供图片文件'}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': '未选择文件'}), 400
        
        filename = str(uuid.uuid4()) + os.path.splitext(file.filename)[1]
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        try:
            file.save(filepath)
            logger.info(f"File saved: {filepath}")
        except Exception as e:
            return jsonify({'error': f'文件保存失败: {str(e)}'}), 500
        
        model = request.form.get('model', 'tesseract')
        lang = request.form.get('lang', 'ch')
        
        logger.info(f"Processing image with model: {model}, lang: {lang}")
        
        preprocess_options = {
            'deskew': request.form.get('deskew', 'false').lower() == 'true',
            'remove_background': request.form.get('remove_background', 'false').lower() == 'true',
            'rotate': int(request.form.get('rotate', 0)),
            'crop': request.form.get('crop', 'false').lower() == 'true',
            'crop_area': request.form.get('crop_area', '')
        }
        
        try:
            processed_image = image_processor.process(filepath, preprocess_options)
            logger.info(f"Image preprocessed: {processed_image}")
        except Exception as e:
            logger.error(f"Image preprocessing failed: {e}")
            return jsonify({'error': f'图片预处理失败: {str(e)}'}), 500
        
        try:
            result = ocr_engine.recognize(processed_image, model, lang)
            logger.info(f"OCR completed, text length: {len(result.get('text', ''))}")
        except Exception as e:
            logger.error(f"OCR recognition failed: {e}")
            return jsonify({'error': f'识别失败: {str(e)}'}), 500
        
        return jsonify({
            'success': True,
            'text': result['text'],
            'boxes': result['boxes'],
            'image_path': filename
        })
    
    except Exception as e:
        logger.error(f"Unexpected error in process_image: {e}")
        return jsonify({'error': f'服务器内部错误: {str(e)}'}), 500

@app.route('/api/export', methods=['POST'])
def export_result():
    try:
        if not exporter:
            return jsonify({'error': '导出服务未就绪'}), 503
        
        data = request.json
        if not data:
            return jsonify({'error': '缺少请求数据'}), 400
        
        text = data.get('text', '')
        format_type = data.get('format', 'txt')
        filename = data.get('filename', 'ocr_result')
        
        if not text.strip():
            return jsonify({'error': '没有可导出的内容'}), 400
        
        try:
            if format_type == 'txt':
                output_path = exporter.export_to_text(text, filename)
                logger.info(f"Exported to TXT: {output_path}")
                return send_file(output_path, as_attachment=True, download_name=f'{filename}.txt')
            elif format_type == 'pdf':
                output_path = exporter.export_to_pdf(text, filename)
                logger.info(f"Exported to PDF: {output_path}")
                return send_file(output_path, as_attachment=True, download_name=f'{filename}.pdf')
            else:
                return jsonify({'error': '不支持的导出格式'}), 400
        except Exception as e:
            logger.error(f"Export failed: {e}")
            return jsonify({'error': f'导出失败: {str(e)}'}), 500
    
    except Exception as e:
        logger.error(f"Unexpected error in export_result: {e}")
        return jsonify({'error': f'服务器内部错误: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)