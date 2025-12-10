from flask import request, jsonify, current_app
from models import db, Platform, Movie
from . import platforms_bp
import requests
from datetime import datetime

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

def create_tmdb_platform():
    """Create or get the TMDB platform in database."""
    try:
        # Check if TMDB platform already exists
        tmdb_platform = Platform.query.filter_by(name="TMDB").first()
        
        if not tmdb_platform:
            tmdb_platform = Platform(
                name="TMDB",
                base_url="https://www.themoviedb.org",
                api_key=current_app.config.get('TMDB_API_KEY'),
                logo_url="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_square_2-d537fb228cf3ded904ef09b136fe3fec72548ebc1fea3fbbd1ad9e36364db38b.svg",
                color_code="#01B4E4"  # TMDB blue color
            )
            db.session.add(tmdb_platform)
            db.session.commit()
            print("✅ TMDB platform created in database")
        
        return tmdb_platform
    except Exception as e:
        print(f"Error creating TMDB platform: {e}")
        return None

# -----------------------------
# GET ALL PLATFORMS (Including TMDB)
# -----------------------------
@platforms_bp.route('/platforms', methods=['GET'])
def get_platforms():
    """
    Fetch all platforms with basic info and movie counts.
    Includes TMDB platform if API is configured.
    """
    try:
        platforms = Platform.query.all()
        
        # Check if TMDB API is configured and add TMDB platform
        tmdb_api_key = current_app.config.get('TMDB_API_KEY')
        if tmdb_api_key and tmdb_api_key != '72b6e5088ed995dda17f968dfcec416d':
            tmdb_platform = create_tmdb_platform()
            if tmdb_platform and tmdb_platform not in platforms:
                platforms.append(tmdb_platform)
        
        platforms_data = []
        for platform in platforms:
            # For TMDB, get movie count from API or estimate
            if platform.name == "TMDB":
                try:
                    # Get total movies count from TMDB (estimate)
                    data = fetch_tmdb('/movie/popular')
                    if data and 'total_results' in data:
                        movie_count = min(data['total_results'], 10000)  # Limit display
                    else:
                        movie_count = 500000  # Approximate TMDB movie count
                except:
                    movie_count = 500000
            else:
                movie_count = len(platform.movies)
            
            platforms_data.append({
                'id': platform.id,
                'name': platform.name,
                'base_url': platform.base_url,
                'logo_url': getattr(platform, 'logo_url', None),
                'color_code': getattr(platform, 'color_code', '#000000'),
                'movie_count': movie_count,
                'is_tmdb': platform.name == "TMDB",
                'has_api': bool(getattr(platform, 'api_key', False))
            })
        
        return jsonify({
            'platforms': platforms_data,
            'count': len(platforms_data),
            'tmdb_configured': bool(tmdb_api_key)
        }), 200
    except Exception as e:
        print(f"Error in get_platforms: {e}")
        return jsonify({'message': 'Internal server error'}), 500

# -----------------------------
# CREATE A PLATFORM
# -----------------------------
@platforms_bp.route('/platforms', methods=['POST'])
def create_platform():
    """
    Create a new streaming platform.
    Expects JSON: { 
        "name": str, 
        "base_url": str, 
        "api_key": str (optional),
        "logo_url": str (optional),
        "color_code": str (optional)
    }
    """
    try:
        data = request.get_json()
        if not data or 'name' not in data:
            return jsonify({'message': 'Platform name is required'}), 400
        
        # Check if platform already exists
        existing = Platform.query.filter_by(name=data['name']).first()
        if existing:
            return jsonify({'message': f'Platform "{data["name"]}" already exists'}), 400
        
        platform = Platform(
            name=data['name'],
            base_url=data.get('base_url'),
            api_key=data.get('api_key'),
            logo_url=data.get('logo_url'),
            color_code=data.get('color_code', '#000000')
        )
        db.session.add(platform)
        db.session.commit()

        return jsonify({
            'message': 'Platform created successfully',
            'platform': {
                'id': platform.id,
                'name': platform.name,
                'base_url': platform.base_url,
                'logo_url': platform.logo_url,
                'color_code': platform.color_code
            }
        }), 201
    except Exception as e:
        print(f"Error in create_platform: {e}")
        return jsonify({'message': 'Internal server error'}), 500

