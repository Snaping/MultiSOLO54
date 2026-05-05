from django.core.management.base import BaseCommand
from courses.models import Course, Chapter, Video, Question


class Command(BaseCommand):
    help = '创建示例课程数据'

    def handle(self, *args, **options):
        self.stdout.write('创建示例数据...')

        course1 = Course.objects.create(
            title='Python 编程基础',
            description='本课程面向零基础学习者，系统介绍Python编程语言的基本语法和核心概念。通过本课程，你将掌握Python的基本数据类型、控制结构、函数和面向对象编程等基础知识。',
            thumbnail='https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800',
            teacher='张老师',
            price='0',
            is_published=True
        )

        chapter1 = Chapter.objects.create(
            course=course1,
            title='第一章：Python入门',
            order=1
        )

        video1 = Video.objects.create(
            chapter=chapter1,
            title='1.1 Python简介与环境搭建',
            description='了解Python的发展历史、应用领域，以及如何搭建Python开发环境。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=300,
            order=1
        )

        video2 = Video.objects.create(
            chapter=chapter1,
            title='1.2 第一个Python程序',
            description='编写并运行你的第一个Python程序Hello World。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=240,
            order=2
        )

        chapter2 = Chapter.objects.create(
            course=course1,
            title='第二章：基本数据类型',
            order=2
        )

        video3 = Video.objects.create(
            chapter=chapter2,
            title='2.1 数字和运算符',
            description='学习Python中的整数、浮点数和算术运算符。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=360,
            order=1
        )

        video4 = Video.objects.create(
            chapter=chapter2,
            title='2.2 字符串操作',
            description='掌握Python字符串的创建、索引、切片和常用方法。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=420,
            order=2
        )

        Question.objects.create(
            video=video1,
            question_type='choice',
            question_text='Python是一种什么类型的编程语言？',
            options=['汇编语言', '高级编程语言', '机器语言', '标记语言'],
            correct_answer='高级编程语言',
            explanation='Python是一种高级编程语言，具有易学、易读、易维护等特点。',
            score=10,
            order=1
        )

        Question.objects.create(
            video=video1,
            question_type='true_false',
            question_text='Python只能用于Web开发。',
            correct_answer='错误',
            explanation='Python应用广泛，包括Web开发、数据分析、人工智能、自动化运维等。',
            score=10,
            order=2
        )

        Question.objects.create(
            video=video2,
            question_type='blank',
            question_text='在Python中，输出Hello World使用的函数是____。',
            correct_answer='print',
            explanation='print()是Python中用于输出内容的基本函数。',
            score=10,
            order=1
        )

        course2 = Course.objects.create(
            title='Web前端开发入门',
            description='本课程带你从零开始学习Web前端开发，包括HTML、CSS和JavaScript三大核心技术。通过实战项目，你将掌握创建现代网页的技能。',
            thumbnail='https://images.unsplash.com/photo-1547658719-da2b51169166?w=800',
            teacher='李老师',
            price='99',
            is_published=True
        )

        chapter3 = Chapter.objects.create(
            course=course2,
            title='第一章：HTML基础',
            order=1
        )

        video5 = Video.objects.create(
            chapter=chapter3,
            title='1.1 HTML简介',
            description='了解HTML的定义、作用和基本结构。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=280,
            order=1
        )

        video6 = Video.objects.create(
            chapter=chapter3,
            title='1.2 常用HTML标签',
            description='学习标题、段落、链接、图片等常用HTML标签的使用。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=400,
            order=2
        )

        Question.objects.create(
            video=video5,
            question_type='choice',
            question_text='HTML的全称是什么？',
            options=[
                'Hyper Text Markup Language',
                'High Tech Modern Language',
                'Hyper Transfer Markup Language',
                'Home Tool Markup Language'
            ],
            correct_answer='Hyper Text Markup Language',
            explanation='HTML是用于创建网页的标准标记语言。',
            score=10,
            order=1
        )

        course3 = Course.objects.create(
            title='数据结构与算法',
            description='深入学习常用数据结构和算法，提升编程能力和问题解决能力。',
            thumbnail='https://images.unsplash.com/photo-1509228627152-72ae9ae6848d?w=800',
            teacher='王老师',
            price='199',
            is_published=True
        )

        chapter4 = Chapter.objects.create(
            course=course3,
            title='第一章：基础数据结构',
            order=1
        )

        Video.objects.create(
            chapter=chapter4,
            title='1.1 数组与链表',
            description='理解数组和链表这两种基本数据结构的原理和特点。',
            video_url='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            duration=500,
            order=1
        )

        self.stdout.write(self.style.SUCCESS('示例数据创建成功！'))
        self.stdout.write(self.style.SUCCESS(f'已创建 {Course.objects.count()} 个课程'))
        self.stdout.write(self.style.SUCCESS(f'已创建 {Chapter.objects.count()} 个章节'))
        self.stdout.write(self.style.SUCCESS(f'已创建 {Video.objects.count()} 个视频'))
        self.stdout.write(self.style.SUCCESS(f'已创建 {Question.objects.count()} 个题目'))
