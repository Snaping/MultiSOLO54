from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Course, Chapter, Video, Question, LearningProgress, QuizAttempt


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ['id']


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'first_name', 'last_name']

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "两次密码输入不一致"})
        return data

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class VideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Video
        fields = ['id', 'title', 'description', 'video_url', 'duration', 'order', 'created_at']
        read_only_fields = ['id', 'created_at']


class ChapterSerializer(serializers.ModelSerializer):
    videos = VideoSerializer(many=True, read_only=True)

    class Meta:
        model = Chapter
        fields = ['id', 'title', 'order', 'videos']
        read_only_fields = ['id']


class CourseListSerializer(serializers.ModelSerializer):
    teacher = serializers.CharField(source='teacher', read_only=True)
    chapter_count = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = ['id', 'title', 'description', 'thumbnail', 'teacher', 'price', 'is_published', 'chapter_count']

    def get_chapter_count(self, obj):
        return obj.chapters.count()


class CourseDetailSerializer(serializers.ModelSerializer):
    chapters = ChapterSerializer(many=True, read_only=True)
    teacher = serializers.CharField(source='teacher', read_only=True)

    class Meta:
        model = Course
        fields = ['id', 'title', 'description', 'thumbnail', 'teacher', 'price', 'is_published', 'created_at', 'updated_at', 'chapters']
        read_only_fields = ['id', 'created_at', 'updated_at']


class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'question_type', 'question_text', 'options', 'score', 'order']
        read_only_fields = ['id']


class QuestionWithAnswerSerializer(QuestionSerializer):
    class Meta(QuestionSerializer.Meta):
        fields = QuestionSerializer.Meta.fields + ['correct_answer', 'explanation']


class LearningProgressSerializer(serializers.ModelSerializer):
    video_title = serializers.CharField(source='video.title', read_only=True)

    class Meta:
        model = LearningProgress
        fields = ['id', 'video', 'video_title', 'progress', 'last_position', 'is_completed', 'updated_at']
        read_only_fields = ['id', 'updated_at']


class LearningProgressUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningProgress
        fields = ['progress', 'last_position', 'is_completed']

    def update(self, instance, validated_data):
        progress = validated_data.get('progress', instance.progress)
        last_position = validated_data.get('last_position', instance.last_position)
        is_completed = validated_data.get('is_completed', instance.is_completed)

        instance.progress = progress
        instance.last_position = last_position
        instance.is_completed = is_completed
        instance.save()
        return instance


class QuizAttemptSerializer(serializers.ModelSerializer):
    video_title = serializers.CharField(source='video.title', read_only=True)

    class Meta:
        model = QuizAttempt
        fields = ['id', 'video', 'video_title', 'answers', 'score', 'total_score', 'is_passed', 'submitted_at']
        read_only_fields = ['id', 'score', 'total_score', 'is_passed', 'submitted_at']


class QuizSubmissionSerializer(serializers.Serializer):
    answers = serializers.JSONField(help_text="格式: {question_id: user_answer}")

    def validate_answers(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("答案格式错误，应为对象")
        return value

    def create(self, validated_data):
        user = self.context['request'].user
        video = self.context['video']
        user_answers = validated_data['answers']

        questions = video.questions.all()
        total_score = 0
        earned_score = 0

        for question in questions:
            total_score += question.score
            question_id = str(question.id)
            user_answer = user_answers.get(question_id, '')

            if self._check_answer(question, user_answer):
                earned_score += question.score

        is_passed = total_score > 0 and (earned_score / total_score) >= 0.6

        attempt = QuizAttempt.objects.create(
            user=user,
            video=video,
            answers=user_answers,
            score=earned_score,
            total_score=total_score,
            is_passed=is_passed
        )
        return attempt

    def _check_answer(self, question, user_answer):
        if question.question_type == 'choice':
            return str(user_answer).strip().lower() == str(question.correct_answer).strip().lower()
        elif question.question_type == 'true_false':
            return str(user_answer).strip().lower() == str(question.correct_answer).strip().lower()
        elif question.question_type == 'blank':
            return str(user_answer).strip().lower() == str(question.correct_answer).strip().lower()
        return False
