from django.contrib import admin
from .models import Course, Chapter, Video, Question, LearningProgress, QuizAttempt


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ['title', 'teacher', 'price', 'is_published', 'created_at']
    list_filter = ['is_published', 'created_at']
    search_fields = ['title', 'teacher']


@admin.register(Chapter)
class ChapterAdmin(admin.ModelAdmin):
    list_display = ['title', 'course', 'order']
    list_filter = ['course']
    search_fields = ['title']


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ['title', 'chapter', 'duration', 'order']
    list_filter = ['chapter__course']
    search_fields = ['title']


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['video', 'question_type', 'score', 'order']
    list_filter = ['question_type', 'video__chapter__course']
    search_fields = ['question_text']


@admin.register(LearningProgress)
class LearningProgressAdmin(admin.ModelAdmin):
    list_display = ['user', 'video', 'progress', 'is_completed', 'updated_at']
    list_filter = ['is_completed', 'video__chapter__course']
    search_fields = ['user__username', 'video__title']


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ['user', 'video', 'score', 'total_score', 'is_passed', 'submitted_at']
    list_filter = ['is_passed', 'video__chapter__course']
    search_fields = ['user__username', 'video__title']