# -----------------------------
# ADD A MOVIE TO A PLATFORM (With TMDB Support)
# -----------------------------
@platforms_bp.route('/platforms/<int:platform_id>/movies', methods=['POST'])
def add_movie_to_platform(platform_id):
    """
    Add a movie under a specific platform.
    If platform is TMDB, can fetch movie from TMDB API using tmdb_id.
    
    Expects JSON (for regular platforms):
    {
        "title": str,
        "description": str,
        "genre": str,
        "release_year": int,
        "duration": int,
        "rating": float,
        "poster_url": str,
        "video_url": str,
        "platform_movie_id": str
    }
    
    OR for TMDB platform:
    {
        "tmdb_id": int,
        "sync_from_tmdb": true
    }
    """
    try:
        platform = Platform.query.get_or_404(platform_id)
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'Request data is required'}), 400
        
        # Check if platform is TMDB and needs to sync from TMDB API
        if platform.name == "TMDB" and data.get('sync_from_tmdb'):
            tmdb_id = data.get('tmdb_id')
            if not tmdb_id:
                return jsonify({'message': 'tmdb_id is required for TMDB sync'}), 400
            
            # Fetch movie from TMDB API
            tmdb_data = fetch_tmdb(f'/movie/{tmdb_id}')
            if not tmdb_data:
                return jsonify({'message': 'Failed to fetch movie from TMDB'}), 500
            
            # Check if movie already exists by platform_movie_id
            existing_movie = Movie.query.filter_by(
                platform_movie_id=str(tmdb_id),
                platform_id=platform_id
            ).first()
            
            if existing_movie:
                return jsonify({
                    'message': 'Movie already exists in database',
                    'movie_id': existing_movie.id
                }), 200
            
            # Create movie from TMDB data
            movie = Movie(
                title=tmdb_data.get('title', 'Unknown Title'),
                description=tmdb_data.get('overview', 'No description available'),
                genre=', '.join([genre['name'] for genre in tmdb_data.get('genres', [])[:2]]) 
                      if tmdb_data.get('genres') else 'Action, Drama',
                release_year=int(tmdb_data.get('release_date', '').split('-')[0]) 
                           if tmdb_data.get('release_date') else 2024,
                duration=tmdb_data.get('runtime', 120),
                rating=tmdb_data.get('vote_average', 7.0),
                poster_url=f"https://image.tmdb.org/t/p/w500{tmdb_data.get('poster_path')}" 
                          if tmdb_data.get('poster_path') else '',
                backdrop_url=f"https://image.tmdb.org/t/p/original{tmdb_data.get('backdrop_path')}" 
                           if tmdb_data.get('backdrop_path') else '',
                video_url=f"https://www.youtube.com/watch?v={tmdb_data.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" 
                         if tmdb_data.get('videos', {}).get('results') 
                         else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                platform_movie_id=str(tmdb_id),
                platform_id=platform_id,
                content_type='movie',
                director=next((crew['name'] for crew in tmdb_data.get('credits', {}).get('crew', []) 
                             if crew['job'] == 'Director'), 'Unknown') 
                         if tmdb_data.get('credits') else 'Unknown',
                cast=', '.join([cast['name'] for cast in tmdb_data.get('credits', {}).get('cast', [])[:3]]) 
                     if tmdb_data.get('credits') else 'Unknown',
                language=tmdb_data.get('original_language', 'en'),
                is_featured=False,
                is_trending=tmdb_data.get('vote_average', 0) > 7.5
            )
        else:
            # Regular platform movie creation
            if 'title' not in data:
                return jsonify({'message': 'Movie title is required'}), 400
            
            movie = Movie(
                title=data['title'],
                description=data.get('description'),
                genre=data.get('genre'),
                release_year=data.get('release_year'),
                duration=data.get('duration'),
                rating=data.get('rating'),
                poster_url=data.get('poster_url'),
                backdrop_url=data.get('backdrop_url'),
                video_url=data.get('video_url'),
                platform_movie_id=data.get('platform_movie_id'),
                platform_id=platform_id,
                content_type=data.get('content_type', 'movie'),
                director=data.get('director'),
                cast=data.get('cast'),
                language=data.get('language', 'en')
            )
        
        db.session.add(movie)
        db.session.commit()

        return jsonify({
            'message': 'Movie added successfully',
            'movie': {
                'id': movie.id,
                'title': movie.title,
                'platform': platform.name,
                'poster_url': movie.poster_url,
                'source': 'tmdb' if platform.name == "TMDB" and data.get('sync_from_tmdb') else 'manual'
            }
        }), 201
    except Exception as e:
        print(f"Error in add_movie_to_platform: {e}")
        return jsonify({'message': 'Internal server error'}), 500

