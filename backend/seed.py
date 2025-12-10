import sys
import os
from datetime import datetime, timedelta
import random

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def seed_database():
    """Seed the database with sample data."""
    try:
        from app import create_app
        from models import db, User, Platform, Movie, UserFavorite, WatchHistory
        
        app = create_app('development')
        
        with app.app_context():
            print("\n" + "="*60)
            print("🌱 STARTING DATABASE SEEDING")
            print("="*60)
            
            # Create all tables
            db.create_all()
            print("✅ Database tables created/verified")
            
            # Clear existing data
            print("🗑️  Clearing existing data...")
            tables = [UserFavorite, WatchHistory, Movie, Platform, User]
            for table in tables:
                try:
                    db.session.query(table).delete()
                except Exception as e:
                    print(f"⚠️  Could not clear {table.__name__}: {e}")
                    db.session.rollback()
            db.session.commit()
            
            # Create platforms
            print("📺 Creating platforms...")
            platforms_data = [
                {'name': 'Netflix', 'base_url': 'https://netflix.com', 'api_key': 'netflix_sample_key_123'},
                {'name': 'Amazon Prime', 'base_url': 'https://primevideo.com', 'api_key': 'prime_sample_key_123'},
                {'name': 'Disney+', 'base_url': 'https://disneyplus.com', 'api_key': 'disney_sample_key_123'},
                {'name': 'HBO Max', 'base_url': 'https://hbomax.com', 'api_key': 'hbo_sample_key_123'},
                {'name': 'Hulu', 'base_url': 'https://hulu.com', 'api_key': 'hulu_sample_key_123'}
            ]
            
            platforms = []
            for data in platforms_data:
                platform = Platform(**data)
                db.session.add(platform)
                platforms.append(platform)
            
            db.session.commit()
            print(f"✅ Created {len(platforms)} platforms")
            
            # Create users
            print("👤 Creating users...")
            users_data = [
                {'username': 'john_doe', 'email': 'john@example.com', 'password': 'password123'},
                {'username': 'jane_smith', 'email': 'jane@example.com', 'password': 'password123'},
                {'username': 'movie_lover', 'email': 'movies@example.com', 'password': 'password123'},
                {'username': 'admin', 'email': 'admin@netplus.com', 'password': 'admin123'}
            ]
            
            users = []
            for data in users_data:
                user = User(username=data['username'], email=data['email'])
                user.set_password(data['password'])
                db.session.add(user)
                users.append(user)
            
            db.session.commit()
            print(f"✅ Created {len(users)} users")
            
            # Create movies with actual Unsplash images
            print("🎬 Creating movies...")
            movies_data = [
                # Netflix
                {'title': 'Stranger Things: The Movie', 'description': 'A group of kids uncover supernatural mysteries in their small town.', 'genre': 'Sci-Fi, Horror', 'release_year': 2023, 'duration': 138, 'rating': 8.7, 'poster_url': 'https://images.unsplash.com/photo-1489599809516-9827b6d1cf13?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 'platform_movie_id': 'netflix_001', 'platform_id': platforms[0].id},
                {'title': 'The Crown: Final Chapter', 'description': 'The epic conclusion to the royal family saga.', 'genre': 'Drama, History', 'release_year': 2023, 'duration': 125, 'rating': 8.2, 'poster_url': 'https://images.unsplash.com/photo-1595769812725-4c6564f7139c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', 'platform_movie_id': 'netflix_002', 'platform_id': platforms[0].id},
                {'title': 'Red Notice 2', 'description': 'An Interpol agent tracks the world\'s most wanted art thief.', 'genre': 'Action, Comedy', 'release_year': 2024, 'duration': 118, 'rating': 6.8, 'poster_url': 'https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', 'platform_movie_id': 'netflix_003', 'platform_id': platforms[0].id},
                
                # Amazon Prime
                {'title': 'The Lord of the Rings: The Two Towers', 'description': 'The fellowship continues their quest to destroy the One Ring.', 'genre': 'Fantasy, Adventure', 'release_year': 2002, 'duration': 179, 'rating': 8.8, 'poster_url': 'https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4', 'platform_movie_id': 'prime_001', 'platform_id': platforms[1].id},
                {'title': 'The Boys: Special', 'description': 'Superheroes abuse their powers rather than use them for good.', 'genre': 'Action, Comedy', 'release_year': 2023, 'duration': 145, 'rating': 8.7, 'poster_url': 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4', 'platform_movie_id': 'prime_002', 'platform_id': platforms[1].id},
                {'title': 'Reacher Season 2', 'description': 'Jack Reacher investigates a conspiracy in a small town.', 'genre': 'Action, Crime', 'release_year': 2023, 'duration': 132, 'rating': 8.1, 'poster_url': 'https://images.unsplash.com/photo-1535262412227-85541e910204?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4', 'platform_movie_id': 'prime_003', 'platform_id': platforms[1].id},
                
                # Disney+
                {'title': 'Star Wars: The Force Awakens', 'description': 'New heroes join the fight against the First Order.', 'genre': 'Sci-Fi, Action', 'release_year': 2015, 'duration': 138, 'rating': 7.9, 'poster_url': 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4', 'platform_movie_id': 'disney_001', 'platform_id': platforms[2].id},
                {'title': 'Avengers: Endgame', 'description': 'The Avengers take a final stand against Thanos.', 'genre': 'Action, Adventure', 'release_year': 2019, 'duration': 181, 'rating': 8.4, 'poster_url': 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4', 'platform_movie_id': 'disney_002', 'platform_id': platforms[2].id},
                {'title': 'Frozen III', 'description': 'Elsa and Anna return for another magical adventure.', 'genre': 'Animation, Family', 'release_year': 2024, 'duration': 114, 'rating': 7.8, 'poster_url': 'https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4', 'platform_movie_id': 'disney_003', 'platform_id': platforms[2].id},
                
                # HBO Max
                {'title': 'Game of Thrones: Winter is Here', 'description': 'The final battle for the Iron Throne concludes.', 'genre': 'Fantasy, Drama', 'release_year': 2023, 'duration': 156, 'rating': 9.1, 'poster_url': 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', 'platform_movie_id': 'hbo_001', 'platform_id': platforms[3].id},
                {'title': 'The Last of Us: Beyond', 'description': 'Continuing the journey in a post-apocalyptic world.', 'genre': 'Action, Drama', 'release_year': 2024, 'duration': 142, 'rating': 9.3, 'poster_url': 'https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4', 'platform_movie_id': 'hbo_002', 'platform_id': platforms[3].id},
                {'title': 'Succession: The Movie', 'description': 'The Roy family battles for control of their media empire.', 'genre': 'Drama', 'release_year': 2024, 'duration': 148, 'rating': 8.9, 'poster_url': 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4', 'platform_movie_id': 'hbo_003', 'platform_id': platforms[3].id},
                
                # Hulu
                {'title': "The Handmaid's Tale: Final Chapter", 'description': 'June\'s fight for freedom reaches its climax.', 'genre': 'Drama, Sci-Fi', 'release_year': 2024, 'duration': 135, 'rating': 8.6, 'poster_url': 'https://images.unsplash.com/photo-1542204165-65bf26472b9b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4', 'platform_movie_id': 'hulu_001', 'platform_id': platforms[4].id},
                {'title': 'Only Murders in the Building: The Movie', 'description': 'Three strangers share an obsession with true crime.', 'genre': 'Comedy, Mystery', 'release_year': 2024, 'duration': 122, 'rating': 8.1, 'poster_url': 'https://images.unsplash.com/photo-1542204165-65bf26472b9b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 'platform_movie_id': 'hulu_002', 'platform_id': platforms[4].id},
                {'title': 'The Bear: Special Episode', 'description': 'A young chef from the fine dining world comes home to Chicago.', 'genre': 'Drama, Comedy', 'release_year': 2023, 'duration': 128, 'rating': 8.6, 'poster_url': 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', 'video_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', 'platform_movie_id': 'hulu_003', 'platform_id': platforms[4].id},
            ]
            
            movies = [Movie(**data) for data in movies_data]
            db.session.add_all(movies)
            db.session.commit()
            print(f"✅ Created {len(movies)} movies")
            
            # Create user favorites
            print("❤️  Creating user favorites...")
            favorites_data = [
                {'user_id': users[0].id, 'movie_id': movies[0].id},
                {'user_id': users[0].id, 'movie_id': movies[3].id},
                {'user_id': users[0].id, 'movie_id': movies[6].id},
                {'user_id': users[1].id, 'movie_id': movies[1].id},
                {'user_id': users[1].id, 'movie_id': movies[4].id},
                {'user_id': users[1].id, 'movie_id': movies[7].id},
                {'user_id': users[2].id, 'movie_id': movies[2].id},
                {'user_id': users[2].id, 'movie_id': movies[5].id},
                {'user_id': users[2].id, 'movie_id': movies[8].id},
                {'user_id': users[2].id, 'movie_id': movies[11].id},
                {'user_id': users[2].id, 'movie_id': movies[14].id}
            ]
            
            favorites = [UserFavorite(**fav) for fav in favorites_data]
            db.session.add_all(favorites)
            db.session.commit()
            print(f"✅ Created {len(favorites)} user favorites")
            
            # Create watch history
            print("📊 Creating watch history...")
            watch_history_records = []
            for user in users:
                watched_movies = random.sample(movies, random.randint(3, 8))
                for movie in watched_movies:
                    watch_record = WatchHistory(
                        user_id=user.id,
                        movie_id=movie.id,
                        watched_at=datetime.utcnow() - timedelta(days=random.randint(1, 30)),
                        duration_watched=random.randint(300, 1800)
                    )
                    watch_history_records.append(watch_record)
            
            db.session.add_all(watch_history_records)
            db.session.commit()
            print(f"✅ Created {len(watch_history_records)} watch history records")
            
            # Final summary
            print("\n" + "="*60)
            print("🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY! 🎉")
            print("="*60)
            print(f"📺 Platforms: {Platform.query.count()}")
            print(f"👤 Users: {User.query.count()}")
            print(f"🎬 Movies: {Movie.query.count()}")
            print(f"❤️  Favorites: {UserFavorite.query.count()}")
            print(f"📊 Watch History: {WatchHistory.query.count()}")
            print("\n🔑 SAMPLE CREDENTIALS:")
            print("-"*30)
            print("👤 Username: john_doe")
            print("🔐 Password: password123")
            print("-"*30)
            print("👤 Username: jane_smith")
            print("🔐 Password: password123")
            print("-"*30)
            print("👤 Username: admin")
            print("🔐 Password: admin123")
            print("="*60)
            print("\n💡 To start the server, run: python run.py")
            print("🌐 API will be available at: http://localhost:5000")
            print("="*60)
            
            return True
            
    except Exception as e:
        print(f"\n❌ ERROR: Failed to seed database: {e}")
        print("Stack trace:")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    success = seed_database()
    if success:
        sys.exit(0)
    else:
        sys.exit(1)