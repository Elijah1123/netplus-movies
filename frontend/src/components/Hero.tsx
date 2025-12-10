import { Play, Info, Volume2, VolumeX, Loader2, Star, ExternalLink, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import netPulseLogo from "@/assets/net-pulse-logo.png";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface FeaturedContent {
  id: string;
  title: string;
  description: string;
  year: string;
  genre: string;
  image: string;
  is_new?: boolean;
  rating?: number;
  duration?: string;
  type?: string;
  tmdb_id?: string;
}

// Mock data for fallback in case API fails
const MOCK_FEATURED = [
  {
    id: "533535",
    title: "The Last Frontier",
    description: "In a dystopian future, a group of rebels must fight against an oppressive AI regime to reclaim humanity's freedom.",
    year: "2024",
    genre: "Sci-Fi, Action",
    image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80",
    is_new: true,
    rating: 8.7,
    duration: "2h 28m",
    type: "movie",
    tmdb_id: "533535"
  },
  {
    id: "603",
    title: "The Matrix",
    description: "A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.",
    year: "1999",
    genre: "Action, Sci-Fi",
    image: "https://images.unsplash.com/photo-1635805737707-575885ab0820?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80",
    is_new: false,
    rating: 8.7,
    duration: "2h 16m",
    type: "movie",
    tmdb_id: "603"
  },
  {
    id: "1399",
    title: "Game of Thrones",
    description: "Nine noble families fight for control over the lands of Westeros, while an ancient enemy returns after being dormant for millennia.",
    year: "2011",
    genre: "Action, Adventure, Drama",
    image: "https://images.unsplash.com/photo-1535262412227-85541e910204?ixlib=rb-4.0.3&auto=format&fit=crop&w=1790&q=80",
    is_new: false,
    rating: 9.2,
    duration: "57m",
    type: "tv",
    tmdb_id: "1399"
  }
];

// Fallback images in case of broken URLs
const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80",
  "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1790&q=80",
  "https://images.unsplash.com/photo-1535262412227-85541e910204?ixlib=rb-4.0.3&auto=format&fit=crop&w=1790&q=80"
];

// VidSrc API endpoints
const VIDSRC_API_ENDPOINTS = [
  {
    name: "VidSrc API v4",
    getUrl: (tmdbId: string, type: string = 'movie') => 
      type === 'tv' 
        ? `https://vidsrc.wtf/api/v4/tv/?id=${tmdbId}&s=1&e=1`
        : `https://vidsrc.wtf/api/v4/movie/?id=${tmdbId}`,
  },
  {
    name: "VidSrc API v3",
    getUrl: (tmdbId: string, type: string = 'movie') => 
      type === 'tv'
        ? `https://vidsrc.wtf/api/v3/tv/?id=${tmdbId}&s=1&e=1`
        : `https://vidsrc.wtf/api/v3/movie/?id=${tmdbId}`,
  },
  {
    name: "VidSrc API v2",
    getUrl: (tmdbId: string, type: string = 'movie') => 
      type === 'tv'
        ? `https://vidsrc.wtf/api/v2/tv/?id=${tmdbId}&s=1&e=1&color=e01621`
        : `https://vidsrc.wtf/api/v2/movie/?id=${tmdbId}&color=e01621`,
  },
  {
    name: "VidSrc API v1",
    getUrl: (tmdbId: string, type: string = 'movie') => 
      type === 'tv'
        ? `https://vidsrc.wtf/api/1/tv/?id=${tmdbId}&s=1&e=1&color=e01621`
        : `https://vidsrc.wtf/api/1/movie/?id=${tmdbId}&color=e01621`,
  }
];

// Direct video sources for demo
const DIRECT_VIDEO_SOURCES = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
];

// Video Player Component
interface VideoPlayerProps {
  streamUrl: string;
  title: string;
  onClose: () => void;
}

