import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

class Exporter:
    def __init__(self):
        self.output_dir = 'output'
        os.makedirs(self.output_dir, exist_ok=True)
        self._register_fonts()
    
    def _register_fonts(self):
        try:
            pdfmetrics.registerFont(TTFont('SimHei', 'simhei.ttf'))
            self.font_name = 'SimHei'
        except:
            self.font_name = 'Helvetica'
    
    def export_to_text(self, text, filename='ocr_result'):
        filepath = os.path.join(self.output_dir, f'{filename}.txt')
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(text)
        return filepath
    
    def export_to_pdf(self, text, filename='ocr_result'):
        filepath = os.path.join(self.output_dir, f'{filename}.pdf')
        
        c = canvas.Canvas(filepath, pagesize=A4)
        width, height = A4
        
        margin = inch
        x = margin
        y = height - margin
        line_height = 24
        max_width = width - 2 * margin
        
        c.setFont(self.font_name, 12)
        
        title = "OCR识别结果"
        c.setFont(self.font_name, 18)
        c.drawString(x, y, title)
        y -= 40
        c.setFont(self.font_name, 12)
        
        lines = text.split('\n')
        for line in lines:
            if y < margin:
                c.showPage()
                c.setFont(self.font_name, 12)
                y = height - margin
            
            if c.stringWidth(line, self.font_name, 12) > max_width:
                words = line.split(' ')
                current_line = ''
                for word in words:
                    test_line = current_line + word + ' '
                    if c.stringWidth(test_line, self.font_name, 12) <= max_width:
                        current_line = test_line
                    else:
                        c.drawString(x, y, current_line)
                        y -= line_height
                        if y < margin:
                            c.showPage()
                            c.setFont(self.font_name, 12)
                            y = height - margin
                        current_line = word + ' '
                if current_line:
                    c.drawString(x, y, current_line)
                    y -= line_height
            else:
                c.drawString(x, y, line)
                y -= line_height
        
        c.save()
        return filepath