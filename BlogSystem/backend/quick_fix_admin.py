"""
超级简单的修复脚本 - 创建或重置 admin 账号
"""
from app import create_app, db
from models import User
import bcrypt

app = create_app('development')

with app.app_context():
    # 查找或创建 admin 用户
    admin = User.query.filter_by(username='admin').first()
    
    if admin:
        print("找到现有的 admin 账号")
        # 重置密码
        new_password_hash = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        admin.password_hash = new_password_hash
        admin.is_active = True
        admin.role = 'admin'
        db.session.commit()
        print("✅ 已重置 admin 账号！")
    else:
        print("创建新的 admin 账号")
        admin_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        admin = User(
            username='admin',
            email='admin@example.com',
            password_hash=admin_password,
            display_name='管理员',
            role='admin',
            is_active=True
        )
        db.session.add(admin)
        db.session.commit()
        print("✅ admin 账号创建成功！")
    
    print("\n" + "=" * 50)
    print("管理员账号已准备好！")
    print("=" * 50)
    print("  用户名: admin")
    print("  密码:   admin123")
    print("=" * 50)
