from app import create_app, db
from models import User, Article, Category, Tag, Comment
import bcrypt
from datetime import datetime

def init_database():
    app = create_app('development')
    with app.app_context():
        db.create_all()
        print("Database tables created successfully!")

        if User.query.count() == 0:
            admin_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            author_password = bcrypt.hashpw('author123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

            admin = User(
                username='admin',
                email='admin@example.com',
                password_hash=admin_password,
                display_name='管理员',
                role='admin'
            )

            author = User(
                username='author1',
                email='author@example.com',
                password_hash=author_password,
                display_name='小明',
                bio='热爱技术，擅长Python和前端开发',
                role='author'
            )

            db.session.add(admin)
            db.session.add(author)
            db.session.commit()
            print("Default users created!")

            tech = Category(name='技术', slug='tech', description='技术相关文章')
            life = Category(name='生活', slug='life', description='生活随笔')
            db.session.add(tech)
            db.session.add(life)
            db.session.commit()
            print("Categories created!")

            tag1 = Tag(name='Python', slug='python')
            tag2 = Tag(name='React', slug='react')
            tag3 = Tag(name='Flask', slug='flask')
            tag4 = Tag(name='前端', slug='frontend')
            db.session.add_all([tag1, tag2, tag3, tag4])
            db.session.commit()
            print("Tags created!")

            content1 = '''# Python Web开发实战

本文介绍如何使用Python进行Web开发。

## Flask框架简介

Flask是一个轻量级的Web框架，它简单易用，扩展性强。

### 安装Flask

```bash
pip install flask
```

### 第一个应用

```python
from flask import Flask

app = Flask(__name__)

@app.route('/')
def hello():
    return 'Hello, World!'
```

## 总结

Flask非常适合快速开发Web应用。'''

            content2 = '''# React Hooks 完全指南

React Hooks是React 16.8引入的新特性，让我们可以在函数组件中使用state和其他React特性。

## useState

useState是最基本的Hook，用于在函数组件中添加状态。

## useEffect

useEffect用于处理副作用，如数据获取、订阅等。

## 自定义Hook

我们可以创建自己的Hook来实现逻辑复用。'''

            article1 = Article(
                title='Python Web开发实战：Flask框架入门指南',
                slug='python-flask-guide',
                content=content1,
                content_html='',
                content_type='markdown',
                excerpt='本文介绍如何使用Python和Flask框架进行Web开发，包括Flask的安装、基本用法和实战案例。',
                status='published',
                published_at=datetime.utcnow(),
                author_id=author.id,
                category_id=tech.id,
                is_featured=True
            )
            article1.tags = [tag1, tag3]

            article2 = Article(
                title='React Hooks完全指南',
                slug='react-hooks-guide',
                content=content2,
                content_html='',
                content_type='markdown',
                excerpt='深入理解React Hooks，包括useState、useEffect等常用Hook的使用方法和最佳实践。',
                status='published',
                published_at=datetime.utcnow(),
                author_id=author.id,
                category_id=tech.id
            )
            article2.tags = [tag2, tag4]

            db.session.add(article1)
            db.session.add(article2)
            db.session.commit()
            print("Sample articles created!")

            comment1 = Comment(
                content='很好的教程，感谢分享！@admin',
                content_html='',
                article_id=article1.id,
                author_id=admin.id
            )
            comment1.mentions = [admin]

            comment2 = Comment(
                content='期待更多关于Flask高级特性的文章',
                content_html='',
                article_id=article1.id,
                author_id=author.id
            )
            db.session.add(comment1)
            db.session.add(comment2)
            db.session.commit()
            print("Sample comments created!")

            print("\n=== 初始化完成 ===")
            print("默认账号:")
            print("  管理员: admin / admin123")
            print("  作者: author1 / author123")

if __name__ == '__main__':
    init_database()
