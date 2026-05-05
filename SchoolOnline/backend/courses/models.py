from django.db import models
from django.contrib.auth.models import User


class Course(models.Model):
    title = models.CharField(max_length=200, verbose_name="课程标题")
    description = models.TextField(verbose_name="课程描述")
    thumbnail = models.URLField(max_length=500, blank=True, null=True, verbose_name="课程封面图")
    teacher = models.CharField(max_length=100, verbose_name="授课教师")
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="课程价格")
    is_published = models.BooleanField(default=False, verbose_name="是否发布")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="更新时间")

    class Meta:
        verbose_name = "课程"
        verbose_name_plural = "课程"
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def get_chapters(self):
        return self.chapters.all().order_by('order')


class Chapter(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='chapters', verbose_name="所属课程")
    title = models.CharField(max_length=200, verbose_name="章节标题")
    order = models.IntegerField(default=0, verbose_name="章节顺序")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")

    class Meta:
        verbose_name = "章节"
        verbose_name_plural = "章节"
        ordering = ['order']

    def __str__(self):
        return f"{self.course.title} - {self.title}"

    def get_videos(self):
        return self.videos.all().order_by('order')


class Video(models.Model):
    chapter = models.ForeignKey(Chapter, on_delete=models.CASCADE, related_name='videos', verbose_name="所属章节")
    title = models.CharField(max_length=200, verbose_name="视频标题")
    description = models.TextField(blank=True, verbose_name="视频描述")
    video_url = models.URLField(max_length=500, verbose_name="视频URL (HLS流地址)")
    duration = models.IntegerField(default=0, verbose_name="视频时长(秒)")
    order = models.IntegerField(default=0, verbose_name="视频顺序")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")

    class Meta:
        verbose_name = "视频"
        verbose_name_plural = "视频"
        ordering = ['order']

    def __str__(self):
        return f"{self.chapter.title} - {self.title}"


class Question(models.Model):
    QUESTION_TYPES = [
        ('choice', '选择题'),
        ('true_false', '判断题'),
        ('blank', '填空题'),
    ]

    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name='questions', verbose_name="关联视频")
    question_type = models.CharField(max_length=20, choices=QUESTION_TYPES, verbose_name="题目类型")
    question_text = models.TextField(verbose_name="题目内容")
    options = models.JSONField(blank=True, null=True, verbose_name="选项内容")
    correct_answer = models.TextField(verbose_name="正确答案")
    explanation = models.TextField(blank=True, verbose_name="答案解析")
    score = models.IntegerField(default=10, verbose_name="分值")
    order = models.IntegerField(default=0, verbose_name="题目顺序")

    class Meta:
        verbose_name = "题目"
        verbose_name_plural = "题目"
        ordering = ['order']

    def __str__(self):
        return f"{self.video.title} - Q{self.order + 1}"


class LearningProgress(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='learning_progress', verbose_name="用户")
    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name='progress_records', verbose_name="视频")
    progress = models.FloatField(default=0, verbose_name="播放进度(百分比)")
    last_position = models.IntegerField(default=0, verbose_name="上次播放位置(秒)")
    is_completed = models.BooleanField(default=False, verbose_name="是否完成")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="更新时间")

    class Meta:
        verbose_name = "学习进度"
        verbose_name_plural = "学习进度"
        unique_together = ['user', 'video']

    def __str__(self):
        return f"{self.user.username} - {self.video.title}"


class QuizAttempt(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='quiz_attempts', verbose_name="用户")
    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name='quiz_attempts', verbose_name="视频")
    answers = models.JSONField(verbose_name="用户答案")
    score = models.IntegerField(default=0, verbose_name="得分")
    total_score = models.IntegerField(default=0, verbose_name="总分")
    is_passed = models.BooleanField(default=False, verbose_name="是否通过")
    submitted_at = models.DateTimeField(auto_now_add=True, verbose_name="提交时间")

    class Meta:
        verbose_name = "答题记录"
        verbose_name_plural = "答题记录"
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.user.username} - {self.video.title} - {self.score}/{self.total_score}"
