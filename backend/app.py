from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_migrate import Migrate
from config import config
from models import db
import random
import requests
from datetime import datetime

def create_app(config_name: str = 'default') -> Flask:
    """
    Create and configure the Flask application.

    Args:
        config_name (str): Configuration key ('default', 'development', 'production', etc.)

    Returns:
        Flask: Configured Flask app instance
    """
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Initialize database and migrations
    db.init_app(app)
    Migrate(app, db)

    # Enable CORS for frontend access
    CORS(app, supports_credentials=True, origins=["http://localhost:8080", "http://localhost:8080", "http://127.0.0.5000"])

    # Import and register blueprints
    from routes import auth_bp, movies_bp, platforms_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(movies_bp, url_prefix='/api')
    app.register_blueprint(platforms_bp, url_prefix='/api')

    # Helper function to fetch from TMDB
    def fetch_tmdb(endpoint, params=None):
        """Fetch data from TMDB API."""
        try:
            api_key = app.config.get('TMDB_API_KEY')
            access_token = app.config.get('TMDB_ACCESS_TOKEN')
            base_url = app.config.get('TMDB_BASE_URL', 'https://api.themoviedb.org/3')
            
            if not api_key:
                print("TMDB API key not configured")
                return None
            
            url = f"{base_url}{endpoint}"
            headers = {
                'Authorization': f'Bearer {access_token}',
                'Content-Type': 'application/json'
            }
            
            default_params = {'api_key': api_key, 'language': 'en-US'}
            if params:
                default_params.update(params)
            
            response = requests.get(url, headers=headers, params=default_params, timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"TMDB API Error ({endpoint}): {e}")
            return None

    # Root endpoint
    @app.route('/')
    def root():
        tmdb_configured = bool(app.config.get('TMDB_API_KEY'))
        return jsonify({
            'message': 'NetPlus Movies API is running',
            'status': 'success',
            'tmdb_configured': tmdb_configured,
            'endpoints': {
                'root': '/',
                'health': '/health',
                'featured': '/api/featured',
                'movies': '/api/movies',
                'tmdb_trending': '/api/tmdb/trending',
                'tmdb_popular': '/api/tmdb/popular',
                'trending': '/api/trending',
                'popular': '/api/popular',
                'tvshows': '/api/tvshows',
                'anime': '/api/anime',
                'search': '/api/search',
                'auth_register': '/api/auth/register',
                'auth_login': '/api/auth/login'
            }
        }), 200

    # Health check endpoint
    @app.route('/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy', 
            'message': 'NetPlus Movies API is running',
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'tmdb_api_available': bool(app.config.get('TMDB_API_KEY'))
        }), 200

    # Featured content endpoint (for Hero component) - Now using TMDB
    @app.route('/api/featured', methods=['GET'])
    def get_featured():
        # Try to get from TMDB first
        data = fetch_tmdb('/trending/movie/week')
        
        if data and 'results' in data:
            # Get top 3 trending movies from TMDB
            tmdb_items = data['results'][:3]
            featured_items = []
            
            for i, item in enumerate(tmdb_items):
                featured_items.append({
                    "id": item.get('id', i + 1),
                    "title": item.get('title', f"Movie {i + 1}"),
                    "description": item.get('overview', 'No description available'),
                    "release_year": item.get('release_date', '').split('-')[0] if item.get('release_date') else 'N/A',
                    "genre": "Action, Adventure",  # Simplified for now
                    "poster_url": f"https://image.tmdb.org/t/p/original{item.get('backdrop_path', '')}" if item.get('backdrop_path') else "https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80",
                    "rating": round(item.get('vote_average', 7.5), 1),
                    "is_new": True,  # Trending movies are considered new
                    "type": "movie"
                })
            
            return jsonify(featured_items), 200
        
        # Fallback to mock data if TMDB fails
        return jsonify([
            {
                "id": 1,
                "title": "The Matrix Resurrections",
                "description": "Return to a world of two realities: one, everyday life; the other, what lies behind it.",
                "release_year": 2021,
                "genre": "Action, Sci-Fi",
                "poster_url": "https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80",
                "rating": 7.5,
                "is_new": True,
                "type": "movie"
            },
            {
                "id": 2,
                "title": "Dune: Part Two",
                "description": "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators.",
                "release_year": 2024,
                "genre": "Adventure, Drama, Sci-Fi",
                "poster_url": "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?ixlib=rb-4.0.3&auto=format&fit=crop&w=1790&q=80",
                "rating": 8.9,
                "is_new": True,
                "type": "movie"
            },
            {
                "id": 3,
                "title": "Oppenheimer",
                "description": "The story of American scientist J. Robert Oppenheimer and his role in the atomic bomb.",
                "release_year": 2023,
                "genre": "Biography, Drama, History",
                "poster_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=1790&q=80",
                "rating": 8.4,
                "is_new": False,
                "type": "movie"
            }
        ]), 200

    # TMDB Trending endpoint (real data from TMDB)
    @app.route('/api/tmdb/trending', methods=['GET'])
    def get_tmdb_trending():
        time_window = request.args.get('time_window', 'week')
        page = request.args.get('page', 1, type=int)
        
        data = fetch_tmdb(f'/trending/movie/{time_window}', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        # Fallback to mock data
        return jsonify({
            "results": [
                {
                    "id": i,
                    "title": f"Trending Movie {i}",
                    "overview": f"This is trending movie {i} from TMDB",
                    "release_date": f"{2022 + (i % 3)}-{str(i % 12 + 1).zfill(2)}-15",
                    "vote_average": round(random.uniform(7.0, 9.0), 1),
                    "poster_path": f"/poster{i}.jpg",
                    "backdrop_path": f"/backdrop{i}.jpg"
                }
                for i in range(1, 9)
            ]
        }), 200

    # TMDB Popular endpoint (real data from TMDB)
    @app.route('/api/tmdb/popular', methods=['GET'])
    def get_tmdb_popular():
        page = request.args.get('page', 1, type=int)
        
        data = fetch_tmdb('/movie/popular', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        # Fallback to mock data
        return jsonify({
            "results": [
                {
                    "id": i,
                    "title": f"Popular Movie {i}",
                    "overview": f"This is popular movie {i} from TMDB",
                    "release_date": f"{2020 + (i % 4)}-{str(i % 12 + 1).zfill(2)}-10",
                    "vote_average": round(random.uniform(7.5, 9.5), 1),
                    "poster_path": f"/poster{i}.jpg",
                    "backdrop_path": f"/backdrop{i}.jpg"
                }
                for i in range(1, 9)
            ]
        }), 200

    # Movies endpoint (compatible with your existing frontend)
    @app.route('/api/movies', methods=['GET'])
    def get_movies():
        # Try to get from TMDB
        data = fetch_tmdb('/movie/popular')
        
        if data and 'results' in data:
            tmdb_movies = data['results'][:10]
            movies = []
            
            for i, item in enumerate(tmdb_movies, 1):
                movies.append({
                    "id": item.get('id', i),
                    "title": item.get('title', f"Movie {i}"),
                    "description": item.get('overview', f"This is movie {i} description"),
                    "release_year": item.get('release_date', '').split('-')[0] if item.get('release_date') else str(2020 + (i % 5)),
                    "genre": "Action, Adventure",  # Simplified
                    "poster_url": f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else f"https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                    "rating": round(item.get('vote_average', random.uniform(6.0, 9.5)), 1),
                    "is_new": i % 3 == 0,
                    "type": "movie"
                })
            
            return jsonify(movies), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": i,
                "title": f"Movie {i}",
                "description": f"This is movie {i} description",
                "release_year": 2020 + (i % 5),
                "genre": random.choice(["Action", "Drama", "Comedy", "Sci-Fi", "Thriller"]),
                "poster_url": f"https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                "rating": round(random.uniform(6.0, 9.5), 1),
                "is_new": i % 3 == 0,
                "type": "movie"
            }
            for i in range(1, 11)
        ]), 200

    # Trending endpoint (compatible with your existing frontend)
    @app.route('/api/trending', methods=['GET'])
    def get_trending():
        # Try to get from TMDB
        data = fetch_tmdb('/trending/movie/week')
        
        if data and 'results' in data:
            tmdb_trending = data['results'][:8]
            trending = []
            
            for i, item in enumerate(tmdb_trending, 1):
                trending.append({
                    "id": item.get('id', i),
                    "title": item.get('title', f"Trending Movie {i}"),
                    "description": item.get('overview', f"This is trending movie {i}"),
                    "release_year": item.get('release_date', '').split('-')[0] if item.get('release_date') else str(2022 + (i % 3)),
                    "genre": random.choice(["Action", "Drama", "Comedy"]),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else f"https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                    "rating": round(item.get('vote_average', random.uniform(7.0, 9.0)), 1),
                    "is_new": i % 2 == 0,
                    "type": "movie"
                })
            
            return jsonify(trending), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": i,
                "title": f"Trending Movie {i}",
                "description": f"This is trending movie {i}",
                "release_year": 2022 + (i % 3),
                "genre": random.choice(["Action", "Drama", "Comedy"]),
                "poster_url": f"https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                "rating": round(random.uniform(7.0, 9.0), 1),
                "is_new": i % 2 == 0,
                "type": "movie"
            }
            for i in range(1, 9)
        ]), 200

    # Popular endpoint (compatible with your existing frontend)
    @app.route('/api/popular', methods=['GET'])
    def get_popular():
        # Try to get from TMDB
        data = fetch_tmdb('/movie/popular')
        
        if data and 'results' in data:
            tmdb_popular = data['results'][:8]
            popular = []
            
            for i, item in enumerate(tmdb_popular, 1):
                popular.append({
                    "id": item.get('id', i),
                    "title": item.get('title', f"Popular Movie {i}"),
                    "description": item.get('overview', f"This is popular movie {i}"),
                    "release_year": item.get('release_date', '').split('-')[0] if item.get('release_date') else str(2020 + (i % 4)),
                    "genre": random.choice(["Action", "Sci-Fi", "Thriller"]),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else f"https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                    "rating": round(item.get('vote_average', random.uniform(7.5, 9.5)), 1),
                    "is_new": i % 4 == 0,
                    "type": "movie"
                })
            
            return jsonify(popular), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": i,
                "title": f"Popular Movie {i}",
                "description": f"This is popular movie {i}",
                "release_year": 2020 + (i % 4),
                "genre": random.choice(["Action", "Sci-Fi", "Thriller"]),
                "poster_url": f"https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                "rating": round(random.uniform(7.5, 9.5), 1),
                "is_new": i % 4 == 0,
                "type": "movie"
            }
            for i in range(1, 9)
        ]), 200

    # TV Shows endpoint (TMDB data)
    @app.route('/api/tvshows', methods=['GET'])
    def get_tvshows():
        # Try to get from TMDB
        data = fetch_tmdb('/tv/popular')
        
        if data and 'results' in data:
            tmdb_tvshows = data['results'][:8]
            tvshows = []
            
            for i, item in enumerate(tmdb_tvshows, 1):
                tvshows.append({
                    "id": item.get('id', i),
                    "title": item.get('name', f"TV Show {i}"),
                    "description": item.get('overview', f"This is TV show {i}"),
                    "release_year": item.get('first_air_date', '').split('-')[0] if item.get('first_air_date') else str(2015 + (i % 8)),
                    "genre": random.choice(["Drama", "Comedy", "Thriller"]),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else f"https://images.unsplash.com/photo-1595769812725-4c6564f7139c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                    "rating": round(item.get('vote_average', random.uniform(7.0, 9.5)), 1),
                    "is_new": i % 3 == 0,
                    "type": "tv"
                })
            
            return jsonify(tvshows), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": i,
                "title": f"TV Show {i}",
                "description": f"This is TV show {i}",
                "release_year": 2015 + (i % 8),
                "genre": random.choice(["Drama", "Comedy", "Thriller"]),
                "poster_url": f"https://images.unsplash.com/photo-1595769812725-4c6564f7139c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                "rating": round(random.uniform(7.0, 9.5), 1),
                "is_new": i % 3 == 0,
                "type": "tv"
            }
            for i in range(1, 9)
        ]), 200

    # Anime endpoint (using TMDB discover with anime filters)
    @app.route('/api/anime', methods=['GET'])
    def get_anime():
        # Try to get from TMDB with anime-like filters
        data = fetch_tmdb('/discover/movie', {
            'with_genres': '16',  # Animation genre
            'with_keywords': '210024'  # Anime keyword
        })
        
        if data and 'results' in data:
            tmdb_anime = data['results'][:8]
            anime = []
            
            for i, item in enumerate(tmdb_anime, 1):
                anime.append({
                    "id": item.get('id', i),
                    "title": item.get('title', f"Anime {i}"),
                    "description": item.get('overview', f"This is anime {i}"),
                    "release_year": item.get('release_date', '').split('-')[0] if item.get('release_date') else str(2018 + (i % 6)),
                    "genre": random.choice(["Action", "Fantasy", "Adventure"]),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else f"https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                    "rating": round(item.get('vote_average', random.uniform(7.5, 9.8)), 1),
                    "is_new": i % 2 == 0,
                    "type": "anime"
                })
            
            return jsonify(anime), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": i,
                "title": f"Anime {i}",
                "description": f"This is anime {i}",
                "release_year": 2018 + (i % 6),
                "genre": random.choice(["Action", "Fantasy", "Adventure"]),
                "poster_url": f"https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q={i}",
                "rating": round(random.uniform(7.5, 9.8), 1),
                "is_new": i % 2 == 0,
                "type": "anime"
            }
            for i in range(1, 9)
        ]), 200

    # Search endpoint (using TMDB search)
    @app.route('/api/search', methods=['GET'])
    def search():
        query = request.args.get('q', '')
        
        if query:
            # Try to search TMDB
            data = fetch_tmdb('/search/multi', {'query': query})
            
            if data and 'results' in data:
                results = []
                for item in data['results'][:10]:
                    if item.get('media_type') in ['movie', 'tv']:
                        results.append({
                            "id": item.get('id'),
                            "title": item.get('title') or item.get('name'),
                            "type": item.get('media_type'),
                            "poster_url": f"https://image.tmdb.org/t/p/w200{item.get('poster_path', '')}" if item.get('poster_path') else None,
                            "release_year": (item.get('release_date') or item.get('first_air_date', '')).split('-')[0] if (item.get('release_date') or item.get('first_air_date')) else 'N/A'
                        })
                
                if results:
                    return jsonify(results), 200
        
        # Fallback to mock data
        return jsonify([
            {
                "id": 1,
                "title": "Matrix",
                "type": "movie",
                "poster_url": "https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
            }
        ]), 200

    # TMDB Movie Details endpoint
    @app.route('/api/tmdb/movie/<int:movie_id>', methods=['GET'])
    def get_tmdb_movie_details(movie_id):
        data = fetch_tmdb(f'/movie/{movie_id}')
        if data:
            return jsonify(data), 200
        return jsonify({'error': 'Movie not found'}), 404

    # TMDB TV Details endpoint
    @app.route('/api/tmdb/tv/<int:tv_id>', methods=['GET'])
    def get_tmdb_tv_details(tv_id):
        data = fetch_tmdb(f'/tv/{tv_id}')
        if data:
            return jsonify(data), 200
        return jsonify({'error': 'TV show not found'}), 404

    # Global error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            'message': 'Resource not found',
            'error': '404 Not Found',
            'available_endpoints': [
                '/',
                '/health',
                '/api/featured',
                '/api/movies',
                '/api/trending',
                '/api/popular',
                '/api/tvshows',
                '/api/anime',
                '/api/search?q=query',
                '/api/tmdb/trending',
                '/api/tmdb/popular',
                '/api/auth/register',
                '/api/auth/login'
            ]
        }), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({
            'message': 'Internal server error',
            'error': '500 Internal Server Error'
        }), 500

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({
            'message': 'Bad request',
            'error': '400 Bad Request'
        }), 400

    return app

# Run the Flask app directly
if __name__ == '__main__':
    print("Starting NetPlus Movies Backend...")
    print("=" * 60)
    print("Available endpoints:")
    print("1. GET  /                  - API Root")
    print("2. GET  /health            - Health Check")
    print("3. GET  /api/featured      - Featured Content (TMDB)")
    print("4. GET  /api/movies        - Movies List")
    print("5. GET  /api/trending      - Trending Content")
    print("6. GET  /api/popular       - Popular Content")
    print("7. GET  /api/tvshows       - TV Shows")
    print("8. GET  /api/anime         - Anime")
    print("9. GET  /api/search?q=     - Search")
    print("10.GET  /api/tmdb/trending - TMDB Trending")
    print("11.GET  /api/tmdb/popular  - TMDB Popular")
    print("12.POST /api/auth/register - Register")
    print("13.POST /api/auth/login    - Login")
    print("=" * 60)
    print("TMDB API Status:", "✅ Configured" if config['default'].TMDB_API_KEY else "❌ Not Configured")
    print("=" * 60)
    print("\nServer starting on http://localhost:5000")
    
    app = create_app('development')
    app.run(debug=True, host='0.0.0.0', port=5000)