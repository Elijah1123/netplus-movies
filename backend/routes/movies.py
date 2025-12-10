from flask import request, jsonify, session, current_app
from models import db, Movie, Platform, UserFavorite, WatchHistory
from . import movies_bp
from .auth import login_required
import requests

# -----------------------------
# TMDB Helper Functions
# -----------------------------

def fetch_tmdb(endpoint, params=None):
    """Fetch data from TMDB API."""
    try:
        api_key = current_app.config.get('TMDB_API_KEY')
        access_token = current_app.config.get('TMDB_ACCESS_TOKEN')
        base_url = current_app.config.get('TMDB_BASE_URL', 'https://api.themoviedb.org/3')
        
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

def format_tmdb_movie_for_db(tmdb_movie):
    """Format TMDB movie data for database storage."""
    return {
        'title': tmdb_movie.get('title'),
        'description': tmdb_movie.get('overview', 'No description available'),
        'genre': ', '.join([genre['name'] for genre in tmdb_movie.get('genres', [])[:2]]) if tmdb_movie.get('genres') else 'Action, Drama',
        'release_year': int(tmdb_movie.get('release_date', '').split('-')[0]) if tmdb_movie.get('release_date') else 2024,
        'duration': tmdb_movie.get('runtime', 120),
        'rating': tmdb_movie.get('vote_average', 7.0),
        'poster_url': f"https://image.tmdb.org/t/p/w500{tmdb_movie.get('poster_path')}" if tmdb_movie.get('poster_path') else '',
        'backdrop_url': f"https://image.tmdb.org/t/p/original{tmdb_movie.get('backdrop_path')}" if tmdb_movie.get('backdrop_path') else '',
        'video_url': f"https://www.youtube.com/watch?v={tmdb_movie.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" if tmdb_movie.get('videos', {}).get('results') else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'platform_movie_id': str(tmdb_movie.get('id')),
        'platform_id': 1,  # Default to Netflix platform ID
        'content_type': 'movie',
        'is_featured': False,
        'is_trending': False,
        'is_popular': False,
        'age_rating': 'PG-13'
    }

# -----------------------------
# Movies Endpoints (Hybrid: Database + TMDB)
# -----------------------------

