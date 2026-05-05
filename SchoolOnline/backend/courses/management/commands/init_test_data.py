from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from courses.models import Course, Chapter, Video, Question, LearningProgress, QuizAttempt

class Command(BaseCommand):
    help = '快速初始化测试数据'

    def handle(self, *args, **options):
        self.stdout.write('初始化测试数据...')
        
        # 创建测试用户
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@schoolonline.com',
                'first_name': 'Admin',
                'is_staff': True,
                'is_superuser': True
            }
        )
        if created:
            admin_user.set_password('admin123')
            admin_user.save()
        
        test_user, created = User.objects.get_or_create(
            username='student',
            defaults={
                'email': 'student@schoolonline.com',
                'first_name': 'Student',
            }
        )
        if created:
            test_user.set_password('student123')
            test_user.save()
        
        self.stdout.write(self.style.SUCCESS('测试用户创建完成！'))
        self.stdout.write('  管理员: admin / admin123')
        self.stdout.write('  学生: student / student123')
