import ContentCard from "./ContentCard";
import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, AlertCircle, Loader2, Play, ExternalLink, X, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle
} from "@/components/ui/dialog";

export interface Content {
  id: string;
  title: string;
  image: string;
  rating: number;
  year?: string;
  type?: "movie" | "tv" | "anime";
  isNew?: boolean;
  genre?: string;
  duration?: string;
  tmdb_id?: string;
}

interface ContentGridProps {
  title: string;
  apiEndpoint?: string;
  contentType?: "movie" | "tv" | "anime";
  useMockData?: boolean;
}

// Working mock data with confirmed TMDB IDs
const MOCK_DATA: Record<string, Content[]> = {
  movies: [
    {
      id: "603", // The Matrix - Confirmed working
      title: "The Matrix",
      image: "https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
      rating: 8.7,
      year: "1999",
      type: "movie",
      isNew: false,
      genre: "Action, Sci-Fi",
      duration: "2h 16m",
      tmdb_id: "603"
    },
    {
      id: "27205", // Inception - Confirmed working
      title: "Inception",
      image: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
      rating: 8.8,
      year: "2010",
      type: "movie",
      isNew: false,
      genre: "Action, Sci-Fi, Thriller",
      duration: "2h 28m",
      tmdb_id: "27205"
    },
    {
      id: "155", // The Dark Knight
      title: "The Dark Knight",
      image: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
      rating: 9.0,
      year: "2008",
      type: "movie",
      isNew: false,
      genre: "Action, Crime, Drama",
      duration: "2h 32m",
      tmdb_id: "155"
    },
    {
      id: "157336", // Interstellar
      title: "Interstellar",
      image: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
      rating: 8.6,
      year: "2014",
      type: "movie",
      isNew: false,
      genre: "Adventure, Drama, Sci-Fi",
      duration: "2h 49m",
      tmdb_id: "157336"
    }
  ],
  tvshows: [
    {
      id: "1399", // Game of Thrones
      title: "Game of Thrones",
      image: "https://image.tmdb.org/t/p/w500/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg",
      rating: 8.9,
      year: "2011",
      type: "tv",
      isNew: false,
      genre: "Action, Adventure, Drama",
      duration: "57m",
      tmdb_id: "1399"
    },
    {
      id: "66732", // Stranger Things
      title: "Stranger Things",
      image: "https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
      rating: 8.7,
      year: "2016",
      type: "tv",
      isNew: false,
      genre: "Drama, Fantasy, Horror",
      duration: "51m",
      tmdb_id: "66732"
    }
  ],
  anime: [
    {
      id: "37854", // One Piece
      title: "One Piece",
      image: "https://image.tmdb.org/t/p/w500/e3NBGiAifW9Xt8xD5tpARskjccO.jpg",
      rating: 8.7,
      year: "1999",
      type: "anime",
      isNew: false,
      genre: "Action, Adventure, Comedy",
      duration: "24m",
      tmdb_id: "37854"
    }
  ]
};

// Fallback images
const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
];

// VidSrc API configurations
const VIDSRC_APIS = [
  { id: 1, name: "API v1", color: "e01621" },
  { id: 2, name: "API v2", color: "e01621" },
  { id: 3, name: "API v3", color: null },
  { id: 4, name: "API v4", color: null }
];

// Working demo videos
const DEMO_VIDEOS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
];

// Video Player Component
interface VideoPlayerProps {
  streamUrl: string;
  title: string;
  onClose: () => void;
  isDirectVideo?: boolean;
}

