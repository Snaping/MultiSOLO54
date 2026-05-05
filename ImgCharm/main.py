import tkinter as tk
from tkinter import ttk, filedialog, messagebox
import os
from PIL import Image, ImageTk
from image_reader import ImageReader
from image_processor import ImageProcessor
from task_queue import TaskQueue, Task
import threading


class ImageProcessorApp:
    def __init__(self, root):
        self.root = root
        self.root.title("图片批量处理工具 - ImgCharm")
        self.root.geometry("1200x800")

        self.image_files = []
        self.task_queue = TaskQueue(max_workers=4)
        self.task_queue.set_callback(self.on_task_update)

        self.setup_ui()

    def setup_ui(self):
        main_frame = ttk.Frame(self.root, padding="10")
        main_frame.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        self.root.columnconfigure(0, weight=1)
        self.root.rowconfigure(0, weight=1)
        main_frame.columnconfigure(1, weight=1)
        main_frame.columnconfigure(2, weight=1)
        main_frame.rowconfigure(0, weight=1)

        self.create_file_section(main_frame, 0, 0)
        self.create_preview_section(main_frame, 0, 1)
        self.create_processing_section(main_frame, 0, 2)
        self.create_queue_section(main_frame, 1, 0)

    def create_file_section(self, parent, row, col):
        frame = ttk.LabelFrame(parent, text="图片文件", padding="10")
        frame.grid(row=row, column=col, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5, padx=5)
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(1, weight=1)

        btn_frame = ttk.Frame(frame)
        btn_frame.grid(row=0, column=0, sticky=(tk.W, tk.E))

        ttk.Button(btn_frame, text="添加文件", command=self.add_files).pack(side=tk.LEFT, padx=5)
        ttk.Button(btn_frame, text="添加文件夹", command=self.add_folder).pack(side=tk.LEFT, padx=5)
        ttk.Button(btn_frame, text="清空列表", command=self.clear_files).pack(side=tk.LEFT, padx=5)

        list_frame = ttk.Frame(frame)
        list_frame.grid(row=1, column=0, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5)
        list_frame.columnconfigure(0, weight=1)
        list_frame.rowconfigure(0, weight=1)

        self.file_listbox = tk.Listbox(list_frame, height=15)
        self.file_listbox.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))
        self.file_listbox.bind('<<ListboxSelect>>', self.on_file_select)

        scrollbar = ttk.Scrollbar(list_frame, orient=tk.VERTICAL, command=self.file_listbox.yview)
        scrollbar.grid(row=0, column=1, sticky=(tk.N, tk.S))
        self.file_listbox.config(yscrollcommand=scrollbar.set)

    def create_preview_section(self, parent, row, col):
        frame = ttk.LabelFrame(parent, text="图片预览", padding="10")
        frame.grid(row=row, column=col, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5, padx=5)
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(0, weight=1)

        self.preview_label = ttk.Label(frame, text="选择图片查看预览", anchor=tk.CENTER)
        self.preview_label.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        self.preview_image = None
        self.current_preview_path = None

        ttk.Button(frame, text="预览处理效果", command=self.preview_processing).grid(row=1, column=0, pady=5)

    def create_processing_section(self, parent, row, col):
        frame = ttk.LabelFrame(parent, text="处理选项", padding="10")
        frame.grid(row=row, column=col, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5, padx=5)
        frame.columnconfigure(0, weight=1)

        self.resize_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="缩放", variable=self.resize_var, command=self.on_processing_change).grid(row=0, column=0, sticky=tk.W, pady=2)

        resize_frame = ttk.Frame(frame)
        resize_frame.grid(row=1, column=0, sticky=tk.W, padx=20, pady=2)
        ttk.Label(resize_frame, text="宽度:").pack(side=tk.LEFT)
        self.resize_width = ttk.Entry(resize_frame, width=8)
        self.resize_width.pack(side=tk.LEFT, padx=5)
        ttk.Label(resize_frame, text="高度:").pack(side=tk.LEFT)
        self.resize_height = ttk.Entry(resize_frame, width=8)
        self.resize_height.pack(side=tk.LEFT, padx=5)
        self.keep_ratio_var = tk.BooleanVar(value=True)
        ttk.Checkbutton(resize_frame, text="保持比例", variable=self.keep_ratio_var, command=self.on_processing_change).pack(side=tk.LEFT)

        self.crop_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="裁剪", variable=self.crop_var, command=self.on_processing_change).grid(row=2, column=0, sticky=tk.W, pady=2)

        crop_frame = ttk.Frame(frame)
        crop_frame.grid(row=3, column=0, sticky=tk.W, padx=20, pady=2)
        ttk.Label(crop_frame, text="X:").pack(side=tk.LEFT)
        self.crop_x = ttk.Entry(crop_frame, width=6)
        self.crop_x.pack(side=tk.LEFT, padx=5)
        ttk.Label(crop_frame, text="Y:").pack(side=tk.LEFT)
        self.crop_y = ttk.Entry(crop_frame, width=6)
        self.crop_y.pack(side=tk.LEFT, padx=5)
        ttk.Label(crop_frame, text="宽:").pack(side=tk.LEFT)
        self.crop_w = ttk.Entry(crop_frame, width=6)
        self.crop_w.pack(side=tk.LEFT, padx=5)
        ttk.Label(crop_frame, text="高:").pack(side=tk.LEFT)
        self.crop_h = ttk.Entry(crop_frame, width=6)
        self.crop_h.pack(side=tk.LEFT, padx=5)

        self.filter_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="滤镜", variable=self.filter_var, command=self.on_processing_change).grid(row=4, column=0, sticky=tk.W, pady=2)

        filter_frame = ttk.Frame(frame)
        filter_frame.grid(row=5, column=0, sticky=tk.W, padx=20, pady=2)
        self.filter_type = ttk.Combobox(filter_frame, values=[
            'blur', 'contour', 'detail', 'edge_enhance', 'emboss',
            'find_edges', 'sharpen', 'smooth'
        ], width=15)
        self.filter_type.current(0)
        self.filter_type.bind('<<ComboboxSelected>>', lambda e: self.on_processing_change())
        self.filter_type.pack(side=tk.LEFT)

        self.grayscale_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="灰度化", variable=self.grayscale_var, command=self.on_processing_change).grid(row=6, column=0, sticky=tk.W, pady=2)

        self.watermark_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="水印", variable=self.watermark_var, command=self.on_processing_change).grid(row=7, column=0, sticky=tk.W, pady=2)

        watermark_frame = ttk.Frame(frame)
        watermark_frame.grid(row=8, column=0, sticky=tk.W, padx=20, pady=2)
        ttk.Label(watermark_frame, text="文字:").pack(side=tk.LEFT)
        self.watermark_text = ttk.Entry(watermark_frame, width=20)
        self.watermark_text.insert(0, "ImgCharm")
        self.watermark_text.bind('<KeyRelease>', lambda e: self.on_processing_change())
        self.watermark_text.pack(side=tk.LEFT, padx=5)
        ttk.Label(watermark_frame, text="位置:").pack(side=tk.LEFT)
        self.watermark_pos = ttk.Combobox(watermark_frame, values=[
            'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'
        ], width=12)
        self.watermark_pos.current(3)
        self.watermark_pos.bind('<<ComboboxSelected>>', lambda e: self.on_processing_change())
        self.watermark_pos.pack(side=tk.LEFT)

        self.rotate_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="旋转", variable=self.rotate_var, command=self.on_processing_change).grid(row=9, column=0, sticky=tk.W, pady=2)

        rotate_frame = ttk.Frame(frame)
        rotate_frame.grid(row=10, column=0, sticky=tk.W, padx=20, pady=2)
        self.rotate_angle = ttk.Entry(rotate_frame, width=8)
        self.rotate_angle.insert(0, "90")
        self.rotate_angle.bind('<KeyRelease>', lambda e: self.on_processing_change())
        self.rotate_angle.pack(side=tk.LEFT)
        ttk.Label(rotate_frame, text="度").pack(side=tk.LEFT)

        self.flip_h_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="水平翻转", variable=self.flip_h_var, command=self.on_processing_change).grid(row=11, column=0, sticky=tk.W, pady=2)

        self.flip_v_var = tk.BooleanVar()
        ttk.Checkbutton(frame, text="垂直翻转", variable=self.flip_v_var, command=self.on_processing_change).grid(row=12, column=0, sticky=tk.W, pady=2)

        ttk.Separator(frame, orient=tk.HORIZONTAL).grid(row=13, column=0, sticky=(tk.W, tk.E), pady=10)

        ttk.Label(frame, text="输出文件夹:").grid(row=14, column=0, sticky=tk.W)
        output_frame = ttk.Frame(frame)
        output_frame.grid(row=15, column=0, sticky=(tk.W, tk.E), pady=2)
        self.output_path = ttk.Entry(output_frame, width=30)
        self.output_path.pack(side=tk.LEFT, fill=tk.X, expand=True)
        ttk.Button(output_frame, text="浏览...", command=self.select_output).pack(side=tk.LEFT, padx=5)

        ttk.Separator(frame, orient=tk.HORIZONTAL).grid(row=16, column=0, sticky=(tk.W, tk.E), pady=10)

        btn_frame2 = ttk.Frame(frame)
        btn_frame2.grid(row=17, column=0, sticky=tk.W)
        ttk.Button(btn_frame2, text="开始处理", command=self.start_processing).pack(side=tk.LEFT, padx=5)
        ttk.Button(btn_frame2, text="停止", command=self.stop_processing).pack(side=tk.LEFT, padx=5)

    def create_queue_section(self, parent, row, col):
        frame = ttk.LabelFrame(parent, text="任务队列", padding="10")
        frame.grid(row=row, column=col, columnspan=3, sticky=(tk.W, tk.E, tk.N, tk.S), pady=5, padx=5)
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(0, weight=1)

        columns = ('id', 'file', 'status', 'progress')
        self.tree = ttk.Treeview(frame, columns=columns, show='headings', height=8)
        self.tree.heading('id', text='ID')
        self.tree.heading('file', text='文件')
        self.tree.heading('status', text='状态')
        self.tree.heading('progress', text='进度')
        self.tree.column('id', width=50)
        self.tree.column('file', width=200)
        self.tree.column('status', width=80)
        self.tree.column('progress', width=80)
        self.tree.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        scrollbar = ttk.Scrollbar(frame, orient=tk.VERTICAL, command=self.tree.yview)
        scrollbar.grid(row=0, column=1, sticky=(tk.N, tk.S))
        self.tree.config(yscrollcommand=scrollbar.set)

        self.status_label = ttk.Label(frame, text="待处理: 0 | 已完成: 0 | 失败: 0")
        self.status_label.grid(row=1, column=0, columnspan=2, sticky=tk.W, pady=5)

    def add_files(self):
        files = filedialog.askopenfilenames(
            title="选择图片文件",
            filetypes=[("图片文件", "*.jpg *.jpeg *.png *.bmp *.gif *.tiff *.webp"), ("所有文件", "*.*")]
        )
        for f in files:
            if f not in self.image_files:
                self.image_files.append(f)
                self.file_listbox.insert(tk.END, os.path.basename(f))

    def add_folder(self):
        folder = filedialog.askdirectory(title="选择文件夹")
        if folder:
            for root, dirs, files in os.walk(folder):
                for f in files:
                    full_path = os.path.join(root, f)
                    if ImageReader.is_supported_format(full_path) and full_path not in self.image_files:
                        self.image_files.append(full_path)
                        self.file_listbox.insert(tk.END, os.path.basename(full_path))

    def clear_files(self):
        self.image_files = []
        self.file_listbox.delete(0, tk.END)
        self.preview_label.config(text="选择图片查看预览", image="")
        if self.preview_image:
            self.preview_image = None
            self.current_preview_path = None

    def on_file_select(self, event):
        selection = self.file_listbox.curselection()
        if selection:
            index = selection[0]
            if index < len(self.image_files):
                self.show_preview(self.image_files[index], apply_processing=False)

    def on_processing_change(self):
        if self.current_preview_path:
            self.show_preview(self.current_preview_path, apply_processing=True)

    def show_preview(self, image_path, apply_processing=False):
        try:
            if not os.path.exists(image_path):
                return

            img = Image.open(image_path)
            original_img = img.copy()

            if apply_processing:
                processors = self.get_processors()
                for processor in processors:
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

            preview_width, preview_height = 350, 350
            img.thumbnail((preview_width, preview_height), Image.LANCZOS)

            if img.mode == 'RGBA':
                bg = Image.new('RGB', img.size, (255, 255, 255))
                bg.paste(img, mask=img.split()[3])
                img = bg
            elif img.mode != 'RGB':
                img = img.convert('RGB')

            self.preview_image = ImageTk.PhotoImage(img)
            self.preview_label.config(image=self.preview_image, text="")
            self.current_preview_path = image_path

        except Exception as e:
            self.preview_label.config(text=f"预览失败: {str(e)}")

    def preview_processing(self):
        if self.current_preview_path:
            self.show_preview(self.current_preview_path, apply_processing=True)

    def select_output(self):
        folder = filedialog.askdirectory(title="选择输出文件夹")
        if folder:
            self.output_path.delete(0, tk.END)
            self.output_path.insert(0, folder)

    def get_processors(self):
        processors = []

        if self.resize_var.get():
            args = {}
            if self.resize_width.get():
                args['width'] = int(self.resize_width.get())
            if self.resize_height.get():
                args['height'] = int(self.resize_height.get())
            args['keep_aspect_ratio'] = self.keep_ratio_var.get()
            processors.append({'func': 'resize', 'args': args})

        if self.crop_var.get():
            args = {
                'x': int(self.crop_x.get() or 0),
                'y': int(self.crop_y.get() or 0),
                'width': int(self.crop_w.get() or 100),
                'height': int(self.crop_h.get() or 100)
            }
            processors.append({'func': 'crop', 'args': args})

        if self.filter_var.get():
            processors.append({'func': 'filter', 'args': {'filter_type': self.filter_type.get()}})

        if self.grayscale_var.get():
            processors.append({'func': 'grayscale'})

        if self.watermark_var.get():
            args = {
                'text': self.watermark_text.get(),
                'position': self.watermark_pos.get(),
                'font_size': 30,
                'opacity': 128
            }
            processors.append({'func': 'watermark', 'args': args})

        if self.rotate_var.get():
            processors.append({'func': 'rotate', 'args': {'angle': int(self.rotate_angle.get() or 90)}})

        if self.flip_h_var.get():
            processors.append({'func': 'flip_horizontal'})

        if self.flip_v_var.get():
            processors.append({'func': 'flip_vertical'})

        return processors

    def start_processing(self):
        if not self.image_files:
            messagebox.showwarning("警告", "请先添加图片文件！")
            return

        output_dir = self.output_path.get()
        if not output_dir:
            messagebox.showwarning("警告", "请选择输出文件夹！")
            return

        os.makedirs(output_dir, exist_ok=True)

        processors = self.get_processors()
        if not processors:
            messagebox.showwarning("警告", "请至少选择一个处理选项！")
            return

        self.task_queue.clear()
        self.tree.delete(*self.tree.get_children())

        for i, img_path in enumerate(self.image_files):
            filename = os.path.basename(img_path)
            name, ext = os.path.splitext(filename)
            output_path = os.path.join(output_dir, f"{name}_processed{ext}")
            task = Task(i + 1, img_path, output_path, processors)
            self.task_queue.add_task(task)
            self.tree.insert('', tk.END, values=(task.task_id, filename, 'pending', '0%'))

        self.task_queue.start()

    def stop_processing(self):
        self.task_queue.stop()
        messagebox.showinfo("提示", "已停止处理")

    def on_task_update(self, task):
        def update_ui():
            for item in self.tree.get_children():
                values = self.tree.item(item, 'values')
                if int(values[0]) == task.task_id:
                    self.tree.item(item, values=(task.task_id, os.path.basename(task.image_path), task.status, f"{task.progress}%"))
                    break
            status = self.task_queue.get_status()
            self.status_label.config(text=f"待处理: {status['pending']} | 已完成: {status['completed']} | 失败: {status['failed']}")

        self.root.after(0, update_ui)


def main():
    root = tk.Tk()
    app = ImageProcessorApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()