# -----------------------------
# GET ALL MOVIES UNDER A PLATFORM (With TMDB Integration)
# -----------------------------
@platforms_bp.route('/platforms/<int:platform_id>/movies', methods=['GET'])
def get_platform_movies(platform_id):
    """
    Get paginated movies under a specific platform.
    For TMDB platform, can fetch directly from TMDB API.
    
    Query params: 
        - page (default=1)
        - per_page (default=20)
        - source (db, tmdb, both) - default: db
        - category (popular, trending, top_rated, upcoming) - for TMDB only
    """
    try:
        platform = Platform.query.get_or_404(platform_id)
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        source = request.args.get('source', 'db')  # db, tmdb, or both
        category = request.args.get('category', 'popular')  # for TMDB
        
        movies_list = []
        total = 0
        pages = 0
        
        # Handle TMDB platform
        if platform.name == "TMDB" and source in ['tmdb', 'both']:
            tmdb_endpoint = f'/movie/{category}'
            if category == 'trending':
                tmdb_endpoint = '/trending/movie/week'
            
            tmdb_data = fetch_tmdb(tmdb_endpoint, {'page': page})
            
            if tmdb_data and 'results' in tmdb_data:
                tmdb_movies = tmdb_data['results'][:per_page]
                
                movies_list = [{
                    'id': f"tmdb_{movie.get('id')}",
                    'title': movie.get('title'),
                    'description': movie.get('overview', 'No description available'),
                    'genre': ', '.join([str(g) for g in movie.get('genre_ids', [])[:2]]) if movie.get('genre_ids') else 'Action, Drama',
                    'release_year': movie.get('release_date', '').split('-')[0] if movie.get('release_date') else '2024',
                    'duration': 120,  # Default
                    'rating': movie.get('vote_average', 7.0),
                    'poster_url': f"https://image.tmdb.org/t/p/w500{movie.get('poster_path')}" if movie.get('poster_path') else '',
                    'backdrop_url': f"https://image.tmdb.org/t/p/original{movie.get('backdrop_path')}" if movie.get('backdrop_path') else '',
                    'video_url': f"https://www.youtube.com/watch?v={movie.get('videos', {}).get('results', [{}])[0].get('key', 'dQw4w9WgXcQ')}" if movie.get('videos') else 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    'platform_movie_id': str(movie.get('id')),
                    'source': 'tmdb'
                } for movie in tmdb_movies]
                
                total = tmdb_data.get('total_results', len(tmdb_movies))
                pages = tmdb_data.get('total_pages', 1)
        
        # Handle database movies (if source is 'db' or 'both' and no TMDB results)
        if (source in ['db', 'both']) and (not movies_list or source == 'both'):
            movies_paginated = Movie.query.filter_by(platform_id=platform_id).paginate(
                page=page,
                per_page=per_page,
                error_out=False
            )
            
            if movies_paginated.items:
                db_movies = [
                    {
                        'id': movie.id,
                        'title': movie.title,
                        'description': movie.description,
                        'genre': movie.genre,
                        'release_year': movie.release_year,
                        'duration': movie.duration,
                        'rating': movie.rating,
                        'poster_url': movie.poster_url,
                        'backdrop_url': getattr(movie, 'backdrop_url', movie.poster_url),
                        'video_url': movie.video_url,
                        'platform_movie_id': movie.platform_movie_id,
                        'content_type': getattr(movie, 'content_type', 'movie'),
                        'director': getattr(movie, 'director', 'Unknown'),
                        'cast': getattr(movie, 'cast', 'Unknown'),
                        'source': 'database'
                    }
                    for movie in movies_paginated.items
                ]
                
                if source == 'both' and movies_list:
                    # Merge TMDB and database results
                    movies_list.extend(db_movies)
                elif not movies_list:
                    movies_list = db_movies
                    total = movies_paginated.total
                    pages = movies_paginated.pages
        
        return jsonify({
            'platform': {
                'id': platform.id,
                'name': platform.name,
                'is_tmdb': platform.name == "TMDB"
            },
            'movies': movies_list,
            'total': total,
            'pages': pages,
            'current_page': page,
            'source': source,
            'category': category if platform.name == "TMDB" else None
        }), 200
    except Exception as e:
        print(f"Error in get_platform_movies: {e}")
        return jsonify({'message': 'Internal server error'}), 500

