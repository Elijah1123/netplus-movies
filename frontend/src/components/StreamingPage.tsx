// src/components/StreamingPage.tsx - Enhanced version
import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Settings, Play, AlertCircle, Loader2, Home, List, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// Mock data for content details (you'll fetch from your backend)
const getContentDetails = (id: string, type: string) => {
  // This is mock data - you should fetch from your Flask backend
  const mockData = {
    "533535": {
      title: "The Matrix Resurrections",
      year: "2021",
      duration: "2h 28m",
      description: "Return to a world of two realities: one, everyday life; the other, what lies behind it."
    },
    "1399": {
      title: "Game of Thrones",
      year: "2011-2019",
      duration: "57m",
      description: "Nine noble families fight for control over the lands of Westeros."
    }
  };
  
  return mockData[id] || {
    title: `Content ${id}`,
    year: "2024",
    duration: "2h 00m",
    description: "Stream this content now."
  };
};

export function StreamingPage() {
  const { id, type } = useParams<{ id: string; type: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [streamingUrl, setStreamingUrl] = useState("");
  const [selectedApi, setSelectedApi] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [watchProgress, setWatchProgress] = useState<any>(null);
  
  // Content details
  const contentDetails = getContentDetails(id || "", type || "movie");

  // Generate streaming URL
  const generateStreamingUrl = () => {
    if (!id || !type) return "";
    
    const color = "e01621"; // Default red color
    
    if (type === "movie") {
      if (selectedApi === 3 || selectedApi === 4) {
        return `https://vidsrc.wtf/api/${selectedApi}/movie/?id=${id}`;
      } else {
        return `https://vidsrc.wtf/api/${selectedApi}/movie/?id=${id}&color=${color}`;
      }
    } else {
      // For TV shows, you might want to get season/episode from state or params
      const season = location.state?.season || 1;
      const episode = location.state?.episode || 1;
      
      if (selectedApi === 3 || selectedApi === 4) {
        return `https://vidsrc.wtf/api/${selectedApi}/tv/?id=${id}&s=${season}&e=${episode}`;
      } else {
        return `https://vidsrc.wtf/api/${selectedApi}/tv/?id=${id}&s=${season}&e=${episode}&color=${color}`;
      }
    }
  };

  // Handle watch progress
  useEffect(() => {
    const handleProgressUpdate = (event: MessageEvent) => {
      if (event.origin !== "https://www.vidsrc.wtf") return;
      if (event.data?.type === "MEDIA_DATA") {
        const mediaData = event.data.data;
        localStorage.setItem("vidsrcwtf-Progress", JSON.stringify(mediaData));
        setWatchProgress(mediaData);
      }
    };

    window.addEventListener("message", handleProgressUpdate);
    return () => window.removeEventListener("message", handleProgressUpdate);
  }, []);

  // Initialize streaming
  useEffect(() => {
    if (id && type) {
      const url = generateStreamingUrl();
      setStreamingUrl(url);
      setIsLoading(true);
      
      // Load saved API preference
      const savedApi = localStorage.getItem("streaming_api");
      if (savedApi) setSelectedApi(Number(savedApi));
    }
  }, [id, type]);

  if (!id || !type) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <Alert className="max-w-md bg-red-900/30 border-red-700">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-white">
            Invalid streaming parameters. Please select valid content.
          </AlertDescription>
          <Button 
            onClick={() => navigate("/")} 
            className="mt-4 bg-red-600 hover:bg-red-700"
          >
            Go Home
          </Button>
        </Alert>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black flex flex-col relative">
      {/* Header - Shows on hover */}
      <div 
        className={`absolute top-0 left-0 right-0 z-50 transition-all duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 hover:opacity-100'
        }`}
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
      >
        <div className="bg-gradient-to-b from-black/90 to-transparent p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              
              <div>
                <h1 className="text-white text-lg font-semibold">
                  {contentDetails.title}
                </h1>
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <Badge variant="outline" className="bg-gray-800 text-gray-300">
                    {type.toUpperCase()}
                  </Badge>
                  <span>{contentDetails.year}</span>
                  <span>•</span>
                  <span>{contentDetails.duration}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* API Selector */}
              <select
                value={selectedApi}
                onChange={(e) => {
                  setSelectedApi(Number(e.target.value));
                  localStorage.setItem("streaming_api", e.target.value);
                  setIsLoading(true);
                }}
                className="bg-gray-800 border border-gray-700 rounded px-3 py-1 text-white text-sm"
              >
                <option value="1">API 1 - Multi Server</option>
                <option value="2">API 2 - Multi Language</option>
                <option value="3">API 3 - Multi Embeds</option>
                <option value="4">API 4 - Premium</option>
              </select>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/")}
                className="text-white hover:bg-white/10"
              >
                <Home className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Streaming Area */}
      <div className="flex-1 relative">
        {streamingUrl ? (
          <iframe
            key={`${streamingUrl}-${selectedApi}`}
            src={streamingUrl}
            className="absolute inset-0 w-full h-full border-0"
            allowFullScreen
            title={`Streaming ${contentDetails.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setError("Failed to load stream. Try a different API.");
            }}
          />
        ) : null}

        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black flex items-center justify-center">
            <div className="text-center">
              <div className="relative">
                <Loader2 className="h-12 w-12 text-red-600 animate-spin mx-auto" />
                <div className="absolute inset-0 bg-red-600/20 blur-xl rounded-full" />
              </div>
              <p className="text-white mt-4 text-lg">Loading Stream...</p>
              <p className="text-gray-400 mt-2">
                Using VidSrc API {selectedApi} • TMDB ID: {id}
              </p>
            </div>
          </div>
        )}

        {/* Error Overlay */}
        {error && (
          <div className="absolute inset-0 bg-black/95 flex items-center justify-center p-4">
            <div className="max-w-md bg-gray-900 rounded-xl p-6 border border-gray-800">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-white text-xl font-bold mb-2">Stream Error</h3>
              <p className="text-gray-300 mb-4">{error}</p>
              
              <div className="space-y-3">
                <Button
                  onClick={() => window.location.reload()}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  Try Again
                </Button>
                
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((apiNum) => (
                    <Button
                      key={apiNum}
                      variant="outline"
                      onClick={() => {
                        setSelectedApi(apiNum);
                        setIsLoading(true);
                        setError(null);
                      }}
                      className="border-gray-700 text-white hover:bg-gray-800"
                    >
                      API {apiNum}
                    </Button>
                  ))}
                </div>
                
                <Button
                  variant="ghost"
                  onClick={() => navigate(-1)}
                  className="w-full text-gray-400 hover:text-white"
                >
                  Go Back
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Progress Tracking Info */}
      {watchProgress && watchProgress[id] && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-black/80 backdrop-blur-sm rounded-lg p-3 border border-gray-800">
          <div className="flex items-center gap-2 text-white text-sm">
            <Clock className="h-4 w-4" />
            <span>Progress saved</span>
          </div>
        </div>
      )}

      {/* Bottom Info Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span>LIVE • VidSrc.wtf • API {selectedApi}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span>Press F for fullscreen</span>
            <span>Press ESC to exit</span>
          </div>
        </div>
      </div>
    </div>
  );
}