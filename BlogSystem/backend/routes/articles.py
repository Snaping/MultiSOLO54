from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, jwt_required
from models import db, Article, User, Category, Tag
from datetime import datetime
import markdown
import bleach
import re

articles_bp = Blueprint('articles', __name__)

ALLOWED_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'u', 's',
                'blockquote', 'code', 'pre', 'ul', 'ol', 'li', 'a', 'img', 'table', 'thead',
                'tbody', 'tr', 'th', 'td', 'hr', 'div', 'span', 'sup', 'sub']

ALLOWED_ATTRIBUTES = {
    '*': ['class', 'id'],
    'a': ['href', 'title', 'target'],
    'img': ['src', 'alt', 'title', 'width', 'height'],
    'code': ['class'],
    'pre': ['class'],
    'div': ['class'],
    'span': ['class']
}

def render_markdown(content):
    md = markdown.Markdown(extensions=['extra', 'codehilite', 'tables', 'fenced_code'])
    html = md.convert(content)
    return bleach.clean(html, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRIBUTES, strip=True)

def generate_slug(title):
    slug = re.sub(r'[^\w\s-]', '', title.lower())
    slug = re.sub(r'[-\s]+', '-', slug)
    return slug.strip('-')

@articles_bp.route('', methods=['GET'])
def get_articles():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    status = request.args.get('status', 'published')
    category_id = request.args.get('category_id', '')
    tag_id = request.args.get('tag_id', '')
    author_id = request.args.get('author_id', '')
    search = request.args.get('search', '')
    sort_by = request.args.get('sort_by', 'created_at')
    sort_order = request.args.get('sort_order', 'desc')

    query = Article.query

    if status:
        query = query.filter_by(status=status)

    if category_id:
        query = query.filter_by(category_id=category_id)

    if tag_id:
        query = query.filter(Article.tags.any(Tag.id == tag_id))

    if author_id:
        query = query.filter_by(author_id=author_id)

    if search:
        query = query.filter(
            (Article.title.ilike(f'%{search}%')) |
            (Article.content.ilike(f'%{search}%'))
        )

    if sort_order == 'desc':
        query = query.order_by(getattr(Article, sort_by).desc())
    else:
        query = query.order_by(getattr(Article, sort_by).asc())

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'articles': [article.to_dict(include_content=False) for article in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'pages': pagination.pages
    }), 200

@articles_bp.route('/<article_id>', methods=['GET'])
def get_article(article_id):
    article = Article.query.get(article_id)
    if not article:
        return jsonify({'error': 'Article not found'}), 404

    article.view_count += 1
    db.session.commit()

    return jsonify({'article': article.to_dict()}), 200

@articles_bp.route('/slug/<slug>', methods=['GET'])
def get_article_by_slug(slug):
    article = Article.query.filter_by(slug=slug).first()
    if not article:
        return jsonify({'error': 'Article not found'}), 404

    article.view_count += 1
    db.session.commit()

    return jsonify({'article': article.to_dict()}), 200

@articles_bp.route('', methods=['POST'])
@jwt_required()
def create_article():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()

    if not data or not data.get('title') or not data.get('content'):
        return jsonify({'error': 'Title and content are required'}), 400

    title = data['title']
    content = data['content']
    content_type = data.get('content_type', 'markdown')

    if content_type == 'markdown':
        content_html = render_markdown(content)
    else:
        content_html = bleach.clean(content, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRIBUTES, strip=True)

    base_slug = generate_slug(title)
    slug = base_slug
    counter = 1
    while Article.query.filter_by(slug=slug).first():
        slug = f'{base_slug}-{counter}'
        counter += 1

    article = Article(
        title=title,
        slug=slug,
        content=content,
        content_html=content_html,
        content_type=content_type,
        excerpt=data.get('excerpt', content[:200] + '...' if len(content) > 200 else content),
        cover_image=data.get('cover_image'),
        status=data.get('status', 'draft'),
        author_id=user_id,
        category_id=data.get('category_id'),
        is_featured=data.get('is_featured', False)
    )

    if article.status == 'published':
        article.published_at = datetime.utcnow()

    if data.get('tags'):
        tags = Tag.query.filter(Tag.id.in_(data['tags'])).all()
        article.tags = tags

    db.session.add(article)
    db.session.commit()

    return jsonify({
        'message': 'Article created successfully',
        'article': article.to_dict()
    }), 201

@articles_bp.route('/<article_id>', methods=['PUT'])
@jwt_required()
def update_article(article_id):
    user_id = get_jwt_identity()
    article = Article.query.get(article_id)

    if not article:
        return jsonify({'error': 'Article not found'}), 404

    current_user = User.query.get(user_id)
    if article.author_id != user_id and current_user.role != 'admin':
        return jsonify({'error': 'Permission denied'}), 403

    data = request.get_json()

    if data.get('title'):
        article.title = data['title']
        new_slug = generate_slug(data['title'])
        existing = Article.query.filter(Article.slug == new_slug, Article.id != article_id).first()
        if not existing:
            article.slug = new_slug

    if data.get('content'):
        article.content = data['content']
        content_type = data.get('content_type', article.content_type)
        article.content_type = content_type
        if content_type == 'markdown':
            article.content_html = render_markdown(data['content'])
        else:
            article.content_html = bleach.clean(data['content'], tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRIBUTES, strip=True)

    if 'excerpt' in data:
        article.excerpt = data['excerpt']
    if 'cover_image' in data:
        article.cover_image = data['cover_image']
    if 'status' in data:
        article.status = data['status']
        if data['status'] == 'published' and not article.published_at:
            article.published_at = datetime.utcnow()
    if 'category_id' in data:
        article.category_id = data['category_id']
    if 'is_featured' in data:
        article.is_featured = data['is_featured']
    if 'tags' in data:
        tags = Tag.query.filter(Tag.id.in_(data['tags'])).all()
        article.tags = tags

    db.session.commit()

    return jsonify({
        'message': 'Article updated successfully',
        'article': article.to_dict()
    }), 200

@articles_bp.route('/<article_id>', methods=['DELETE'])
@jwt_required()
def delete_article(article_id):
    user_id = get_jwt_identity()
    article = Article.query.get(article_id)

    if not article:
        return jsonify({'error': 'Article not found'}), 404

    current_user = User.query.get(user_id)
    if article.author_id != user_id and current_user.role != 'admin':
        return jsonify({'error': 'Permission denied'}), 403

    db.session.delete(article)
    db.session.commit()

    return jsonify({'message': 'Article deleted successfully'}), 200

@articles_bp.route('/<article_id>/like', methods=['POST'])
@jwt_required()
def like_article(article_id):
    article = Article.query.get(article_id)
    if not article:
        return jsonify({'error': 'Article not found'}), 404

    article.like_count += 1
    db.session.commit()

    return jsonify({
        'message': 'Article liked',
        'like_count': article.like_count
    }), 200

@articles_bp.route('/featured', methods=['GET'])
def get_featured_articles():
    articles = Article.query.filter_by(
        status='published',
        is_featured=True
    ).order_by(Article.published_at.desc()).limit(5).all()

    return jsonify({
        'articles': [article.to_dict(include_content=False) for article in articles]
    }), 200
