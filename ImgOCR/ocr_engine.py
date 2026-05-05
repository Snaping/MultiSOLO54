import cv2
import numpy as np
import logging

logger = logging.getLogger(__name__)

class OCREngine:
    def __init__(self, auto_init_easyocr=True):
        self.engines = {
            'tesseract': None,
            'easyocr': None,
            'simple': None
        }
        self.current_engine = None
        self._initialize_engines(auto_init_easyocr)
        
    def _initialize_engines(self, auto_init_easyocr):
        if self._init_tesseract():
            self.current_engine = 'tesseract'
            logger.info("Tesseract OCR engine initialized")
        elif auto_init_easyocr and self._init_easyocr():
            self.current_engine = 'easyocr'
            logger.info("EasyOCR engine initialized")
        else:
            self._init_simple()
            self.current_engine = 'simple'
            logger.info("Using simple OCR mode (fallback)")
    
    def get_available_models(self):
        available = []
        if self.engines['tesseract'] is not None:
            available.append('tesseract')
        if self.engines['easyocr'] is not None:
            available.append('easyocr')
        if self.engines['simple'] is not None:
            available.append('simple')
        return available
    
    def get_supported_languages(self):
        return {
            'tesseract': ['ch', 'en', 'fr', 'de', 'ja', 'ko'],
            'easyocr': ['ch', 'en', 'fr', 'de', 'ja', 'ko'],
            'simple': ['en']
        }
    
    def get_engine_status(self):
        return {
            'tesseract': self.engines['tesseract'] is not None,
            'easyocr': self.engines['easyocr'] is not None,
            'simple': self.engines['simple'] is not None,
            'current': self.current_engine
        }
    
    def _init_tesseract(self):
        try:
            import pytesseract
            try:
                pytesseract.get_tesseract_version()
            except Exception:
                logger.warning("Tesseract command not found in PATH")
                return False
            self.engines['tesseract'] = pytesseract
            return True
        except ImportError:
            logger.info("pytesseract module not installed")
            return False
        except Exception as e:
            logger.error(f"Tesseract initialization failed: {e}")
            return False
    
    def _init_easyocr(self):
        try:
            import easyocr
            logger.info("Initializing EasyOCR...")
            try:
                self.engines['easyocr'] = easyocr.Reader(['ch_sim', 'en'], gpu=False)
                logger.info("EasyOCR initialized successfully")
                return True
            except Exception as e:
                if "urlopen error" in str(e) or "Connection refused" in str(e) or "timed out" in str(e):
                    logger.warning(f"EasyOCR model download failed (network issue): {str(e)[:100]}")
                else:
                    logger.error(f"EasyOCR initialization failed: {e}")
                return False
        except ImportError:
            logger.info("easyocr module not installed")
            return False
    
    def _init_simple(self):
        try:
            self.engines['simple'] = 'simple'
            return True
        except Exception as e:
            logger.error(f"Simple OCR initialization failed: {e}")
            return False
    
    def recognize(self, image_path, model=None, lang='ch'):
        if model is None:
            model = self.current_engine
        
        if model is None:
            raise RuntimeError("No OCR engine available")
        
        if model not in self.engines:
            raise ValueError(f"Unsupported model: {model}")
        
        if self.engines[model] is None:
            if model == 'tesseract':
                if not self._init_tesseract():
                    raise RuntimeError("Tesseract not available. Please install Tesseract OCR engine.")
            elif model == 'easyocr':
                if not self._init_easyocr():
                    raise RuntimeError("EasyOCR not available. Check network or install Tesseract.")
            elif model == 'simple':
                self._init_simple()
        
        logger.info(f"Using {model} engine, lang: {lang}")
        
        if model == 'tesseract':
            return self._recognize_tesseract(image_path, lang)
        elif model == 'easyocr':
            return self._recognize_easyocr(image_path, lang)
        elif model == 'simple':
            return self._recognize_simple(image_path)
    
    def _recognize_tesseract(self, image_path, lang):
        pytesseract = self.engines['tesseract']
        lang_map = {
            'ch': 'chi_sim',
            'en': 'eng',
            'fr': 'fra',
            'de': 'deu',
            'ja': 'jpn',
            'ko': 'kor'
        }
        target_lang = lang_map.get(lang, 'chi_sim')
        
        try:
            img = cv2.imread(image_path)
            if img is None:
                raise ValueError(f"无法读取图片: {image_path}")
            
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            text = pytesseract.image_to_string(gray, lang=target_lang)
            return {'text': text.strip(), 'boxes': []}
        except Exception as e:
            logger.error(f"Tesseract error: {e}")
            raise
    
    def _recognize_easyocr(self, image_path, lang):
        reader = self.engines['easyocr']
        lang_map = {
            'ch': 'ch_sim',
            'en': 'en',
            'fr': 'fr',
            'de': 'de',
            'ja': 'ja',
            'ko': 'ko'
        }
        target_lang = lang_map.get(lang, 'ch_sim')
        
        try:
            result = reader.readtext(image_path, detail=1)
            text = ''
            boxes = []
            for detection in result:
                text += detection[1] + '\n'
                boxes.append({
                    'box': detection[0],
                    'text': detection[1],
                    'confidence': float(detection[2])
                })
            return {'text': text.strip(), 'boxes': boxes}
        except Exception as e:
            logger.error(f"EasyOCR error: {e}")
            raise
    
    def _recognize_simple(self, image_path):
        try:
            img = cv2.imread(image_path)
            if img is None:
                return {'text': '❌ 无法读取图片文件', 'boxes': []}
            
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]
            contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            text = "⚠ 当前使用简易模式（识别能力有限）\n\n"
            text += "📖 安装建议：\n"
            text += "1. Tesseract OCR（推荐）\n"
            text += "   - Windows: 下载安装 UB-Mannheim/tesseract\n"
            text += "   - 添加安装目录到系统PATH\n"
            text += "\n2. EasyOCR（需要网络）\n"
            text += "   - 首次使用需要下载约1GB的模型文件\n"
            text += "\n📷 图片信息：\n"
            text += f"   - 尺寸: {img.shape[1]} x {img.shape[0]} px\n"
            text += f"   - 检测到文本区域: {len(contours)} 个\n\n"
            text += "💡 提示：安装Tesseract后重启服务即可获得完整OCR功能"
            
            return {'text': text.strip(), 'boxes': []}
        except Exception as e:
            logger.error(f"Simple OCR error: {e}")
            return {'text': f'识别失败: {str(e)}', 'boxes': []}