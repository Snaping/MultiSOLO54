import cv2
import numpy as np
from skimage.transform import rotate
from skimage.feature import canny
from skimage.transform import hough_line, hough_line_peaks
from PIL import Image

class ImageProcessor:
    def __init__(self):
        pass
    
    def process(self, image_path, options):
        img = cv2.imread(image_path)
        
        if options.get('rotate', 0) != 0:
            img = self.rotate_image(img, options['rotate'])
        
        if options.get('deskew', False):
            img = self.deskew_image(img)
        
        if options.get('remove_background', False):
            img = self.remove_background(img)
        
        if options.get('crop', False):
            crop_area = options.get('crop_area', '')
            if crop_area:
                img = self.crop_image(img, crop_area)
        
        temp_path = image_path.replace('.', '_processed.')
        cv2.imwrite(temp_path, img)
        return temp_path
    
    def rotate_image(self, img, angle):
        (h, w) = img.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, angle, 1.0)
        rotated = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        return rotated
    
    def deskew_image(self, img):
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        gray = cv2.bitwise_not(gray)
        
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)[1]
        
        coords = np.column_stack(np.where(thresh > 0))
        angle = cv2.minAreaRect(coords)[-1]
        
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        
        (h, w) = img.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, angle, 1.0)
        deskewed = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        
        return deskewed
    
    def remove_background(self, img):
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]
        
        kernel = np.ones((3, 3), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=2)
        
        bgd_model = np.zeros((1, 65), np.float64)
        fgd_model = np.zeros((1, 65), np.float64)
        
        rect = (1, 1, img.shape[1]-2, img.shape[0]-2)
        cv2.grabCut(img, mask, rect, bgd_model, fgd_model, 5, cv2.GC_INIT_WITH_RECT)
        
        mask2 = np.where((mask == 2) | (mask == 0), 0, 1).astype('uint8')
        img = img * mask2[:, :, np.newaxis]
        
        return img
    
    def crop_image(self, img, crop_area):
        try:
            coords = list(map(int, crop_area.split(',')))
            if len(coords) == 4:
                x1, y1, x2, y2 = coords
                return img[y1:y2, x1:x2]
        except:
            pass
        return img