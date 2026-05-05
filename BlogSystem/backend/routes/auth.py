from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db, User
import bcrypt

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()

    if not data or not data.get('username') or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Username, email and password are required'}), 400

    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already exists'}), 409

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already exists'}), 409

    password_hash = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    role = data.get('role', 'author')
    if role not in ['author', 'admin']:
        role = 'author'

    user = User(
        username=data['username'],
        email=data['email'],
        password_hash=password_hash,
        display_name=data.get('display_name', data['username']),
        role=role
    )

    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=user.id)

    return jsonify({
        'message': 'User registered successfully',
        'user': user.to_dict(),
        'access_token': access_token
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()

    if not data or not data.get('login') or not data.get('password'):
        return jsonify({'error': 'Login (username/email) and password are required'}), 400

    print(f"尝试登录: {data['login']}")

    user = User.query.filter(
        (User.username == data['login']) | (User.email == data['login'])
    ).first()

    if not user:
        print(f"用户不存在: {data['login']}")
        return jsonify({'error': 'Invalid credentials'}), 401

    print(f"找到用户: {user.username}, role: {user.role}, is_active: {user.is_active}")

    try:
        password_ok = bcrypt.checkpw(data['password'].encode('utf-8'), user.password_hash.encode('utf-8'))
    except Exception as e:
        print(f"密码验证错误: {e}")
        password_ok = False

    if not password_ok:
        print(f"密码错误")
        return jsonify({'error': 'Invalid credentials'}), 401

    if not user.is_active:
        print(f"账号被禁用")
        return jsonify({'error': 'Account is deactivated'}), 403

    access_token = create_access_token(identity=user.id)

    print(f"登录成功: {user.username}")

    return jsonify({
        'message': 'Login successful',
        'user': user.to_dict(),
        'access_token': access_token
    }), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    return jsonify({'user': user.to_dict()}), 200

@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_current_user():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()

    if data.get('display_name'):
        user.display_name = data['display_name']
    if data.get('bio'):
        user.bio = data['bio']
    if data.get('avatar_url'):
        user.avatar_url = data['avatar_url']

    db.session.commit()

    return jsonify({
        'message': 'User updated successfully',
        'user': user.to_dict()
    }), 200

@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()

    if not data or not data.get('current_password') or not data.get('new_password'):
        return jsonify({'error': 'Current and new password are required'}), 400

    if not bcrypt.checkpw(data['current_password'].encode('utf-8'), user.password_hash.encode('utf-8')):
        return jsonify({'error': 'Current password is incorrect'}), 401

    user.password_hash = bcrypt.hashpw(data['new_password'].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    db.session.commit()

    return jsonify({'message': 'Password changed successfully'}), 200
