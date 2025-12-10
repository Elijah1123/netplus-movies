import os
from flask_cors import CORS

def create_and_run_app():
    """
    Create and run the Flask application.
    This is the entry point for running the application.
    """
    from app import create_app
    from config import config
    
    # Check TMDB API configuration
    tmdb_api_key = config['development'].TMDB_API_KEY
    tmdb_token = config['development'].TMDB_ACCESS_TOKEN
    
    # Create Flask app with development configuration
    app = create_app('development')
    
    # Enable CORS for frontend access - Use the same CORS configuration as in app.py
    CORS(app, 
         supports_credentials=True, 
         origins=["http://localhost:8080", "http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
         allow_headers=["Content-Type", "Authorization"]
    )
    
    def seed_platforms():
        """Seed the database with initial platforms if none exist."""
        from models import Platform, db
        
        with app.app_context():
            if not Platform.query.first():
                platforms = [
                    Platform(name="Netflix", base_url="https://netflix.com"),
                    Platform(name="Amazon Prime", base_url="https://primevideo.com"),
                    Platform(name="Disney+", base_url="https://disneyplus.com"),
                    Platform(name="HBO Max", base_url="https://hbomax.com"),
                    Platform(name="Hulu", base_url="https://hulu.com"),
                ]
                db.session.add_all(platforms)
                db.session.commit()
                print("✅ Sample platforms added to database!")
            else:
                print("✅ Platforms already seeded, skipping...")

    def initialize_database():
        """Initialize and seed the database."""
        from models import db
        
        with app.app_context():
            # Create all database tables
            db.create_all()
            print("✅ Database tables created/verified")
            
            # Seed platforms
            seed_platforms()

    def print_startup_info():
        """Print startup information to console."""
        print("\n" + "="*70)
        print("🚀 NETPLUS MOVIES BACKEND SERVER")
        print("="*70)
        print("📡 Server URL: http://localhost:5000")
        print("🔗 Health Check: http://localhost:5000/health")
        print("🌐 Frontend URL: http://localhost:3000 (React)")
        
        # TMDB API Status
        print("🎬 TMDB API Status:", end=" ")
        if tmdb_api_key and tmdb_api_key != '72b6e5088ed995dda17f968dfcec416d':
            print("✅ CONFIGURED (Using provided API Key)")
        elif tmdb_api_key == '72b6e5088ed995dda17f968dfcec416d':
            print("⚠️  USING DEFAULT DEMO KEY")
        else:
            print("❌ NOT CONFIGURED")
        
        print("📊 API Documentation:")
        print("-"*70)
        
        # Main Endpoints
        print("🎯 MAIN ENDPOINTS:")
        print("GET  /                    - API Information")
        print("GET  /health              - Health Check")
        print("GET  /api/featured        - Featured Content (Hero Section)")
        print("GET  /api/movies          - Movies List")
        print("GET  /api/trending        - Trending Content")
        print("GET  /api/popular         - Popular Content")
        print("GET  /api/tvshows         - TV Shows")
        print("GET  /api/anime           - Anime")
        print("GET  /api/search?q=       - Search Content")
        
        # TMDB Endpoints
        print("\n🎬 TMDB API ENDPOINTS (Real Data):")
        print("GET  /api/tmdb/trending      - TMDB Trending Movies")
        print("GET  /api/tmdb/popular       - TMDB Popular Movies")
        print("GET  /api/tmdb/movie/{id}    - TMDB Movie Details")
        print("GET  /api/tmdb/tv/{id}       - TMDB TV Show Details")
        
        # Authentication
        print("\n🔐 AUTHENTICATION:")
        print("POST /api/auth/register   - User Registration")
        print("POST /api/auth/login      - User Login")
        
        print("="*70)
        print("💡 Tip: Open http://localhost:5000 in browser to see all endpoints")
        
        # TMDB Usage Tips
        if tmdb_api_key:
            print("\n📝 TMDB USAGE NOTES:")
            print("• All main endpoints now use real TMDB data")
            print("• If TMDB fails, endpoints fall back to mock data")
            print("• Search uses TMDB multi-search")
            print("• Featured content shows trending movies from TMDB")
        
        print("="*70 + "\n")

    # Initialize database before running
    initialize_database()
    
    # Print startup information
    print_startup_info()
    
    # Test TMDB API if configured
    if tmdb_api_key:
        print("🔍 Testing TMDB API connection...")
        try:
            import requests
            from config import config
            
            test_url = "https://api.themoviedb.org/3/movie/550"  # Fight Club movie ID
            headers = {
                'Authorization': f'Bearer {tmdb_token}',
                'Content-Type': 'application/json'
            }
            params = {'api_key': tmdb_api_key}
            
            response = requests.get(test_url, headers=headers, params=params, timeout=5)
            if response.status_code == 200:
                print("✅ TMDB API Connection: SUCCESS")
                data = response.json()
                print(f"   Test Movie: {data.get('title', 'Unknown')} ({data.get('release_date', 'N/A')})")
            else:
                print(f"⚠️  TMDB API Connection: FAILED (Status: {response.status_code})")
        except Exception as e:
            print(f"⚠️  TMDB API Connection: ERROR - {str(e)}")
        print()
    
    # Run the application
    print("🚀 Starting Flask development server...")
    app.run(debug=True, host="0.0.0.0", port=5000)

if __name__ == "__main__":
    create_and_run_app()