const VideoPlayer = ({ streamUrl, title, onClose }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hls, setHls] = useState<any>(null);

  // Initialize video
  useEffect(() => {
    if (!videoRef.current || !streamUrl) return;

    const video = videoRef.current;
    let hlsInstance: any = null;

    const initializePlayer = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Check if it's an HLS stream (.m3u8)
        if (streamUrl.includes('.m3u8')) {
          // Dynamically import HLS.js
          const HlsModule = await import('hls.js');
          const Hls = HlsModule.default;

          if (Hls.isSupported()) {
            hlsInstance = new Hls({
              enableWorker: true,
              lowLatencyMode: true,
              backBufferLength: 90,
              debug: false,
            });

            hlsInstance.loadSource(streamUrl);
            hlsInstance.attachMedia(video);

            hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
              setIsLoading(false);
              video.play().catch(e => {
                console.log("Auto-play prevented, waiting for user interaction");
                // Show play button overlay
              });
            });

            hlsInstance.on(Hls.Events.ERROR, (event: any, data: any) => {
              if (data.fatal) {
                switch (data.type) {
                  case Hls.ErrorTypes.NETWORK_ERROR:
                    console.log("Network error, retrying...");
                    hlsInstance.startLoad();
                    break;
                  case Hls.ErrorTypes.MEDIA_ERROR:
                    console.log("Media error, recovering...");
                    hlsInstance.recoverMediaError();
                    break;
                  default:
                    setError("Failed to load video stream");
                    hlsInstance.destroy();
                    break;
                }
              }
            });

            setHls(hlsInstance);
          } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
            // Safari native HLS support
            video.src = streamUrl;
            video.addEventListener('loadedmetadata', () => {
              setIsLoading(false);
              video.play().catch(console.error);
            });
          } else {
            setError("Your browser doesn't support HLS streaming");
            setIsLoading(false);
          }
        } else {
          // Direct MP4 or other formats
          video.src = streamUrl;
          video.addEventListener('loadeddata', () => {
            setIsLoading(false);
            video.play().catch(e => {
              console.log("Auto-play prevented:", e);
            });
          });
        }

        // Event listeners
        video.addEventListener('play', () => setIsPlaying(true));
        video.addEventListener('pause', () => setIsPlaying(false));
        video.addEventListener('timeupdate', () => {
          setCurrentTime(video.currentTime);
        });

        video.addEventListener('durationchange', () => {
          setDuration(video.duration || 0);
        });

        video.addEventListener('volumechange', () => {
          setIsMuted(video.muted);
          setVolume(video.volume);
        });

        video.addEventListener('error', (e) => {
          console.error('Video error:', e);
          setError(`Failed to play video: ${video.error?.message || 'Unknown error'}`);
          setIsLoading(false);
        });

      } catch (err) {
        console.error('Player initialization error:', err);
        setError("Failed to initialize video player");
        setIsLoading(false);
      }
    };

    initializePlayer();

    // Cleanup
    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      video.pause();
      video.src = '';
      video.load();
    };
  }, [streamUrl]);

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(e => {
        console.log("Play failed:", e);
        setError("Playback failed. Please try again.");
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const time = parseFloat(e.target.value);
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const vol = parseFloat(e.target.value);
    videoRef.current.volume = vol;
    setVolume(vol);
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const toggleFullscreen = () => {
    const container = document.querySelector('.video-player-container');
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.log(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="video-player-container relative w-full h-full bg-black">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-50">
          <div className="text-center">
            <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto mb-4" />
            <p className="text-white">Loading video stream...</p>
            <p className="text-gray-400 text-sm mt-2">This may take a few moments</p>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && !isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-50">
          <div className="text-center max-w-md p-6 bg-gray-900/90 rounded-lg">
            <p className="text-red-400 mb-4">{error}</p>
            <div className="flex gap-3">
              <Button
                onClick={() => window.location.reload()}
                className="bg-red-600 hover:bg-red-700 flex-1"
              >
                Try Again
              </Button>
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full"
        playsInline
        autoPlay
        controls={false}
        preload="auto"
        poster="https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80"
      />

      {/* Custom Controls */}
      {!isLoading && !error && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4 transition-opacity duration-300 hover:opacity-100 opacity-0 hover:opacity-100">
          {/* Progress Bar */}
          <div className="mb-4">
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
            />
            <div className="flex justify-between text-sm text-gray-400 mt-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePlayPause}
                className="text-white hover:bg-white/20"
              >
                {isPlaying ? (
                  <div className="h-8 w-8 bg-white/20 rounded-full flex items-center justify-center">
                    <div className="h-3 w-1 bg-white mx-0.5" />
                    <div className="h-3 w-1 bg-white mx-0.5" />
                  </div>
                ) : (
                  <Play className="h-8 w-8 fill-white" />
                )}
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleMute}
                  className="text-white hover:bg-white/20"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </Button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={handleVolumeChange}
                  className="w-24 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                />
              </div>

              <div className="text-white text-sm max-w-xs truncate">
                {title}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                className="text-white hover:bg-white/20"
              >
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Main Hero Component
const Hero = () => {
  const [featuredContent, setFeaturedContent] = useState<FeaturedContent[]>([]);
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true, 
    duration: 50,
    startIndex: 0,
    skipSnaps: false
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [isStreamingDialogOpen, setIsStreamingDialogOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<FeaturedContent | null>(null);
  const [streamingUrl, setStreamingUrl] = useState("");
  const [currentProviderIndex, setCurrentProviderIndex] = useState(0);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const navigate = useNavigate();
  const autoplayRef = useRef<NodeJS.Timeout>();

  // Fetch featured content from backend with fallback
  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        setLoading(true);
        setError(null);

        // Try multiple endpoints with fallback
        const endpoints = [
          "http://localhost:5000/api/featured",
          "http://127.0.0.1:5000/api/featured"
        ];

        let success = false;
        
        for (const endpoint of endpoints) {
          try {
            console.log(`📡 Fetching from: ${endpoint}`);
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);
            
            const response = await fetch(endpoint, {
              signal: controller.signal,
              headers: {
                'Accept': 'application/json',
              }
            });
            
            clearTimeout(timeoutId);
            
            if (response.ok) {
              const data = await response.json();
              console.log('✅ API Response received:', data);
              
              let mappedData: FeaturedContent[];
              
              if (Array.isArray(data)) {
                // Handle actual API response
                mappedData = data.map((item: any, index: number) => {
                  let imageUrl = item.image || item.poster_url || item.backdrop_url || item.poster_path;
                  
                  if (imageUrl && imageUrl.startsWith('/')) {
                    imageUrl = `https://image.tmdb.org/t/p/original${imageUrl}`;
                  }
                  
                  if (!imageUrl) {
                    imageUrl = FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
                  }
                  
                  return {
                    id: item.id?.toString() || `fallback-${index}`,
                    title: item.title || item.name || `Featured ${index + 1}`,
                    description: item.description || item.overview || "No description available",
                    year: item.release_year?.toString() || 
                          item.year || 
                          item.release_date?.split('-')[0] || 
                          "2024",
                    genre: item.genre || item.genres?.[0] || "Action, Adventure",
                    image: imageUrl,
                    is_new: item.is_new || item.isNew || Math.random() > 0.5,
                    rating: item.rating || item.vote_average || (8 + Math.random() * 2),
                    duration: item.duration || item.formatted_duration || `${Math.floor(120 + Math.random() * 40)}m`,
                    type: item.type || item.content_type || "movie",
                    tmdb_id: item.tmdb_id || item.id?.toString()
                  };
                });
                
                console.log(`✅ Mapped ${mappedData.length} featured items`);
                setFeaturedContent(mappedData);
                success = true;
                break;
              } else {
                console.log('⚠️ API response is not an array:', data);
                continue;
              }
            } else {
              console.log(`❌ ${endpoint} returned status: ${response.status}`);
              continue;
            }
          } catch (err: any) {
            if (err.name === 'AbortError') {
              console.log(`⏱️ Timeout fetching from ${endpoint}`);
            } else {
              console.log(`❌ Failed to fetch from ${endpoint}:`, err.message);
            }
            continue;
          }
        }
        
        if (!success) {
          console.log('🔄 Using mock data as fallback');
          setFeaturedContent(MOCK_FEATURED);
          setError('Demo mode: Using sample featured content');
        }
        
      } catch (err: any) {
        console.error('❌ Fetch error:', err);
        setError(err.message || "Failed to load featured content");
        setFeaturedContent(MOCK_FEATURED);
      } finally {
        setLoading(false);
      }
    };

    fetchFeatured();
  }, []);

  const scrollTo = useCallback(
    (index: number) => {
      if (emblaApi) {
        emblaApi.scrollTo(index);
      }
    },
    [emblaApi]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi || !featuredContent.length) return;
    
    onSelect();
    emblaApi.on("select", onSelect);
    
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
    }
    
    if (featuredContent.length > 1) {
      autoplayRef.current = setInterval(() => {
        emblaApi.scrollNext();
      }, 8000);
    }

    return () => {
      if (autoplayRef.current) {
        clearInterval(autoplayRef.current);
      }
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect, featuredContent]);

  const handleImageError = (id: string) => {
    setImageErrors(prev => ({
      ...prev,
      [id]: true
    }));
  };

  // Fetch actual video stream URL from VidSrc API
  const fetchStreamUrl = async (tmdbId: string, type: string = 'movie', providerIndex: number): Promise<string | null> => {
    try {
      const provider = VIDSRC_API_ENDPOINTS[providerIndex];
      const apiUrl = provider.getUrl(tmdbId, type);
      
      console.log(`🔍 Fetching from ${provider.name}: ${apiUrl}`);
      
      // First, fetch the API endpoint which returns HTML with iframe
      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml',
        }
      });
      
      if (!response.ok) {
        console.log(`❌ ${provider.name} returned ${response.status}`);
        return null;
      }
      
      const html = await response.text();
      
      // Parse HTML to find the iframe src
      const iframeRegex = /<iframe[^>]+src="([^"]+)"/i;
      const match = html.match(iframeRegex);
      
      if (match && match[1]) {
        const iframeSrc = match[1];
        console.log(`✅ Found iframe src: ${iframeSrc}`);
        
        // Now fetch the iframe content to get the actual video source
        const iframeResponse = await fetch(iframeSrc, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://vidsrc.wtf/',
          }
        });
        
        if (!iframeResponse.ok) {
          console.log(`❌ Iframe fetch failed: ${iframeResponse.status}`);
          return null;
        }
        
        const iframeHtml = await iframeResponse.text();
        
        // Look for video sources in the iframe
        const videoRegex = /(https?:\/\/[^\s"']+\.(m3u8|mp4|mkv|webm)[^\s"']*)/gi;
        const videoMatches = iframeHtml.match(videoRegex);
        
        if (videoMatches && videoMatches.length > 0) {
          const videoUrl = videoMatches[0];
          console.log(`🎬 Found video URL: ${videoUrl}`);
          return videoUrl;
        }
        
        // Try alternative patterns
        const sourceRegex = /source[^>]+src="([^"]+)"/gi;
        const sourceMatches = iframeHtml.match(sourceRegex);
        
        if (sourceMatches) {
          for (const source of sourceMatches) {
            const srcMatch = source.match(/src="([^"]+)"/);
            if (srcMatch && srcMatch[1]) {
              console.log(`🎬 Found source URL: ${srcMatch[1]}`);
              return srcMatch[1];
            }
          }
        }
      }
      
      console.log(`❌ No video source found in ${provider.name}`);
      return null;
      
    } catch (err) {
      console.error(`❌ Error fetching from ${VIDSRC_API_ENDPOINTS[providerIndex].name}:`, err);
      return null;
    }
  };

  const handlePlay = async (content: FeaturedContent) => {
    console.log(`▶️ Playing: ${content.title}`);
    
    setSelectedContent(content);
    setIsStreamingDialogOpen(true);
    setIsLoadingStream(true);
    
    const tmdbId = content.tmdb_id || content.id;
    const type = content.type || 'movie';
    
    // Try each provider until we find a working stream
    for (let i = 0; i < VIDSRC_API_ENDPOINTS.length; i++) {
      console.log(`🔄 Trying ${VIDSRC_API_ENDPOINTS[i].name}...`);
      setCurrentProviderIndex(i);
      
      const streamUrl = await fetchStreamUrl(tmdbId, type, i);
      
      if (streamUrl) {
        console.log(`✅ Success! Using stream from ${VIDSRC_API_ENDPOINTS[i].name}`);
        setStreamingUrl(streamUrl);
        setIsLoadingStream(false);
        return;
      }
    }
    
    // If all providers fail, use a demo video
    console.log('🎬 Falling back to demo video');
    const randomSource = DIRECT_VIDEO_SOURCES[Math.floor(Math.random() * DIRECT_VIDEO_SOURCES.length)];
    setStreamingUrl(randomSource);
    setIsLoadingStream(false);
  };

  const switchToNextProvider = async () => {
    if (!selectedContent) return;
    
    setIsLoadingStream(true);
    const tmdbId = selectedContent.tmdb_id || selectedContent.id;
    const type = selectedContent.type || 'movie';
    
    // Try next provider
    const nextIndex = (currentProviderIndex + 1) % VIDSRC_API_ENDPOINTS.length;
    setCurrentProviderIndex(nextIndex);
    
    const streamUrl = await fetchStreamUrl(tmdbId, type, nextIndex);
    
    if (streamUrl) {
      setStreamingUrl(streamUrl);
      setIsLoadingStream(false);
    } else {
      // If next provider fails, use demo video
      const randomSource = DIRECT_VIDEO_SOURCES[Math.floor(Math.random() * DIRECT_VIDEO_SOURCES.length)];
      setStreamingUrl(randomSource);
      setIsLoadingStream(false);
    }
  };

  const useDirectVideo = () => {
    const randomSource = DIRECT_VIDEO_SOURCES[Math.floor(Math.random() * DIRECT_VIDEO_SOURCES.length)];
    setStreamingUrl(randomSource);
    setIsLoadingStream(false);
  };

  const handleMoreInfo = (content: FeaturedContent) => {
    console.log(`ℹ️ More info: ${content.title}`);
    const tmdbId = content.tmdb_id || content.id;
    navigate(`/details/${content.type || 'movie'}/${tmdbId}`);
  };

  const handleOpenFullPage = () => {
    if (selectedContent) {
      const tmdbId = selectedContent.tmdb_id || selectedContent.id;
      navigate(`/watch/${selectedContent.type || 'movie'}/${tmdbId}`, {
        state: {
          content: selectedContent,
          streamUrl: streamingUrl
        }
      });
    }
  };

  // Loading state
  if (loading) {
    return (
      <section className="relative h-[80vh] min-h-[600px] w-full overflow-hidden bg-gradient-to-br from-gray-900 to-black">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="relative">
              <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto" />
              <div className="absolute inset-0 bg-gradient-to-r from-red-600/20 to-transparent blur-xl" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white mb-2">Loading Featured Content</h2>
              <p className="text-gray-400 text-sm">Fetching the latest movies and shows...</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Empty state
  if (!featuredContent.length && !loading) {
    return (
      <section className="relative h-[80vh] min-h-[600px] w-full overflow-hidden bg-gradient-to-br from-gray-900 to-black">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center max-w-md p-8 bg-black/40 backdrop-blur-sm rounded-xl border border-gray-800">
            <div className="text-red-600 text-6xl mb-4">🎬</div>
            <h2 className="text-2xl font-bold text-white mb-2">No Featured Content</h2>
            <p className="text-gray-400 mb-6">We couldn't load any featured content at the moment.</p>
            <div className="flex gap-4">
              <Button 
                onClick={() => window.location.reload()} 
                className="bg-red-600 hover:bg-red-700 text-white flex-1"
              >
                Try Again
              </Button>
              <Button 
                onClick={() => setFeaturedContent(MOCK_FEATURED)}
                variant="outline"
                className="flex-1"
              >
                Use Demo Content
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="relative h-[80vh] min-h-[600px] w-full overflow-hidden">
        {/* Error Alert */}
        {error && error.includes('Failed') && (
          <div className="absolute top-4 left-4 right-4 z-50">
            <Alert className="bg-red-500/10 border-red-500/30 backdrop-blur-sm">
              <AlertDescription className="text-red-200 text-sm">
                ⚠️ {error}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Demo Mode Alert */}
        {error && error.includes('Demo mode') && (
          <div className="absolute top-4 left-4 right-4 z-50">
            <Alert className="bg-blue-500/10 border-blue-500/30 backdrop-blur-sm">
              <AlertDescription className="text-blue-200 text-sm">
                💡 {error}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Carousel */}
        <div className="embla h-full" ref={emblaRef}>
          <div className="embla__container flex h-full">
            {featuredContent.map((content, index) => (
              <div key={content.id} className="embla__slide flex-[0_0_100%] relative">
                {/* Background Image */}
                <div className="absolute inset-0">
                  <div className="absolute inset-0 bg-black/40 z-10" />
                  <img
                    src={imageErrors[content.id] ? FALLBACK_IMAGES[index % FALLBACK_IMAGES.length] : content.image}
                    alt={content.title}
                    className="w-full h-full object-cover object-center scale-105"
                    onError={() => handleImageError(content.id)}
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                  {/* Gradient Overlays */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent z-20" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-20" />
                </div>

                {/* Logo */}
                <div className="absolute top-4 sm:top-6 md:top-8 right-4 sm:right-6 md:right-8 z-30">
                  <img
                    src={netPulseLogo}
                    alt="Net Pulse"
                    className="h-16 sm:h-20 md:h-24 lg:h-28 w-auto opacity-90 drop-shadow-2xl animate-pulse-slow"
                  />
                </div>

                {/* Content */}
                <div className="relative px-4 sm:px-6 md:px-8 lg:px-12 h-full flex items-center z-30">
                  <div className="max-w-xl lg:max-w-2xl space-y-4 sm:space-y-5 md:space-y-6">
                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight text-white drop-shadow-2xl animate-fade-in">
                      {content.title}
                    </h1>

                    <div className="flex items-center gap-2 sm:gap-3 text-sm flex-wrap">
                      {content.is_new && (
                        <span className="px-2 py-1 bg-red-600 text-white rounded font-bold text-xs animate-pulse">
                          NEW
                        </span>
                      )}
                      {content.rating && (
                        <div className="flex items-center gap-1 text-yellow-400 font-semibold bg-black/40 px-2 py-1 rounded">
                          <Star className="h-3 w-3 sm:h-4 sm:w-4 fill-current" />
                          <span className="text-sm">{content.rating.toFixed(1)}</span>
                        </div>
                      )}
                      <span className="text-white/90 font-medium">{content.year}</span>
                      <span className="text-white/40">•</span>
                      <span className="text-white/90 max-w-[200px] truncate" title={content.genre}>
                        {content.genre}
                      </span>
                      {content.duration && (
                        <>
                          <span className="text-white/40">•</span>
                          <span className="text-white/90">{content.duration}</span>
                        </>
                      )}
                      <span className="px-2 py-0.5 border border-white/40 text-white/90 text-xs rounded bg-black/30">
                        16+
                      </span>
                      <span className="px-2 py-0.5 bg-green-900/30 text-green-400 text-xs rounded border border-green-700">
                        HD
                      </span>
                    </div>

                    <p className="text-sm text-white/80 font-medium">
                      Watch in Hindi, Tamil, Telugu, Malayalam, Kannada, English
                    </p>

                    <p className="text-sm sm:text-base md:text-lg text-white/90 max-w-xl leading-relaxed line-clamp-2 sm:line-clamp-3 md:line-clamp-4">
                      {content.description}
                    </p>

                    <div className="flex flex-wrap gap-3 sm:gap-4 pt-4">
                      <Button 
                        size="lg" 
                        className="bg-white hover:bg-gray-100 text-black font-bold gap-2 px-5 sm:px-6 text-sm sm:text-base h-11 sm:h-12 rounded hover:scale-105 transition-all duration-200 shadow-lg"
                        onClick={() => handlePlay(content)}
                      >
                        <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
                        <span>Play Now</span>
                      </Button>
                      <Button
                        size="lg"
                        className="gap-2 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md px-5 sm:px-6 text-sm sm:text-base h-11 sm:h-12 rounded border border-white/30 hover:border-white/50 transition-all duration-200"
                        onClick={() => handleMoreInfo(content)}
                      >
                        <Info className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span>More Info</span>
                      </Button>
                      
                      {/* Mute/Unmute Button */}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full border border-white/30 bg-white/10 backdrop-blur-md hover:bg-white/20 h-11 w-11 sm:h-12 sm:w-12"
                        onClick={() => setMuted(!muted)}
                        title={muted ? "Unmute" : "Mute"}
                      >
                        {muted ? (
                          <VolumeX className="h-5 w-5 text-white" />
                        ) : (
                          <Volume2 className="h-5 w-5 text-white" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Carousel Indicators */}
        {featuredContent.length > 1 && (
          <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 right-4 sm:right-6 md:right-8 flex gap-1.5 sm:gap-2 z-30">
            {featuredContent.map((_, index) => (
              <button
                key={index}
                className={`h-1 transition-all duration-300 rounded-full ${
                  index === selectedIndex
                    ? "w-6 sm:w-8 bg-white"
                    : "w-2 sm:w-3 bg-white/30 hover:bg-white/50"
                }`}
                onClick={() => scrollTo(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === selectedIndex}
              />
            ))}
          </div>
        )}

        {/* Gradient Overlay at Bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none z-20" />
      </section>

      {/* Streaming Dialog */}
      <Dialog open={isStreamingDialogOpen} onOpenChange={setIsStreamingDialogOpen}>
        <DialogContent className="max-w-6xl w-full h-[80vh] p-0 bg-black border-gray-800 overflow-hidden">
          <DialogHeader className="p-4 bg-gray-900/80 border-b border-gray-800 flex flex-row items-center justify-between">
            <div>
              <DialogTitle className="text-white text-xl">
                {selectedContent?.title}
              </DialogTitle>
              <div className="text-gray-400 text-sm">
                {selectedContent?.year} • {selectedContent?.genre} • {selectedContent?.duration}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="text-xs text-gray-400 mr-2">
                Source: {VIDSRC_API_ENDPOINTS[currentProviderIndex]?.name || "Demo Video"}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={switchToNextProvider}
                className="text-gray-400 hover:text-white"
                disabled={isLoadingStream}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingStream ? 'animate-spin' : ''}`} />
                Switch Source
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={useDirectVideo}
                className="text-gray-400 hover:text-white"
              >
                Use Demo Video
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenFullPage}
                className="text-gray-400 hover:text-white"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Full Page
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsStreamingDialogOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          
          {/* Video Player */}
          <div className="flex-1 relative">
            {isLoadingStream ? (
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto mb-4" />
                  <p className="text-white">Fetching video stream...</p>
                  <p className="text-gray-400 text-sm mt-2">
                    Trying {VIDSRC_API_ENDPOINTS[currentProviderIndex]?.name}
                  </p>
                </div>
              </div>
            ) : streamingUrl && selectedContent ? (
              <VideoPlayer
                streamUrl={streamingUrl}
                title={selectedContent.title}
                onClose={() => setIsStreamingDialogOpen(false)}
              />
            ) : (
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto mb-4" />
                  <p className="text-white">Preparing video stream...</p>
                </div>
              </div>
            )}
          </div>
          
          {/* Info Bar */}
          <div className="p-4 bg-gray-900/50 border-t border-gray-800">
            <div className="text-sm text-gray-400">
              <p>💡 Powered by VidSrc API • Press F for fullscreen • Space to play/pause • M to mute</p>
              {selectedContent?.tmdb_id && (
                <p className="text-xs mt-1">TMDB ID: {selectedContent.tmdb_id} • Color: #e01621</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Hero;