const VideoPlayer = ({ streamUrl, title, onClose, isDirectVideo = false }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!videoRef.current || !streamUrl) return;

    const video = videoRef.current;
    
    // Set video source
    video.src = streamUrl;
    video.volume = volume;
    
    // Event listeners
    const handleLoadedData = () => {
      setIsLoading(false);
      // Try to play automatically
      video.play().catch(e => {
        console.log("Auto-play prevented, user interaction required");
      });
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleDurationChange = () => setDuration(video.duration);
    const handleVolumeChange = () => {
      setIsMuted(video.muted);
      setVolume(video.volume);
    };
    const handleError = () => {
      setError("Failed to load video. Please try another source.");
      setIsLoading(false);
    };
    const handleEnded = () => setIsPlaying(false);

    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('volumechange', handleVolumeChange);
    video.addEventListener('error', handleError);
    video.addEventListener('ended', handleEnded);

    // Cleanup
    return () => {
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('volumechange', handleVolumeChange);
      video.removeEventListener('error', handleError);
      video.removeEventListener('ended', handleEnded);
      
      if (video) {
        video.pause();
        video.src = '';
        video.load();
      }
    };
  }, [streamUrl, volume]);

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

      {/* Direct Video Player */}
      <video
        ref={videoRef}
        className="w-full h-full"
        playsInline
        autoPlay
        controls={false}
        preload="auto"
        poster={isDirectVideo ? "https://images.unsplash.com/photo-1534447677768-be436bb09401?ixlib=rb-4.0.3&auto=format&fit=crop&w=1791&q=80" : undefined}
      />

      {/* Custom Controls */}
      {!isLoading && !error && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4">
          {/* Progress Bar */}
          <div className="mb-4">
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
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
                  className="w-24 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                />
              </div>

              <div className="text-white text-sm truncate max-w-[200px]">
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

// Main ContentGrid Component
const ContentGrid = ({ 
  title, 
  apiEndpoint, 
  contentType = "movie",
  useMockData = false
}: ContentGridProps) => {
  const [items, setItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isUsingMockData, setIsUsingMockData] = useState<boolean>(useMockData);
  const [streamingItem, setStreamingItem] = useState<Content | null>(null);
  const [isStreamingDialogOpen, setIsStreamingDialogOpen] = useState(false);
  const [selectedApi, setSelectedApi] = useState<number>(1);
  const [streamingUrl, setStreamingUrl] = useState<string>("");
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const [useDirectVideo, setUseDirectVideo] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch content data
  useEffect(() => {
    const fetchContent = async () => {
      setLoading(true);
      setError(null);
      
      if (useMockData || !apiEndpoint) {
        const mockItems = MOCK_DATA[contentType] || MOCK_DATA.movies;
        setItems(mockItems);
        setIsUsingMockData(true);
        setLoading(false);
        return;
      }

      try {
        const cleanEndpoint = apiEndpoint.startsWith('/') ? apiEndpoint : `/${apiEndpoint}`;
        const endpoint = `http://localhost:5000/api${cleanEndpoint}`;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        const response = await fetch(endpoint, {
          signal: controller.signal,
          headers: { 'Accept': 'application/json' }
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          const data = await response.json();
          
          let formattedItems: Content[] = [];
          
          if (Array.isArray(data)) {
            formattedItems = data.map((item: any, index: number) => ({
              id: item.id?.toString(),
              title: item.title || item.name,
              image: item.poster_path 
                ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                : FALLBACK_IMAGES[index % FALLBACK_IMAGES.length],
              rating: parseFloat(item.vote_average) || (6 + Math.random() * 3),
              year: item.release_date?.split('-')[0],
              type: contentType,
              isNew: Math.random() > 0.7,
              genre: item.genres?.[0]?.name || "Action, Adventure",
              duration: contentType === "anime" ? "24m" : "2h",
              tmdb_id: item.id?.toString()
            }));
          }
          
          setItems(formattedItems.filter(item => item.id && item.title));
          setIsUsingMockData(false);
        } else {
          throw new Error(`API returned ${response.status}`);
        }
        
      } catch (err) {
        console.error("Failed to fetch content:", err);
        const mockItems = MOCK_DATA[contentType] || MOCK_DATA.movies;
        setItems(mockItems);
        setIsUsingMockData(true);
        setError(`Using demo data for ${title}`);
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [apiEndpoint, title, contentType, useMockData]);

  // Generate VidSrc URL
  const generateVidSrcUrl = (item: Content, apiVersion: number = 1): string => {
    const tmdbId = item.tmdb_id || item.id;
    const type = item.type === 'tv' ? 'tv' : 'movie';
    const api = VIDSRC_APIS.find(a => a.id === apiVersion);
    
    if (!api) return DEMO_VIDEOS[0];
    
    let url = `https://vidsrc.wtf/api/${apiVersion}/${type}/?id=${tmdbId}`;
    
    // Add color parameter for v1 and v2
    if (apiVersion === 1 || apiVersion === 2) {
      url += `&color=${api.color || 'e01621'}`;
    }
    
    // Add season and episode for TV shows
    if (type === 'tv') {
      url += `&s=1&e=1`;
    }
    
    return url;
  };

  // Extract direct video URL from VidSrc API response
  const extractVideoUrl = async (apiUrl: string): Promise<string | null> => {
    try {
      console.log("Fetching from VidSrc API:", apiUrl);
      
      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml',
        }
      });
      
      if (!response.ok) {
        console.error("VidSrc API response not ok:", response.status);
        return null;
      }
      
      const html = await response.text();
      
      // Try to find iframe src
      const iframeMatch = html.match(/<iframe[^>]+src="([^"]+)"/i);
      if (iframeMatch && iframeMatch[1]) {
        console.log("Found iframe src:", iframeMatch[1]);
        return iframeMatch[1];
      }
      
      // Try to find video source
      const videoMatch = html.match(/(https?:\/\/[^\s"']+\.(m3u8|mp4|mkv)[^\s"']*)/i);
      if (videoMatch && videoMatch[0]) {
        console.log("Found video URL:", videoMatch[0]);
        return videoMatch[0];
      }
      
      console.log("No video source found in response");
      return null;
      
    } catch (error) {
      console.error("Error extracting video URL:", error);
      return null;
    }
  };

  // Handle streaming
  const handleStreamNow = async (item: Content) => {
    console.log("Starting stream for:", item.title);
    setStreamingItem(item);
    setIsStreamingDialogOpen(true);
    setIsLoadingStream(true);
    setUseDirectVideo(false);
    
    // First try VidSrc APIs
    for (let apiId = 1; apiId <= 4; apiId++) {
      try {
        console.log(`Trying API v${apiId}...`);
        setSelectedApi(apiId);
        
        const apiUrl = generateVidSrcUrl(item, apiId);
        console.log("Generated API URL:", apiUrl);
        
        // Try to extract video URL from API response
        const videoUrl = await extractVideoUrl(apiUrl);
        
        if (videoUrl) {
          console.log(`Success with API v${apiId}! Video URL:`, videoUrl);
          setStreamingUrl(videoUrl);
          setIsLoadingStream(false);
          return;
        }
      } catch (error) {
        console.error(`API v${apiId} failed:`, error);
        continue;
      }
    }
    
    // If all APIs fail, use demo video
    console.log("All APIs failed, using demo video");
    const demoVideo = DEMO_VIDEOS[Math.floor(Math.random() * DEMO_VIDEOS.length)];
    setStreamingUrl(demoVideo);
    setUseDirectVideo(true);
    setIsLoadingStream(false);
  };

  // Try next API
  const tryNextApi = async () => {
    if (!streamingItem) return;
    
    setIsLoadingStream(true);
    const nextApi = selectedApi === 4 ? 1 : selectedApi + 1;
    setSelectedApi(nextApi);
    
    try {
      const apiUrl = generateVidSrcUrl(streamingItem, nextApi);
      const videoUrl = await extractVideoUrl(apiUrl);
      
      if (videoUrl) {
        setStreamingUrl(videoUrl);
        setUseDirectVideo(false);
      } else {
        throw new Error("No video found");
      }
    } catch (error) {
      console.error("Next API failed:", error);
      // Fall back to demo video
      const demoVideo = DEMO_VIDEOS[Math.floor(Math.random() * DEMO_VIDEOS.length)];
      setStreamingUrl(demoVideo);
      setUseDirectVideo(true);
    } finally {
      setIsLoadingStream(false);
    }
  };

  // Use demo video
  const useDemoVideo = () => {
    if (streamingItem) {
      const demoVideo = DEMO_VIDEOS[Math.floor(Math.random() * DEMO_VIDEOS.length)];
      setStreamingUrl(demoVideo);
      setUseDirectVideo(true);
      setIsLoadingStream(false);
    }
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -400, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 400, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <section className="py-6 md:py-8">
        <div className="px-4 md:px-8 lg:px-12">
          <h2 className="text-lg md:text-xl lg:text-2xl font-bold mb-4 text-white">{title}</h2>
          <div className="flex items-center justify-center h-64 bg-gray-900/30 rounded-xl">
            <Loader2 className="h-8 w-8 text-red-600 animate-spin" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="py-6 md:py-8 relative group">
        <div className="px-4 md:px-8 lg:px-12 relative">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-white">
                {title}
              </h2>
              {isUsingMockData && (
                <span className="text-xs text-blue-400 bg-blue-900/30 px-2 py-1 rounded-full">
                  Demo
                </span>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 md:h-10 md:w-10 bg-gray-900/80 border-gray-700 hover:bg-gray-800"
                onClick={scrollLeft}
              >
                <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 md:h-10 md:w-10 bg-gray-900/80 border-gray-700 hover:bg-gray-800"
                onClick={scrollRight}
              >
                <ChevronRight className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
            </div>
          </div>

          <div 
            ref={scrollContainerRef}
            className="flex overflow-x-auto gap-3 md:gap-4 scrollbar-hide scroll-smooth pb-4"
          >
            {items.map((item) => (
              <div
                key={item.id}
                className="flex-shrink-0 w-[140px] xs:w-[160px] sm:w-[180px] md:w-[200px] lg:w-[220px] xl:w-[240px] transition-transform duration-300 hover:scale-[1.02] group relative"
              >
                <ContentCard {...item} />
                
                {/* Watch Now Button Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg">
                  <div className="absolute bottom-3 md:bottom-4 left-1/2 transform -translate-x-1/2 w-full px-3">
                    <Button
                      onClick={() => handleStreamNow(item)}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-2 text-sm"
                    >
                      <Play className="h-3 w-3 md:h-4 md:w-4" />
                      Watch Now
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Streaming Dialog */}
      <Dialog open={isStreamingDialogOpen} onOpenChange={setIsStreamingDialogOpen}>
        <DialogContent className="max-w-full md:max-w-6xl w-full h-[90vh] md:h-[80vh] p-0 bg-black border-gray-800 mx-2 md:mx-auto">
          {streamingItem && (
            <>
              <DialogHeader className="p-3 md:p-4 bg-gray-900/80 border-b border-gray-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="overflow-hidden">
                    <DialogTitle className="text-white text-lg md:text-xl truncate">
                      {streamingItem.title}
                    </DialogTitle>
                    <div className="text-gray-400 text-sm truncate">
                      {streamingItem.year} • {streamingItem.genre} • {streamingItem.duration}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-1">
                      {[1, 2, 3, 4].map((api) => (
                        <Button
                          key={api}
                          variant="ghost"
                          size="sm"
                          className={`text-xs px-2 py-1 min-w-[40px] ${
                            selectedApi === api 
                              ? "bg-red-600 text-white" 
                              : "text-gray-400 hover:text-white"
                          }`}
                          onClick={() => {
                            setSelectedApi(api);
                            const apiUrl = generateVidSrcUrl(streamingItem, api);
                            setStreamingUrl(apiUrl);
                          }}
                        >
                          v{api}
                        </Button>
                      ))}
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={tryNextApi}
                      disabled={isLoadingStream}
                      className="text-gray-400 hover:text-white"
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoadingStream ? 'animate-spin' : ''}`} />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={useDemoVideo}
                      className="text-gray-400 hover:text-white"
                    >
                      Demo
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => window.open(streamingUrl, '_blank')}
                      className="text-gray-400 hover:text-white h-8 w-8"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsStreamingDialogOpen(false)}
                      className="text-gray-400 hover:text-white h-8 w-8"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </DialogHeader>
              
              {/* Video Player */}
              <div className="flex-1 relative">
                {isLoadingStream ? (
                  <div className="absolute inset-0 bg-black flex items-center justify-center">
                    <div className="text-center">
                      <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto mb-4" />
                      <p className="text-white">Loading stream from VidSrc API v{selectedApi}...</p>
                      <p className="text-gray-400 text-sm mt-2">TMDB ID: {streamingItem.tmdb_id || streamingItem.id}</p>
                    </div>
                  </div>
                ) : streamingUrl ? (
                  <div className="w-full h-full">
                    {useDirectVideo || streamingUrl.includes('.mp4') ? (
                      <VideoPlayer
                        streamUrl={streamingUrl}
                        title={streamingItem.title}
                        onClose={() => setIsStreamingDialogOpen(false)}
                        isDirectVideo={useDirectVideo}
                      />
                    ) : (
                      <iframe
                        src={streamingUrl}
                        className="w-full h-full border-0"
                        allowFullScreen
                        allow="autoplay; encrypted-media; picture-in-picture"
                        title={`Streaming ${streamingItem.title}`}
                        sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                      />
                    )}
                  </div>
                ) : null}
              </div>
              
              {/* Info Bar */}
              <div className="p-3 md:p-4 bg-gray-900/50 border-t border-gray-800">
                <div className="text-xs md:text-sm text-gray-400">
                  <p>
                    {useDirectVideo ? (
                      "🎬 Playing demo video (VidSrc API unavailable)"
                    ) : (
                      `💡 Streaming via VidSrc API v${selectedApi} • TMDB ID: ${streamingItem.tmdb_id || streamingItem.id}`
                    )}
                  </p>
                  <p className="text-xs mt-1">
                    Press F for fullscreen • Use demo video if streaming fails
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ContentGrid;