from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Tag, User
import re

tags_bp = Blueprint('tags', __name__)

def generate_slug(name):
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[-\s]+', '-', slug)
    return slug.strip('-')

@tags_bp.route('', methods=['GET'])
def get_tags():
    search = request.args.get('search', '')
    limit = request.args.get('limit', 50, type=int)

    query = Tag.query

    if search:
        query = query.filter(Tag.name.ilike(f'%{search}%'))

    tags = query.order_by(Tag.name).limit(limit).all()

    return jsonify({
        'tags': [tag.to_dict() for tag in tags]
    }), 200

@tags_bp.route('/<tag_id>', methods=['GET'])
def get_tag(tag_id):
    tag = Tag.query.get(tag_id)
    if not tag:
        return jsonify({'error': 'Tag not found'}), 404
    return jsonify({'tag': tag.to_dict()}), 200

@tags_bp.route('', methods=['POST'])
@jwt_required()
def create_tag():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()

    if not data or not data.get('name'):
        return jsonify({'error': 'Tag name is required'}), 400

    name = data['name'].strip()
    existing_tag = Tag.query.filter_by(name=name).first()
    if existing_tag:
        return jsonify({
            'message': 'Tag already exists',
            'tag': existing_tag.to_dict()
        }), 200

    slug = generate_slug(name)
    counter = 1
    while Tag.query.filter_by(slug=slug).first():
        slug = f'{slug}-{counter}'
        counter += 1

    tag = Tag(
        name=name,
        slug=slug
    )

    db.session.add(tag)
    db.session.commit()

    return jsonify({
        'message': 'Tag created successfully',
        'tag': tag.to_dict()
    }), 201

@tags_bp.route('/<tag_id>', methods=['PUT'])
@jwt_required()
def update_tag(tag_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    tag = Tag.query.get(tag_id)
    if not tag:
        return jsonify({'error': 'Tag not found'}), 404

    data = request.get_json()

    if data.get('name'):
        tag.name = data['name'].strip()
        new_slug = generate_slug(data['name'])
        existing = Tag.query.filter(Tag.slug == new_slug, Tag.id != tag_id).first()
        if not existing:
            tag.slug = new_slug

    db.session.commit()

    return jsonify({
        'message': 'Tag updated successfully',
        'tag': tag.to_dict()
    }), 200

@tags_bp.route('/<tag_id>', methods=['DELETE'])
@jwt_required()
def delete_tag(tag_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    tag = Tag.query.get(tag_id)
    if not tag:
        return jsonify({'error': 'Tag not found'}), 404

    db.session.delete(tag)
    db.session.commit()

    return jsonify({'message': 'Tag deleted successfully'}), 200
