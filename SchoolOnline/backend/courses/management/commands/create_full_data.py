from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from courses.models import Course, Chapter, Video, Question, LearningProgress, QuizAttempt

class Command(BaseCommand):
    help = '创建完整的示例数据，包括用户、学习进度、题目等'

    def handle(self, *args, **options):
        self.stdout.write('创建完整示例数据...')
        
        # 1. 创建测试用户
        self.create_test_users()
        
        # 2. 创建完整的课程、章节、视频数据
        self.create_full_course_data()
        
        # 3. 创建学习进度数据
        self.create_learning_progress()
        
        # 4. 创建答题尝试记录
        self.create_quiz_attempts()
        
        self.stdout.write(self.style.SUCCESS('完整示例数据创建成功！'))
        self.print_summary()
    
    def create_test_users(self):
        self.stdout.write('创建测试用户...')
        
        # 确保管理员存在
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@schoolonline.com',
                'first_name': 'Admin',
                'last_name': 'User',
                'is_staff': True,
                'is_superuser': True
            }
        )
        if created:
            admin_user.set_password('admin123')
            admin_user.save()
            self.stdout.write('  - 管理员创建: admin/admin123')
        
        # 创建普通测试用户
        test_user, created = User.objects.get_or_create(
            username='student',
            defaults={
                'email': 'student@schoolonline.com',
                'first_name': 'Student',
                'last_name': 'Test',
            }
        )
        if created:
            test_user.set_password('student123')
            test_user.save()
            self.stdout.write('  - 学生创建: student/student123')
    
    def create_full_course_data(self):
        self.stdout.write('创建完整课程数据...')
        
        # 课程1: Python编程基础
        course1, created = Course.objects.get_or_create(
            title='Python 编程基础',
            defaults={
                'description': '从零开始学习Python编程语言，掌握基本语法、数据结构和面向对象编程。本课程包含大量实战练习和项目。',
                'thumbnail': 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800',
                'teacher': '张老师',
                'price': '0',
                'is_published': True
            }
        )
        
        chapter1, created = Chapter.objects.get_or_create(
            course=course1,
            order=1,
            defaults={'title': '第一章：Python入门'}
        )
        
        chapter2, created = Chapter.objects.get_or_create(
            course=course1,
            order=2,
            defaults={'title': '第二章：数据类型'}
        )
        
        chapter3, created = Chapter.objects.get_or_create(
            course=course1,
            order=3,
            defaults={'title': '第三章：函数与模块'}
        )
        
        videos_data = [
            (chapter1, 1, '1.1 Python简介与环境搭建', '了解Python的发展历史、应用领域，以及如何搭建Python开发环境。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 480),
            (chapter1, 2, '1.2 第一个Python程序', '编写并运行你的第一个Python程序Hello World。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 300),
            (chapter1, 3, '1.3 变量与注释', '学习Python变量的定义规则和注释的使用方法。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 360),
            (chapter2, 1, '2.1 数字和运算符', '学习Python中的整数、浮点数和算术运算符。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 420),
            (chapter2, 2, '2.2 字符串操作', '掌握Python字符串的创建、索引、切片和常用方法。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 540),
            (chapter2, 3, '2.3 列表与字典', '学习Python中最常用的数据结构：列表和字典。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 600),
            (chapter3, 1, '3.1 函数基础', '理解函数的定义、调用和参数传递。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 480),
            (chapter3, 2, '3.2 面向对象编程', '掌握Python的类和对象的基本概念。', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 660),
        ]
        
        self.videos = []
        for chapter, order, title, desc, url, duration in videos_data:
            video, created = Video.objects.get_or_create(
                chapter=chapter,
                order=order,
                defaults={
                    'title': title,
                    'description': desc,
                    'video_url': url,
                    'duration': duration
                }
            )
            self.videos.append(video)
        
        self.create_questions_for_videos()
        
        # 课程2: Web前端开发
        course2, created = Course.objects.get_or_create(
            title='Web前端开发入门',
            defaults={
                'description': '从零开始学习Web前端开发，包括HTML、CSS和JavaScript三大核心技术。通过实战项目，你将掌握创建现代网页的技能。',
                'thumbnail': 'https://images.unsplash.com/photo-1547658719-da2b51169166?w=800',
                'teacher': '李老师',
                'price': '99',
                'is_published': True
            }
        )
        
        web_chapter1, created = Chapter.objects.get_or_create(
            course=course2,
            order=1,
            defaults={'title': '第一章：HTML基础'}
        )
        
        web_chapter2, created = Chapter.objects.get_or_create(
            course=course2,
            order=2,
            defaults={'title': '第二章：CSS样式'}
        )
        
        web_video1, created = Video.objects.get_or_create(
            chapter=web_chapter1,
            order=1,
            defaults={
                'title': '1.1 HTML文档结构',
                'description': '学习HTML的基本文档结构和常用标签。',
                'video_url': 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                'duration': 360
            }
        )
        
        web_video2, created = Video.objects.get_or_create(
            chapter=web_chapter1,
            order=2,
            defaults={
                'title': '1.2 常用HTML标签',
                'description': '掌握标题、段落、链接、图片等常用HTML标签的使用。',
                'video_url': 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                'duration': 480
            }
        )
        
        # 为Web课程添加题目
        web_questions = [
            (web_video1, 'choice', 'HTML的全称是什么？', ['Hyper Text Markup Language', 'High Tech Modern Language', 'Hyper Transfer Markup Language'], 'Hyper Text Markup Language', 'HTML是用于创建网页的标准标记语言。', 10, 1),
            (web_video1, 'true_false', 'HTML是一种编程语言。', None, '错误', 'HTML是标记语言，不是编程语言。', 10, 2),
            (web_video2, 'choice', '以下哪个是图片标签？', ['<img>', '<image>', '<pic>', '<photo>'], '<img>', 'HTML中使用<img>标签插入图片。', 10, 1),
        ]
        
        for video, qtype, qtext, options, correct, expl, score, order in web_questions:
            Question.objects.get_or_create(
                video=video,
                order=order,
                defaults={
                    'question_type': qtype,
                    'question_text': qtext,
                    'options': options if qtype == 'choice' else None,
                    'correct_answer': correct,
                    'explanation': expl,
                    'score': score
                }
            )
        
        self.videos.extend([web_video1, web_video2])
    
    def create_questions_for_videos(self):
        self.stdout.write('创建题目数据...')
        
        # 为Python课程创建题目
        if len(self.videos) >= 5:
            video1 = self.videos[0]
            q1, _ = Question.objects.get_or_create(
                video=video1, order=1,
                question_type='choice',
                question_text='Python是一种什么类型的编程语言？',
                options=['汇编语言', '高级编程语言', '机器语言', '标记语言'],
                correct_answer='高级编程语言',
                explanation='Python是一种高级编程语言，具有易学、易读、易维护等特点。',
                score=10
            )
            q2, _ = Question.objects.get_or_create(
                video=video1, order=2,
                question_type='true_false',
                question_text='Python只能用于Web开发。',
                correct_answer='错误',
                explanation='Python应用广泛，包括Web开发、数据分析、人工智能、自动化运维等。',
                score=10
            )
            
            video2 = self.videos[1]
            q3, _ = Question.objects.get_or_create(
                video=video2, order=1,
                question_type='blank',
                question_text='在Python中，输出Hello World使用的函数是____。',
                correct_answer='print',
                explanation='print()是Python中用于输出内容的基本函数。',
                score=10
            )
            
            video3 = self.videos[3]
            q4, _ = Question.objects.get_or_create(
                video=video3,
                order=1,
                question_type='choice',
                question_text='1 + 1 * 2 的结果是多少？',
                options=['3', '4', '5', '6'],
                correct_answer='3',
                explanation='乘法运算优先级高于加法，所以先算1*2再+1。',
                score=10
            )
            q5, _ = Question.objects.get_or_create(
                video=video3,
                order=2,
                question_type='true_false',
                question_text='Python中的整数可以无限大。',
                correct_answer='正确',
                explanation='Python支持任意精度的整数运算，没有大小限制。',
                score=10
            )
    
    def create_learning_progress(self):
        self.stdout.write('创建学习进度数据...')
        
        try:
            user = User.objects.get(username='student')
        except User.DoesNotExist:
            return
        
        for idx, video in enumerate(self.videos[:4]):
            progress = min(idx * 30, 100)
            last_pos = min(idx * 120, video.duration)
            is_completed = idx < 2
            
            LearningProgress.objects.get_or_create(
                user=user,
                video=video,
                defaults={
                    'progress': progress,
                    'last_position': last_pos,
                    'is_completed': is_completed
                }
            )
    
    def create_quiz_attempts(self):
        self.stdout.write('创建答题记录...')
        
        try:
            user = User.objects.get(username='student')
        except User.DoesNotExist:
            return
        
        if len(self.videos) > 0:
            video = self.videos[0]
            questions = list(video.questions.all())
            if questions:
                # 先检查是否已有答题记录
                existing_attempt = QuizAttempt.objects.filter(user=user, video=video).first()
                if not existing_attempt:
                    answers = {}
                    score = 0
                    for q in questions:
                        answer = q.correct_answer
                        answers[str(q.id)] = answer
                        score += q.score
                    
                    QuizAttempt.objects.create(
                        user=user,
                        video=video,
                        answers=answers,
                        score=score,
                        total_score=sum(q.score for q in questions),
                        is_passed=score >= sum(q.score for q in questions) * 0.6
                    )
    
    def print_summary(self):
        self.stdout.write('\n数据统计：')
        self.stdout.write(f'  - 用户: {User.objects.count()} 个')
        self.stdout.write(f'  - 课程: {Course.objects.count()} 个')
        self.stdout.write(f'  - 章节: {Chapter.objects.count()} 个')
        self.stdout.write(f'  - 视频: {Video.objects.count()} 个')
        self.stdout.write(f'  - 题目: {Question.objects.count()} 个')
        self.stdout.write(f'  - 学习进度: {LearningProgress.objects.count()} 条')
        self.stdout.write(f'  - 答题记录: {QuizAttempt.objects.count()} 条')
        self.stdout.write('\n测试账号：')
        self.stdout.write('  管理员: admin / admin123')
        self.stdout.write('  学生: student / student123')