@movies_bp.route('/movies', methods=['GET'])
def get_movies():
    """
    Get a paginated list of movies from database, with fallback to TMDB if empty.
    Query Parameters:
        - page (int): Page number, default=1
        - per_page (int): Items per page, default=20
        - platform_id (int): Filter by platform
        - genre (str): Filter by genre
        - search (str): Search by title
        - source (str): 'db' for database only, 'tmdb' for TMDB only, 'both' for hybrid (default)
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        platform_id = request.args.get('platform_id', type=int)
        genre = request.args.get('genre', type=str)
        search = request.args.get('search', type=str)
        source = request.args.get('source', 'both')  # 'db', 'tmdb', or 'both'
        
        movies_list = []
        total = 0
        pages = 0
        
        # Try database first if source is 'db' or 'both'
        if source in ['db', 'both']:
            query = Movie.query

            if platform_id:
                query = query.filter_by(platform_id=platform_id)
            if genre:
                query = query.filter(Movie.genre.ilike(f"%{genre}%"))
            if search:
                query = query.filter(Movie.title.ilike(f"%{search}%"))

            paginated = query.paginate(page=page, per_page=per_page, error_out=False)
            
            if paginated.items:
                movies_list = [{
                    "id": movie.id,
                    "title": movie.title,
                    "description": movie.description,
                    "genre": movie.genre,
                    "release_year": movie.release_year,
                    "duration": movie.duration,
                    "rating": movie.rating,
                    "poster_url": movie.poster_url,
                    "backdrop_url": movie.backdrop_url if hasattr(movie, 'backdrop_url') else movie.poster_url,
                    "video_url": movie.video_url,
                    "platform": movie.platform.name if movie.platform else "Unknown",
                    "platform_id": movie.platform_id,
                    "content_type": movie.content_type if hasattr(movie, 'content_type') else "movie",
                    "is_new": movie.is_new if hasattr(movie, 'is_new') else False,
                    "type": getattr(movie, 'type', 'movie') or getattr(movie, 'content_type', 'movie')
                } for movie in paginated.items]
                
                total = paginated.total
                pages = paginated.pages
        
        # If no database results and source is 'tmdb' or 'both', try TMDB
        if not movies_list and source in ['tmdb', 'both']:
            tmdb_data = fetch_tmdb('/movie/popular', {'page': page})
            
            if tmdb_data and 'results' in tmdb_data:
                tmdb_movies = tmdb_data['results'][:per_page]
                
                movies_list = [{
                    "id": f"tmdb_{movie.get('id')}",
                    "title": movie.get('title'),
                    "description": movie.get('overview', 'No description available'),
                    "genre": ', '.join([genre['name'] for genre in movie.get('genre_ids', [])[:2]]) if movie.get('genre_ids') else 'Action, Drama',
                    "release_year": movie.get('release_date', '').split('-')[0] if movie.get('release_date') else '2024',
                    "duration": 120,  # Default duration
                    "rating": movie.get('vote_average', 7.0),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{movie.get('poster_path')}" if movie.get('poster_path') else '',
                    "backdrop_url": f"https://image.tmdb.org/t/p/original{movie.get('backdrop_path')}" if movie.get('backdrop_path') else '',
                    "video_url": f"https://www.youtube.com/watch?v={movie.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" if movie.get('videos') else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    "platform": "TMDB",
                    "platform_id": 0,
                    "content_type": "movie",
                    "is_new": True,
                    "type": "movie",
                    "source": "tmdb"
                } for movie in tmdb_movies]
                
                total = tmdb_data.get('total_results', len(tmdb_movies))
                pages = tmdb_data.get('total_pages', 1)
        
        return jsonify({
            "movies": movies_list,
            "total": total,
            "pages": pages,
            "current_page": page,
            "source": source
        }), 200

    except Exception as e:
        print(f"Error in get_movies: {e}")
        # Fallback to basic mock data
        return jsonify({
            "movies": [
                {
                    "id": 1,
                    "title": "Sample Movie",
                    "description": "A sample movie description",
                    "genre": "Action, Drama",
                    "release_year": 2024,
                    "duration": 120,
                    "rating": 7.5,
                    "poster_url": "https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
                    "video_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    "platform": "Netflix",
                    "platform_id": 1
                }
            ],
            "total": 1,
            "pages": 1,
            "current_page": 1,
            "source": "fallback"
        }), 200

@movies_bp.route('/movies/<movie_id>', methods=['GET'])
def get_movie(movie_id):
    """
    Get details of a single movie by ID (can be database ID or TMDB ID prefixed with 'tmdb_').
    """
    try:
        movie = None
        
        # Check if it's a TMDB ID (prefixed with 'tmdb_')
        if isinstance(movie_id, str) and movie_id.startswith('tmdb_'):
            tmdb_id = movie_id.replace('tmdb_', '')
            tmdb_data = fetch_tmdb(f'/movie/{tmdb_id}')
            
            if tmdb_data:
                movie_data = {
                    "id": f"tmdb_{tmdb_data.get('id')}",
                    "title": tmdb_data.get('title'),
                    "description": tmdb_data.get('overview', 'No description available'),
                    "genre": ', '.join([genre['name'] for genre in tmdb_data.get('genres', [])]) if tmdb_data.get('genres') else 'Action, Drama',
                    "release_year": tmdb_data.get('release_date', '').split('-')[0] if tmdb_data.get('release_date') else '2024',
                    "duration": tmdb_data.get('runtime', 120),
                    "rating": tmdb_data.get('vote_average', 7.0),
                    "poster_url": f"https://image.tmdb.org/t/p/w500{tmdb_data.get('poster_path')}" if tmdb_data.get('poster_path') else '',
                    "backdrop_url": f"https://image.tmdb.org/t/p/original{tmdb_data.get('backdrop_path')}" if tmdb_data.get('backdrop_path') else '',
                    "video_url": f"https://www.youtube.com/watch?v={tmdb_data.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" if tmdb_data.get('videos', {}).get('results') else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    "platform": "TMDB",
                    "platform_id": 0,
                    "cast": ", ".join([cast['name'] for cast in tmdb_data.get('credits', {}).get('cast', [])[:5]]) if tmdb_data.get('credits') else "Unknown",
                    "director": next((crew['name'] for crew in tmdb_data.get('credits', {}).get('crew', []) if crew['job'] == 'Director'), "Unknown") if tmdb_data.get('credits') else "Unknown",
                    "budget": tmdb_data.get('budget'),
                    "revenue": tmdb_data.get('revenue'),
                    "tagline": tmdb_data.get('tagline', ''),
                    "source": "tmdb"
                }
                return jsonify({"movie": movie_data}), 200
        
        # Try database lookup
        try:
            movie_id_int = int(movie_id)
            movie = Movie.query.get_or_404(movie_id_int)
        except (ValueError, TypeError):
            pass
        
        if movie:
            return jsonify({
                "movie": {
                    "id": movie.id,
                    "title": movie.title,
                    "description": movie.description,
                    "genre": movie.genre,
                    "release_year": movie.release_year,
                    "duration": movie.duration,
                    "rating": movie.rating,
                    "poster_url": movie.poster_url,
                    "backdrop_url": movie.backdrop_url if hasattr(movie, 'backdrop_url') else movie.poster_url,
                    "video_url": movie.video_url,
                    "platform": movie.platform.name if movie.platform else "Unknown",
                    "platform_id": movie.platform_id,
                    "cast": getattr(movie, 'cast', 'Unknown'),
                    "director": getattr(movie, 'director', 'Unknown'),
                    "content_type": getattr(movie, 'content_type', 'movie'),
                    "source": "database"
                }
            }), 200
        
        # If not found in database or TMDB
        return jsonify({"message": "Movie not found"}), 404
        
    except Exception as e:
        print(f"Error in get_movie: {e}")
        return jsonify({"message": "Internal server error"}), 500

@movies_bp.route('/movies/tmdb/sync/<int:tmdb_id>', methods=['POST'])
def sync_tmdb_movie(tmdb_id):
    """
    Sync a movie from TMDB to local database.
    """
    try:
        tmdb_data = fetch_tmdb(f'/movie/{tmdb_id}')
        
        if not tmdb_data:
            return jsonify({"message": "Failed to fetch from TMDB"}), 500
        
        # Check if movie already exists by platform_movie_id
        existing_movie = Movie.query.filter_by(platform_movie_id=str(tmdb_id)).first()
        
        if existing_movie:
            # Update existing movie
            movie_data = format_tmdb_movie_for_db(tmdb_data)
            for key, value in movie_data.items():
                if hasattr(existing_movie, key):
                    setattr(existing_movie, key, value)
            db.session.commit()
            return jsonify({
                "message": "Movie updated in database",
                "movie_id": existing_movie.id
            }), 200
        
        # Create new movie
        movie_data = format_tmdb_movie_for_db(tmdb_data)
        new_movie = Movie(**movie_data)
        
        db.session.add(new_movie)
        db.session.commit()
        
        return jsonify({
            "message": "Movie synced from TMDB to database",
            "movie_id": new_movie.id
        }), 201
        
    except Exception as e:
        print(f"Error syncing TMDB movie: {e}")
        return jsonify({"message": "Failed to sync movie"}), 500

# -----------------------------
# TMDB Specific Endpoints
# -----------------------------

@movies_bp.route('/tmdb/trending', methods=['GET'])
def get_tmdb_trending():
    """Get trending movies from TMDB."""
    try:
        time_window = request.args.get('time_window', 'week')
        page = request.args.get('page', 1, type=int)
        
        data = fetch_tmdb(f'/trending/movie/{time_window}', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        return jsonify({"error": "Failed to fetch from TMDB"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@movies_bp.route('/tmdb/popular', methods=['GET'])
def get_tmdb_popular():
    """Get popular movies from TMDB."""
    try:
        page = request.args.get('page', 1, type=int)
        
        data = fetch_tmdb('/movie/popular', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        return jsonify({"error": "Failed to fetch from TMDB"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@movies_bp.route('/tmdb/search', methods=['GET'])
def search_tmdb():
    """Search movies on TMDB."""
    try:
        query = request.args.get('q', '')
        page = request.args.get('page', 1, type=int)
        
        if not query:
            return jsonify({"error": "Search query required"}), 400
        
        data = fetch_tmdb('/search/movie', {'query': query, 'page': page})
        
        if data:
            return jsonify(data), 200
        
        return jsonify({"error": "Failed to fetch from TMDB"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# -----------------------------
# Favorites Endpoints (Updated for TMDB)
# -----------------------------

@movies_bp.route('/favorites', methods=['GET'])
@login_required
def get_favorites():
    """
    Get a list of movies favorited by the logged-in user.
    Supports both database and TMDB movies.
    """
    try:
        user_id = session.get('user_id')
        favorites = UserFavorite.query.filter_by(user_id=user_id).all()
        
        favorites_list = []
        for fav in favorites:
            movie = Movie.query.get(fav.movie_id)
            if movie:
                favorites_list.append({
                    "id": movie.id,
                    "title": movie.title,
                    "description": movie.description,
                    "genre": movie.genre,
                    "poster_url": movie.poster_url,
                    "platform": movie.platform.name if movie.platform else "Unknown",
                    "platform_id": movie.platform_id,
                    "source": "database"
                })
        
        return jsonify({
            "favorites": favorites_list,
            "count": len(favorites_list)
        }), 200
    except Exception as e:
        print(f"Error in get_favorites: {e}")
        return jsonify({"message": "Internal server error"}), 500

@movies_bp.route('/favorites/<movie_id>', methods=['POST'])
@login_required
def add_favorite(movie_id):
    """
    Add a movie to the logged-in user's favorites.
    Supports both database and TMDB movies.
    """
    try:
        user_id = session.get('user_id')
        
        # Check if it's a TMDB movie (needs to be synced first)
        if isinstance(movie_id, str) and movie_id.startswith('tmdb_'):
            return jsonify({
                "message": "Please sync TMDB movie to database first using /api/movies/tmdb/sync/{id}",
                "requires_sync": True,
                "tmdb_id": movie_id.replace('tmdb_', '')
            }), 400
        
        # Database movie
        movie_id_int = int(movie_id)
        
        existing = UserFavorite.query.filter_by(user_id=user_id, movie_id=movie_id_int).first()
        if existing:
            return jsonify({"message": "Movie already in favorites"}), 400

        favorite = UserFavorite(user_id=user_id, movie_id=movie_id_int)
        db.session.add(favorite)
        db.session.commit()

        return jsonify({"message": "Movie added to favorites"}), 201
    except Exception as e:
        print(f"Error in add_favorite: {e}")
        return jsonify({"message": "Internal server error"}), 500

@movies_bp.route('/favorites/<int:movie_id>', methods=['DELETE'])
@login_required
def remove_favorite(movie_id):
    """
    Remove a movie from the logged-in user's favorites.
    """
    try:
        user_id = session.get('user_id')
        favorite = UserFavorite.query.filter_by(user_id=user_id, movie_id=movie_id).first_or_404()
        db.session.delete(favorite)
        db.session.commit()
        return jsonify({"message": "Movie removed from favorites"}), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# -----------------------------
# Watch Movie Endpoint
# -----------------------------

@movies_bp.route('/movies/<movie_id>/play', methods=['POST'])
@login_required
def play_movie(movie_id):
    """
    Record that a movie has been played by the user and return the video URL.
    Supports both database and TMDB movies.
    """
    try:
        user_id = session.get('user_id')
        movie = None
        
        # Check if it's a TMDB movie
        if isinstance(movie_id, str) and movie_id.startswith('tmdb_'):
            tmdb_id = movie_id.replace('tmdb_', '')
            tmdb_data = fetch_tmdb(f'/movie/{tmdb_id}')
            
            if tmdb_data:
                # For TMDB movies, just return the trailer URL
                video_url = f"https://www.youtube.com/watch?v={tmdb_data.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" if tmdb_data.get('videos', {}).get('results') else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
                
                return jsonify({
                    "video_url": video_url,
                    "title": tmdb_data.get('title'),
                    "message": "TMDB movie started playing",
                    "source": "tmdb"
                }), 200
        
        # Database movie
        try:
            movie_id_int = int(movie_id)
            movie = Movie.query.get_or_404(movie_id_int)
        except (ValueError, TypeError):
            return jsonify({"message": "Movie not found"}), 404
        
        if movie:
            # Record watch history
            watch = WatchHistory(
                user_id=user_id,
                movie_id=movie.id,
                duration_watched=0
            )
            db.session.add(watch)
            db.session.commit()

            return jsonify({
                "video_url": movie.video_url,
                "title": movie.title,
                "message": "Movie started playing",
                "source": "database"
            }), 200

    except Exception as e:
        print(f"Error in play_movie: {e}")
        return jsonify({"message": "Internal server error"}), 500