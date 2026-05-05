from app import create_app, db
from models import User
import bcrypt

app = create_app('development')

with app.app_context():
    print("=== 检查现有用户 ===")
    users = User.query.all()
    if not users:
        print("没有用户，正在创建测试用户...")
        admin_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        author_password = bcrypt.hashpw('author123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        admin = User(
            username='admin',
            email='admin@example.com',
            password_hash=admin_password,
            display_name='管理员',
            role='admin',
            is_active=True
        )
        
        author = User(
            username='author1',
            email='author@example.com',
            password_hash=author_password,
            display_name='小明',
            bio='热爱技术，擅长Python和前端开发',
            role='author',
            is_active=True
        )
        
        db.session.add(admin)
        db.session.add(author)
        db.session.commit()
        print("测试用户创建成功！")
        print("  管理员: admin / admin123")
        print("  作者: author1 / author123")
    else:
        print(f"找到 {len(users)} 个用户:")
        for user in users:
            print(f"  - {user.username} ({user.role}), is_active: {user.is_active}, email: {user.email}")
            
    print("\n=== 测试密码验证 ===")
    test_user = User.query.filter_by(username='admin').first()
    if test_user:
        test_password = 'admin123'
        try:
            if bcrypt.checkpw(test_password.encode('utf-8'), test_user.password_hash.encode('utf-8')):
                print(f"✅ 密码验证成功！'{test_user.username}' 的密码 '{test_password}' 正确")
            else:
                print(f"❌ 密码验证失败！'{test_user.username}' 的密码不正确")
                
                # 重新设置密码
                print("\n正在重置密码...")
                new_password_hash = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
                test_user.password_hash = new_password_hash
                db.session.commit()
                print("✅ 密码已重置为 'admin123'")
                
        except Exception as e:
            print(f"❌ 验证过程出错: {e}")
            print("正在重置密码...")
            new_password_hash = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            test_user.password_hash = new_password_hash
            db.session.commit()
            print("✅ 密码已重置为 'admin123'")
