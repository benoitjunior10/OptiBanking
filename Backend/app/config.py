import os

# Emplacement de la base de données
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATABASE_URI = os.environ.get('DATABASE_URL', f"sqlite:///{os.path.join(BASE_DIR, 'app.db')}")

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'Opti_1_02_65')
    
    # Configuration SQLAlchemy
    SQLALCHEMY_DATABASE_URI = DATABASE_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = False 
    JSON_SORT_KEYS = False