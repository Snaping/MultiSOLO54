from PIL import Image
import os


class ImageReader:
    SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tiff', '.webp']

    @staticmethod
    def is_supported_format(file_path):
        ext = os.path.splitext(file_path)[1].lower()
        return ext in ImageReader.SUPPORTED_FORMATS

    @staticmethod
    def read_image(file_path):
        try:
            img = Image.open(file_path)
            img.load()
            return img
        except Exception as e:
            print(f"Error reading {file_path}: {e}")
            return None

    @staticmethod
    def get_image_info(file_path):
        try:
            img = Image.open(file_path)
            info = {
                'path': file_path,
                'format': img.format,
                'mode': img.mode,
                'size': img.size,
                'width': img.width,
                'height': img.height
            }
            return info
        except Exception as e:
            print(f"Error getting info for {file_path}: {e}")
            return None

    @staticmethod
    def save_image(img, output_path, format=None, quality=95):
        try:
            img.save(output_path, format=format, quality=quality)
            return True
        except Exception as e:
            print(f"Error saving image: {e}")
            return False
