from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404

from .models import Course, Chapter, Video, Question, LearningProgress, QuizAttempt
from .serializers import (
    CourseListSerializer, CourseDetailSerializer, ChapterSerializer,
    VideoSerializer, QuestionSerializer, QuestionWithAnswerSerializer,
    LearningProgressSerializer, LearningProgressUpdateSerializer,
    QuizAttemptSerializer, QuizSubmissionSerializer,
    UserSerializer, UserRegistrationSerializer
)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            'user': UserSerializer(user).data,
            'message': '注册成功'
        }, status=status.HTTP_201_CREATED)


class CourseViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Course.objects.filter(is_published=True)
    permission_classes = [AllowAny]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return CourseDetailSerializer
        return CourseListSerializer

    @action(detail=True, methods=['get'])
    def chapters(self, request, pk=None):
        course = self.get_object()
        chapters = course.get_chapters()
        serializer = ChapterSerializer(chapters, many=True)
        return Response(serializer.data)


class VideoViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Video.objects.all()
    serializer_class = VideoSerializer
    permission_classes = [AllowAny]

    @action(detail=True, methods=['get'])
    def stream(self, request, pk=None):
        video = self.get_object()
        return Response({
            'url': video.video_url,
            'duration': video.duration,
            'title': video.title
        })

    @action(detail=True, methods=['get', 'post'])
    def progress(self, request, pk=None):
        video = self.get_object()

        if request.method == 'GET':
            if request.user.is_authenticated:
                progress, created = LearningProgress.objects.get_or_create(
                    user=request.user,
                    video=video,
                    defaults={'progress': 0, 'last_position': 0}
                )
                serializer = LearningProgressSerializer(progress)
                return Response(serializer.data)
            return Response({'last_position': 0, 'progress': 0})

        elif request.method == 'POST':
            if not request.user.is_authenticated:
                return Response({'error': '请先登录'}, status=status.HTTP_401_UNAUTHORIZED)

            serializer = LearningProgressUpdateSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)

            progress, created = LearningProgress.objects.get_or_create(
                user=request.user,
                video=video,
                defaults={
                    'progress': serializer.validated_data.get('progress', 0),
                    'last_position': serializer.validated_data.get('last_position', 0),
                    'is_completed': serializer.validated_data.get('is_completed', False)
                }
            )

            if not created:
                progress = serializer.update(progress, serializer.validated_data)

            return Response(LearningProgressSerializer(progress).data)

    @action(detail=True, methods=['get'])
    def questions(self, request, pk=None):
        video = self.get_object()
        questions = video.questions.all().order_by('order')

        if request.user.is_authenticated:
            serializer = QuestionWithAnswerSerializer(questions, many=True)
        else:
            serializer = QuestionSerializer(questions, many=True)

        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        if not request.user.is_authenticated:
            return Response({'error': '请先登录'}, status=status.HTTP_401_UNAUTHORIZED)

        video = self.get_object()
        serializer = QuizSubmissionSerializer(data=request.data, context={'request': request, 'video': video})
        serializer.is_valid(raise_exception=True)
        attempt = serializer.save()

        return Response(QuizAttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def attempts(self, request, pk=None):
        if not request.user.is_authenticated:
            return Response({'error': '请先登录'}, status=status.HTTP_401_UNAUTHORIZED)

        video = self.get_object()
        attempts = video.quiz_attempts.filter(user=request.user)
        serializer = QuizAttemptSerializer(attempts, many=True)
        return Response(serializer.data)


class ChapterViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Chapter.objects.all()
    serializer_class = ChapterSerializer
    permission_classes = [AllowAny]

    @action(detail=True, methods=['get'])
    def videos(self, request, pk=None):
        chapter = self.get_object()
        videos = chapter.get_videos()
        serializer = VideoSerializer(videos, many=True)
        return Response(serializer.data)


class UserProgressView(generics.ListAPIView):
    serializer_class = LearningProgressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return LearningProgress.objects.filter(user=self.request.user)
