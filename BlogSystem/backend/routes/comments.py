from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Comment, Article, User
import bleach
import re

comments_bp = Blueprint('comments', __name__)

ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'u', 'a', 'code', 'pre']
ALLOWED_ATTRIBUTES = {
    'a': ['href', 'title', 'target'],
    'code': ['class'],
    'pre': ['class']
}

def extract_mentions(content):
    mention_pattern = r'@(\w+)'
    mentions = re.findall(mention_pattern, content)
    return mentions

def render_comment_html(content):
    html = bleach.clean(content, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRIBUTES, strip=True)
    html = re.sub(r'@(\w+)', r'<a href="/user/\1" class="mention">@\1</a>', html)
    return html

@comments_bp.route('', methods=['GET'])
def get_comments():
    article_id = request.args.get('article_id')
    if not article_id:
        return jsonify({'error': 'article_id is required'}), 400

    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)

    query = Comment.query.filter_by(
        article_id=article_id,
        parent_id=None,
        is_deleted=False
    ).order_by(Comment.created_at.desc())

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'comments': [comment.to_dict() for comment in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'pages': pagination.pages
    }), 200

@comments_bp.route('/<comment_id>', methods=['GET'])
def get_comment(comment_id):
    comment = Comment.query.get(comment_id)
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404

    return jsonify({'comment': comment.to_dict()}), 200

@comments_bp.route('', methods=['POST'])
@jwt_required()
def create_comment():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()

    if not data or not data.get('content') or not data.get('article_id'):
        return jsonify({'error': 'Content and article_id are required'}), 400

    article = Article.query.get(data['article_id'])
    if not article:
        return jsonify({'error': 'Article not found'}), 404

    content = data['content']
    content_html = render_comment_html(content)

    comment = Comment(
        content=content,
        content_html=content_html,
        article_id=data['article_id'],
        author_id=user_id,
        parent_id=data.get('parent_id')
    )

    mentioned_usernames = extract_mentions(content)
    if mentioned_usernames:
        mentioned_users = User.query.filter(User.username.in_(mentioned_usernames)).all()
        comment.mentions = mentioned_users

    db.session.add(comment)
    db.session.commit()

    return jsonify({
        'message': 'Comment created successfully',
        'comment': comment.to_dict()
    }), 201

@comments_bp.route('/<comment_id>', methods=['PUT'])
@jwt_required()
def update_comment(comment_id):
    user_id = get_jwt_identity()
    comment = Comment.query.get(comment_id)

    if not comment:
        return jsonify({'error': 'Comment not found'}), 404

    if comment.author_id != user_id:
        current_user = User.query.get(user_id)
        if current_user.role != 'admin':
            return jsonify({'error': 'Permission denied'}), 403

    data = request.get_json()

    if data.get('content'):
        comment.content = data['content']
        comment.content_html = render_comment_html(data['content'])

        mentioned_usernames = extract_mentions(data['content'])
        if mentioned_usernames:
            mentioned_users = User.query.filter(User.username.in_(mentioned_usernames)).all()
            comment.mentions = mentioned_users

    db.session.commit()

    return jsonify({
        'message': 'Comment updated successfully',
        'comment': comment.to_dict()
    }), 200

@comments_bp.route('/<comment_id>', methods=['DELETE'])
@jwt_required()
def delete_comment(comment_id):
    user_id = get_jwt_identity()
    comment = Comment.query.get(comment_id)

    if not comment:
        return jsonify({'error': 'Comment not found'}), 404

    if comment.author_id != user_id:
        current_user = User.query.get(user_id)
        if current_user.role != 'admin':
            return jsonify({'error': 'Permission denied'}), 403

    comment.is_deleted = True
    db.session.commit()

    return jsonify({'message': 'Comment deleted successfully'}), 200

@comments_bp.route('/<comment_id>/like', methods=['POST'])
@jwt_required()
def like_comment(comment_id):
    comment = Comment.query.get(comment_id)
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404

    comment.like_count += 1
    db.session.commit()

    return jsonify({
        'message': 'Comment liked',
        'like_count': comment.like_count
    }), 200

@comments_bp.route('/article/<article_id>/count', methods=['GET'])
def get_comment_count(article_id):
    count = Comment.query.filter_by(
        article_id=article_id,
        is_deleted=False
    ).count()

    return jsonify({'count': count}), 200
