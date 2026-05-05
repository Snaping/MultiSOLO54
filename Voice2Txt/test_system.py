import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

def test_imports():
    print("测试模块导入...")
    try:
        import flask
        print(f"✓ Flask {flask.__version__}")
    except ImportError as e:
        print(f"✗ Flask 导入失败: {e}")
        return False

    try:
        import pydub
        print(f"✓ Pydub 已安装")
    except ImportError as e:
        print(f"✗ Pydub 导入失败: {e}")
        return False

    try:
        import numpy
        print(f"✓ NumPy {numpy.__version__}")
    except ImportError as e:
        print(f"✗ NumPy 导入失败: {e}")
        return False

    print("\n所有依赖已正确安装！")
    return True


def test_backend_structure():
    print("\n测试后端结构...")
    backend_files = ['app.py', 'audio_processor.py', 'whisper_model.py', 'post_processor.py']

    for file in backend_files:
        path = os.path.join('backend', file)
        if os.path.exists(path):
            print(f"✓ {file} 存在")
        else:
            print(f"✗ {file} 缺失")
            return False

    return True


def test_frontend_structure():
    print("\n测试前端结构...")
    frontend_files = ['index.html', 'js/app.js']

    for file in frontend_files:
        path = os.path.join('frontend', file)
        if os.path.exists(path):
            print(f"✓ {file} 存在")
        else:
            print(f"✗ {file} 缺失")
            return False

    return True


def test_uploads_folder():
    print("\n测试上传目录...")
    if os.path.exists('uploads'):
        print("✓ uploads 目录存在")
    else:
        print("✗ uploads 目录不存在")
        return False
    return True


if __name__ == '__main__':
    print("=" * 50)
    print("Voice2Txt 系统测试")
    print("=" * 50)

    all_passed = True
    all_passed &= test_imports()
    all_passed &= test_backend_structure()
    all_passed &= test_frontend_structure()
    all_passed &= test_uploads_folder()

    print("\n" + "=" * 50)
    if all_passed:
        print("所有测试通过！系统已准备就绪。")
    else:
        print("部分测试失败，请检查上述错误。")
    print("=" * 50)
