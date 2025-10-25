from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from .config import Config

db = SQLAlchemy()
migrate = Migrate()
bcrypt = Bcrypt()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialisation des extensions
    db.init_app(app)
    migrate.init_app(app, db)
    bcrypt.init_app(app)
    
    # Autoriser les requêtes du frontend
    CORS(app, supports_credentials=True, resources={r"/api/*": {"origins": "http://localhost:5173"}})

    with app.app_context():
        # Importer les modèles pour que Alembic (Migrate) les voie
        from . import models 
        
        # Importer et enregistrer les Blueprints (routes)
        from .routes import bp
        app.register_blueprint(bp)

        # AJOUTER LE BLUEPRINT ADMIN
        from .routes_admin import admin_bp
        app.register_blueprint(admin_bp)

    return app