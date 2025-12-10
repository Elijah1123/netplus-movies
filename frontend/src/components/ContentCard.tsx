import { Play, Plus, Check, ChevronDown, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";

export interface ContentCardProps {
  id: string;
  title: string;
  image: string;
  rating: number;
  year?: string;
  type?: "movie" | "tv" | "anime";
  isNew?: boolean;
  genre?: string;
  duration?: string;
  seasons?: number;
  episodeCount?: number;
  tmdb_id?: string;
  progressPercentage?: number;
}

const ContentCard = ({
  id,
  title,
  image,
  rating,
  year,
  type = "movie",
  isNew = false,
  genre,
  duration = "2h 15m",
  seasons,
  episodeCount,
  tmdb_id,
  progressPercentage,
}: ContentCardProps) => {
  const { addToPlaylist, removeFromPlaylist, isInPlaylist } = usePlaylist();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const inPlaylist = isInPlaylist(id);

  // Get actual TMDB ID
  const actualTmdbId = tmdb_id || id;

  const handlePlaylistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (inPlaylist) {
      removeFromPlaylist(id);
      toast({
        title: "Removed from playlist",
        description: `${title} has been removed from your playlist.`,
        variant: "destructive",
      });
    } else {
      // In your ContentCard.tsx, modify the addToPlaylist call:
addToPlaylist({ 
  id, 
  title, 
  image, 
  rating, 
  year, 
  type,
  // Add tmdb_id as any to bypass type checking
  ...(tmdb_id && { tmdb_id: tmdb_id as any })
});
      toast({
        title: "Added to playlist",
        description: `${title} has been added to your playlist.`,
      });
    }
  };

  const handlePlayNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Navigate to the streaming page
    navigate(`/watch/${type}/${actualTmdbId}`);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/details/${type}/${actualTmdbId}`);
  };

  const getTypeBadge = () => {
    switch (type) {
      case "tv":
        return {
          label: "TV SHOW",
          color: "bg-blue-600",
          text: seasons ? `${seasons} ${seasons === 1 ? 'Season' : 'Seasons'}` : "TV Series",
        };
      case "anime":
        return {
          label: "ANIME",
          color: "bg-purple-600",
          text: episodeCount ? `${episodeCount} Episodes` : "Anime Series",
        };
      default:
        return {
          label: "MOVIE",
          color: "bg-red-600",
          text: duration,
        };
    }
  };

  const typeBadge = getTypeBadge();
  const hasProgress = progressPercentage !== undefined && progressPercentage > 0;
  const progressText = hasProgress ? "Continue Watching" : "Play Now";

  return (
    <div 
      className="group content-card relative rounded-lg overflow-hidden bg-gray-900 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Progress Bar Indicator */}
      {hasProgress && progressPercentage < 95 && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gray-800 z-20">
          <div 
            className="h-full bg-red-500 transition-all duration-300"
            style={{ width: `${Math.min(progressPercentage, 100)}%` }}
          />
        </div>
      )}

      <div className="relative">
        <Link to={`/details/${type}/${actualTmdbId}`} className="block">
          <div className="relative aspect-[2/3] w-full overflow-hidden">
            {/* Top Badges */}
            <div className="absolute top-3 left-3 flex gap-2 z-10">
              {/* Streaming Service Badge */}
              <div className="bg-red-600 text-white px-2 py-1 text-xs font-bold rounded-sm flex items-center justify-center min-w-[24px] shadow-lg">
                <Play className="h-3 w-3" />
              </div>
              
              {/* Content Type Badge */}
              <Badge variant="secondary" className={cn("text-xs font-bold px-2", typeBadge.color)}>
                {typeBadge.label}
              </Badge>
            </div>

            {/* Recently Added Badge */}
            {isNew && (
              <div className="absolute top-3 right-3 bg-gradient-to-r from-red-700 to-red-600 text-white px-3 py-1 text-xs font-bold rounded-sm z-10 shadow-lg">
                NEW
              </div>
            )}

            {/* Poster Image with Fallback */}
            <div className="w-full h-full relative">
              <img
                src={imageError ? "/placeholder-movie.jpg" : image}
                alt={title}
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                onError={() => setImageError(true)}
                loading="lazy"
              />
              
              {/* Image Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            </div>

            {/* Rating Badge */}
            <div className="absolute top-16 left-3 bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 z-10 shadow-lg">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              {rating.toFixed(1)}
            </div>

            {/* Hover Overlay */}
            <div className={cn(
              "absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent transition-all duration-300",
              isHovered ? "opacity-100" : "opacity-0"
            )}>
              <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col gap-3">
                {/* Title */}
                <h3 className="text-white font-bold text-lg line-clamp-2 group-hover:text-red-400 transition-colors">
                  {title}
                </h3>

                {/* Metadata */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm text-gray-300 flex-wrap">
                    {year && (
                      <span className="font-medium bg-gray-800 px-2 py-0.5 rounded">
                        {year}
                      </span>
                    )}
                    {genre && (
                      <span className="font-medium text-gray-400">{genre}</span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <span className="px-2 py-0.5 bg-gray-800/50 rounded border border-gray-700 text-xs">
                      16+
                    </span>
                    <span className="text-gray-400">{typeBadge.text}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 mt-2">
                  {/* Play Button - Links to StreamingPage */}
                  <Button
                    size="sm"
                    onClick={handlePlayNow}
                    className="flex-1 h-9 bg-red-600 hover:bg-red-700 text-white font-bold gap-2 rounded-sm transition-all hover:scale-105"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {progressText}
                  </Button>

                  {/* Action Buttons Group */}
                  <div className="flex gap-1">
                    {/* Playlist Toggle */}
                    <Button
                      size="icon"
                      variant="ghost"
                      className={cn(
                        "h-9 w-9 rounded-full border transition-all",
                        inPlaylist
                          ? "border-white bg-white/30 hover:bg-white/40"
                          : "border-white/40 hover:border-white hover:bg-white/10"
                      )}
                      onClick={handlePlaylistToggle}
                      title={inPlaylist ? "Remove from playlist" : "Add to playlist"}
                    >
                      {inPlaylist ? (
                        <Check className="h-5 w-5 text-white" />
                      ) : (
                        <Plus className="h-5 w-5 text-white" />
                      )}
                    </Button>

                    {/* View Details Button */}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full border border-white/40 hover:border-white hover:bg-white/10 transition-all"
                      onClick={handleViewDetails}
                      title="View Details"
                    >
                      <ChevronDown className="h-5 w-5 text-white" />
                    </Button>
                  </div>
                </div>

                {/* Streaming Info */}
                <div className="mt-2 pt-2 border-t border-gray-800">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="bg-green-900/30 text-green-400 px-2 py-0.5 rounded">
                      HD
                    </span>
                    <span>Click Play to start streaming instantly</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Link>

        {/* Content Info (Always visible) */}
        <div className="p-3 bg-gray-900">
          <h3 className="text-white font-semibold text-sm line-clamp-1 mb-1">
            {title}
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              {year && <span>{year}</span>}
              <span>•</span>
              <span>{type.toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              <span className="font-bold text-white">{rating.toFixed(1)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentCard;