import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """
    Base configuration class with default settings.
    """
    SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-here')
    
    # PostgreSQL database URL
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL',
        'postgresql://postgres:newpassword@localhost/netplus'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    CORS_HEADERS = 'Content-Type'
    
    # ✅ ADDED: TMDB API Configuration
    TMDB_API_KEY = os.environ.get('TMDB_API_KEY', '72b6e5088ed995dda17f968dfcec416d')
    TMDB_ACCESS_TOKEN = os.environ.get('TMDB_ACCESS_TOKEN', 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI3MmI2ZTUwODhlZDk5NWRkYTE3Zjk2OGRmY2VjNDE2ZCIsIm5iZiI6MTc2NTI3MjUzNi42NDcsInN1YiI6IjY5MzdlYmQ4MTM5NmZkMGE1OWFmMDAyOCIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.-gfHPPPkrwjOcYQPP3z9OmCCZQln1sk_p8bo-xd4x9M')
    TMDB_BASE_URL = 'https://api.themoviedb.org/3'
    
    # CORS Configuration
    CORS_ORIGINS = ["http://localhost:5000", "http://localhost:8080", "http://127.0.0.1:5000"]


class DevelopmentConfig(Config):
    """
    Development configuration: debug enabled.
    """
    DEBUG = True


class ProductionConfig(Config):
    """
    Production configuration: debug disabled.
    """
    DEBUG = False
    
    # For production, use environment variables only
    TMDB_API_KEY = os.environ.get('TMDB_API_KEY')
    TMDB_ACCESS_TOKEN = os.environ.get('TMDB_ACCESS_TOKEN')


# Configuration mapping
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig  # default used if no environment specified
}