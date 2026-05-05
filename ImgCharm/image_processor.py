from PIL import Image, ImageFilter, ImageDraw, ImageFont, ImageOps
import os


class ImageProcessor:
    @staticmethod
    def resize(img, width=None, height=None, keep_aspect_ratio=True):
        if width is None and height is None:
            return img

        original_width, original_height = img.size

        if keep_aspect_ratio:
            if width is None:
                ratio = height / original_height
                new_size = (int(original_width * ratio), height)
            elif height is None:
                ratio = width / original_width
                new_size = (width, int(original_height * ratio))
            else:
                ratio_w = width / original_width
                ratio_h = height / original_height
                ratio = min(ratio_w, ratio_h)
                new_size = (int(original_width * ratio), int(original_height * ratio))
        else:
            new_size = (width if width else original_width, height if height else original_height)

        return img.resize(new_size, Image.LANCZOS)

    @staticmethod
    def crop(img, x, y, width, height):
        return img.crop((x, y, x + width, y + height))

    @staticmethod
    def apply_filter(img, filter_type):
        filters = {
            'blur': ImageFilter.BLUR,
            'contour': ImageFilter.CONTOUR,
            'detail': ImageFilter.DETAIL,
            'edge_enhance': ImageFilter.EDGE_ENHANCE,
            'edge_enhance_more': ImageFilter.EDGE_ENHANCE_MORE,
            'emboss': ImageFilter.EMBOSS,
            'find_edges': ImageFilter.FIND_EDGES,
            'sharpen': ImageFilter.SHARPEN,
            'smooth': ImageFilter.SMOOTH,
            'smooth_more': ImageFilter.SMOOTH_MORE
        }
        if filter_type in filters:
            return img.filter(filters[filter_type])
        return img

    @staticmethod
    def grayscale(img):
        return ImageOps.grayscale(img)

    @staticmethod
    def invert(img):
        if img.mode != 'RGB':
            img = img.convert('RGB')
        return ImageOps.invert(img)

    @staticmethod
    def add_watermark(img, text, position='bottom-right', font_size=30, opacity=128):
        watermark = Image.new('RGBA', img.size, (255, 255, 255, 0))
        draw = ImageDraw.Draw(watermark)

        try:
            font = ImageFont.truetype("arial.ttf", font_size)
        except:
            font = ImageFont.load_default()

        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        width, height = img.size

        positions = {
            'top-left': (10, 10),
            'top-right': (width - text_width - 10, 10),
            'bottom-left': (10, height - text_height - 10),
            'bottom-right': (width - text_width - 10, height - text_height - 10),
            'center': ((width - text_width) // 2, (height - text_height) // 2)
        }

        x, y = positions.get(position, positions['bottom-right'])

        draw.text((x, y), text, font=font, fill=(255, 255, 255, opacity))

        if img.mode != 'RGBA':
            img = img.convert('RGBA')

        return Image.alpha_composite(img, watermark).convert('RGB')

    @staticmethod
    def rotate(img, angle):
        return img.rotate(angle, expand=True)

    @staticmethod
    def flip_horizontal(img):
        return ImageOps.mirror(img)

    @staticmethod
    def flip_vertical(img):
        return ImageOps.flip(img)

    @staticmethod
    def adjust_brightness(img, factor):
        from PIL import ImageEnhance
        enhancer = ImageEnhance.Brightness(img)
        return enhancer.enhance(factor)

    @staticmethod
    def adjust_contrast(img, factor):
        from PIL import ImageEnhance
        enhancer = ImageEnhance.Contrast(img)
        return enhancer.enhance(factor)

    @staticmethod
    def adjust_saturation(img, factor):
        from PIL import ImageEnhance
        enhancer = ImageEnhance.Color(img)
        return enhancer.enhance(factor)
