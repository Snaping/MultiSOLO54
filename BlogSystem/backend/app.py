from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from config import config
from models import db

jwt = JWTManager()
migrate = Migrate()

def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    from routes.auth import auth_bp
    from routes.users import users_bp
    from routes.articles import articles_bp
    from routes.comments import comments_bp
    from routes.categories import categories_bp
    from routes.tags import tags_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(articles_bp, url_prefix='/api/articles')
    app.register_blueprint(comments_bp, url_prefix='/api/comments')
    app.register_blueprint(categories_bp, url_prefix='/api/categories')
    app.register_blueprint(tags_bp, url_prefix='/api/tags')

    @app.route('/api/health')
    def health_check():
        return {'status': 'healthy', 'message': 'Blog System API is running'}

    return app

if __name__ == '__main__':
    app = create_app('development')
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000)
