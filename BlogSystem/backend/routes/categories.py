from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Category
import re

categories_bp = Blueprint('categories', __name__)

def generate_slug(name):
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[-\s]+', '-', slug)
    return slug.strip('-')

@categories_bp.route('', methods=['GET'])
def get_categories():
    parent_id = request.args.get('parent_id', '')
    include_children = request.args.get('include_children', 'true').lower() == 'true'

    if parent_id:
        categories = Category.query.filter_by(parent_id=parent_id).order_by(Category.sort_order).all()
    else:
        if include_children:
            categories = Category.query.filter_by(parent_id=None).order_by(Category.sort_order).all()
        else:
            categories = Category.query.order_by(Category.sort_order).all()

    return jsonify({
        'categories': [cat.to_dict() if include_children else {
            'id': cat.id,
            'name': cat.name,
            'slug': cat.slug,
            'description': cat.description,
            'parent_id': cat.parent_id,
            'sort_order': cat.sort_order
        } for cat in categories]
    }), 200

@categories_bp.route('/<category_id>', methods=['GET'])
def get_category(category_id):
    category = Category.query.get(category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404
    return jsonify({'category': category.to_dict()}), 200

@categories_bp.route('', methods=['POST'])
@jwt_required()
def create_category():
    from models import User
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()

    if not data or not data.get('name'):
        return jsonify({'error': 'Category name is required'}), 400

    name = data['name']
    base_slug = generate_slug(name)
    slug = base_slug
    counter = 1
    while Category.query.filter_by(slug=slug).first():
        slug = f'{base_slug}-{counter}'
        counter += 1

    category = Category(
        name=name,
        slug=slug,
        description=data.get('description'),
        parent_id=data.get('parent_id'),
        sort_order=data.get('sort_order', 0)
    )

    db.session.add(category)
    db.session.commit()

    return jsonify({
        'message': 'Category created successfully',
        'category': category.to_dict()
    }), 201

@categories_bp.route('/<category_id>', methods=['PUT'])
@jwt_required()
def update_category(category_id):
    from models import User
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    category = Category.query.get(category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    data = request.get_json()

    if data.get('name'):
        category.name = data['name']
        new_slug = generate_slug(data['name'])
        existing = Category.query.filter(Category.slug == new_slug, Category.id != category_id).first()
        if not existing:
            category.slug = new_slug

    if 'description' in data:
        category.description = data['description']
    if 'parent_id' in data:
        if data['parent_id'] != category_id:
            category.parent_id = data['parent_id']
    if 'sort_order' in data:
        category.sort_order = data['sort_order']

    db.session.commit()

    return jsonify({
        'message': 'Category updated successfully',
        'category': category.to_dict()
    }), 200

@categories_bp.route('/<category_id>', methods=['DELETE'])
@jwt_required()
def delete_category(category_id):
    from models import User
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403

    category = Category.query.get(category_id)
    if not category:
        return jsonify({'error': 'Category not found'}), 404

    Category.query.filter_by(parent_id=category_id).update({'parent_id': category.parent_id})

    db.session.delete(category)
    db.session.commit()

    return jsonify({'message': 'Category deleted successfully'}), 200