# -----------------------------
# TMDB SPECIFIC ENDPOINTS
# -----------------------------

@platforms_bp.route('/tmdb/discover', methods=['GET'])
def discover_tmdb_movies():
    """
    Discover movies from TMDB with filters.
    
    Query params:
        - genre: Comma-separated genre IDs
        - year: Release year
        - sort_by: popularity.desc, vote_average.desc, etc.
        - page: Page number
        - with_keywords: Comma-separated keyword IDs
    """
    try:
        params = {}
        
        # Collect all possible filter parameters
        if request.args.get('genre'):
            params['with_genres'] = request.args.get('genre')
        if request.args.get('year'):
            params['primary_release_year'] = request.args.get('year')
        if request.args.get('sort_by'):
            params['sort_by'] = request.args.get('sort_by')
        if request.args.get('with_keywords'):
            params['with_keywords'] = request.args.get('with_keywords')
        
        page = request.args.get('page', 1, type=int)
        params['page'] = page
        
        data = fetch_tmdb('/discover/movie', params)
        
        if data:
            return jsonify({
                'source': 'tmdb',
                'total_results': data.get('total_results', 0),
                'total_pages': data.get('total_pages', 0),
                'page': data.get('page', 1),
                'results': data.get('results', [])
            }), 200
        
        return jsonify({'message': 'Failed to fetch from TMDB'}), 500
    except Exception as e:
        print(f"Error in discover_tmdb_movies: {e}")
        return jsonify({'message': 'Internal server error'}), 500

@platforms_bp.route('/tmdb/genres', methods=['GET'])
def get_tmdb_genres():
    """Get all movie genres from TMDB."""
    try:
        data = fetch_tmdb('/genre/movie/list')
        
        if data and 'genres' in data:
            return jsonify({
                'genres': data['genres']
            }), 200
        
        # Fallback to common genres
        return jsonify({
            'genres': [
                {"id": 28, "name": "Action"},
                {"id": 12, "name": "Adventure"},
                {"id": 16, "name": "Animation"},
                {"id": 35, "name": "Comedy"},
                {"id": 18, "name": "Drama"},
                {"id": 10751, "name": "Family"},
                {"id": 14, "name": "Fantasy"},
                {"id": 27, "name": "Horror"},
                {"id": 878, "name": "Science Fiction"},
                {"id": 53, "name": "Thriller"}
            ]
        }), 200
    except Exception as e:
        print(f"Error in get_tmdb_genres: {e}")
        return jsonify({'message': 'Internal server error'}), 500

@platforms_bp.route('/tmdb/now-playing', methods=['GET'])
def get_tmdb_now_playing():
    """Get currently playing movies from TMDB."""
    try:
        page = request.args.get('page', 1, type=int)
        data = fetch_tmdb('/movie/now_playing', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        return jsonify({'message': 'Failed to fetch from TMDB'}), 500
    except Exception as e:
        print(f"Error in get_tmdb_now_playing: {e}")
        return jsonify({'message': 'Internal server error'}), 500

@platforms_bp.route('/tmdb/upcoming', methods=['GET'])
def get_tmdb_upcoming():
    """Get upcoming movies from TMDB."""
    try:
        page = request.args.get('page', 1, type=int)
        data = fetch_tmdb('/movie/upcoming', {'page': page})
        
        if data:
            return jsonify(data), 200
        
        return jsonify({'message': 'Failed to fetch from TMDB'}), 500
    except Exception as e:
        print(f"Error in get_tmdb_upcoming: {e}")
        return jsonify({'message': 'Internal server error'}), 500