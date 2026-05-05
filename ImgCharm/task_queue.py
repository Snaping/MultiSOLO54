import threading
from queue import Queue
import time


class Task:
    def __init__(self, task_id, image_path, output_path, processors):
        self.task_id = task_id
        self.image_path = image_path
        self.output_path = output_path
        self.processors = processors
        self.status = 'pending'
        self.error = None
        self.progress = 0


class TaskQueue:
    def __init__(self, max_workers=4):
        self.task_queue = Queue()
        self.completed_tasks = []
        self.failed_tasks = []
        self.max_workers = max_workers
        self.workers = []
        self.is_running = False
        self.lock = threading.Lock()
        self.callback = None

    def add_task(self, task):
        self.task_queue.put(task)

    def set_callback(self, callback):
        self.callback = callback

    def process_task(self, task):
        from image_reader import ImageReader
        from image_processor import ImageProcessor

        try:
            task.status = 'processing'
            if self.callback:
                self.callback(task)

            img = ImageReader.read_image(task.image_path)
            if img is None:
                raise Exception("Failed to read image")

            total_steps = len(task.processors)
            for i, processor in enumerate(task.processors):
                func = processor['func']
                args = processor.get('args', {})

                if func == 'resize':
                    img = ImageProcessor.resize(img, **args)
                elif func == 'crop':
                    img = ImageProcessor.crop(img, **args)
                elif func == 'filter':
                    img = ImageProcessor.apply_filter(img, args['filter_type'])
                elif func == 'grayscale':
                    img = ImageProcessor.grayscale(img)
                elif func == 'invert':
                    img = ImageProcessor.invert(img)
                elif func == 'watermark':
                    img = ImageProcessor.add_watermark(img, **args)
                elif func == 'rotate':
                    img = ImageProcessor.rotate(img, **args)
                elif func == 'flip_horizontal':
                    img = ImageProcessor.flip_horizontal(img)
                elif func == 'flip_vertical':
                    img = ImageProcessor.flip_vertical(img)
                elif func == 'brightness':
                    img = ImageProcessor.adjust_brightness(img, **args)
                elif func == 'contrast':
                    img = ImageProcessor.adjust_contrast(img, **args)
                elif func == 'saturation':
                    img = ImageProcessor.adjust_saturation(img, **args)

                task.progress = int((i + 1) / total_steps * 100)
                if self.callback:
                    self.callback(task)

            ImageReader.save_image(img, task.output_path)
            task.status = 'completed'
            task.progress = 100

            with self.lock:
                self.completed_tasks.append(task)

        except Exception as e:
            task.status = 'failed'
            task.error = str(e)
            with self.lock:
                self.failed_tasks.append(task)

        if self.callback:
            self.callback(task)

    def worker(self):
        while self.is_running:
            try:
                task = self.task_queue.get(timeout=1)
                self.process_task(task)
                self.task_queue.task_done()
            except:
                continue

    def start(self):
        if self.is_running:
            return

        self.is_running = True
        self.workers = []
        for _ in range(self.max_workers):
            t = threading.Thread(target=self.worker)
            t.daemon = True
            t.start()
            self.workers.append(t)

    def stop(self):
        self.is_running = False
        for t in self.workers:
            t.join()

    def get_queue_size(self):
        return self.task_queue.qsize()

    def get_status(self):
        return {
            'pending': self.task_queue.qsize(),
            'completed': len(self.completed_tasks),
            'failed': len(self.failed_tasks)
        }

    def clear(self):
        while not self.task_queue.empty():
            try:
                self.task_queue.get_nowait()
            except:
                break
        self.completed_tasks = []
        self.failed_tasks = []
