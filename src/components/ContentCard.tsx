import React, { useEffect, useState } from 'react';
import { Heart, MessageCircle, Share, Eye, TrendingUp } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import CommentSection from './CommentSection';

interface ContentCardProps {
  content: {
    id: string;
    userId: string;
    username: string;
    userAvatar: string;
    videoUrl: string;
    thumbnail: string;
    caption: string;
    likes: number;
    views: number;
    shares: number;
    comments: number;
    createdAt: Date;
    isLiked?: boolean;
    trendScore: number;
    processingStatus?: 'uploading' | 'processing' | 'ready' | 'failed';
    processingProgress?: number;
    streamingUrls?: {
      [quality: string]: string;
    };
  };
  onView?: () => void;
  onLike?: () => void;
  onShare?: () => void;
}

const ContentCard: React.FC<ContentCardProps> = ({ content, onView, onLike, onShare }) => {
  // Estado local para likes (optimistic updates)
  const [isLiked, setIsLiked] = useState(content.isLiked || false);
  const [likeCount, setLikeCount] = useState(content.likes);
  const [isLiking, setIsLiking] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState<'1080p' | '720p' | '480p'>('720p');
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    if (onView) {
      onView();
    }
  }, [onView]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'now';
    if (diffInHours < 24) return `${diffInHours}h`;
    return `${Math.floor(diffInHours / 24)}d`;
  };

  const handleLike = async () => {
    if (isLiking) return; // Evitar clicks múltiples
    
    setIsLiking(true);
    
    // Actualización optimista para UX instantánea
    const newIsLiked = !isLiked;
    const newLikeCount = newIsLiked ? likeCount + 1 : likeCount - 1;
    
    setIsLiked(newIsLiked);
    setLikeCount(newLikeCount);
    
    try {
      // Llamada a la API en segundo plano
      const response = await apiClient.likeContent(content.id);
      
      if (!response.success) {
        // Revertir cambio optimista si falla la API
        setIsLiked(!newIsLiked);
        setLikeCount(newIsLiked ? likeCount : likeCount + 1);
        console.error('❌ Failed to like content:', response.error);
      } else {
        console.log(`✅ Content ${newIsLiked ? 'liked' : 'unliked'} successfully`);
      }
      
      // Notificar al componente padre si existe
      if (onLike) {
        onLike();
      }
      
    } catch (error) {
      // Revertir en caso de error de red
      setIsLiked(!newIsLiked);
      setLikeCount(newIsLiked ? likeCount : likeCount + 1);
      console.error('❌ Network error liking content:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = () => {
    if (onShare) {
      onShare();
    }
    // Simulate share functionality
    if (navigator.share) {
      navigator.share({
        title: `Check out ${content.username}'s content`,
        text: content.caption,
        url: window.location.href
      });
    }
  };

  return (
    <div className="content-card rounded-2xl overflow-hidden mb-6 border border-gray-800/50">
      {/* User Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-3">
          <div className="gradient-border">
            <img 
              src={content.userAvatar} 
              alt={content.username}
              className="w-10 h-10 rounded-full object-cover"
            />
          </div>
          <div>
            <h3 className="font-semibold text-white">{content.username}</h3>
            <p className="text-sm text-gray-400">{formatTimeAgo(content.createdAt)}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-xs">
          <TrendingUp size={16} className="text-yellow-400" />
          <span className="text-yellow-400 font-medium">
            {content.trendScore ? content.trendScore.toFixed(1) : '0.0'}
          </span>
          <span className="text-gray-500">trend score</span>
        </div>
      </div>

      {/* Content Image/Video */}
      <div className="relative">
        <img 
          src={content.streamingUrls?.[selectedQuality] || content.thumbnail} 
          alt="Content" 
          className="w-full h-80 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
        
        {/* Views counter overlay */}
        <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1 flex items-center space-x-1">
          <Eye size={16} className="text-gray-300" />
          <span className="text-white text-sm font-medium">{formatNumber(content.views)}</span>
        </div>
        
        {/* Quality selector for processed content */}
        {content.streamingUrls && Object.keys(content.streamingUrls).length > 1 && (
          <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1">
            <select 
              value={selectedQuality}
              onChange={(e) => setSelectedQuality(e.target.value as '1080p' | '720p' | '480p')}
              className="bg-transparent text-white text-sm border-none outline-none"
            >
              {Object.keys(content.streamingUrls).map(quality => (
                <option key={quality} value={quality} className="bg-black">
                  {quality}
                </option>
              ))}
            </select>
          </div>
        )}
        
        {/* Processing status overlay */}
        {content.processingStatus === 'processing' && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <div className="text-center text-white">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-2"></div>
              <p className="text-sm">Processing...</p>
              {content.processingProgress && (
                <p className="text-xs text-gray-400">{content.processingProgress}%</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Caption */}
      <div className="p-4">
        <p className="text-white text-sm leading-relaxed mb-3">{content.caption}</p>
        
        {/* Interaction buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <button 
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center space-x-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
              }`}
            >
              <Heart 
                size={20} 
                className={`${isLiked ? 'fill-current like-animation' : ''} ${isLiking ? 'animate-pulse' : ''}`} 
              />
              <span className="text-sm font-medium">{formatNumber(likeCount)}</span>
            </button>
            
            <button 
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center space-x-2 transition-colors ${
                showComments ? 'text-blue-400' : 'text-gray-400 hover:text-blue-400'
              }`}
            >
              <MessageCircle size={20} />
              <span className="text-sm">{formatNumber(content.comments)}</span>
            </button>
            
            <button 
              onClick={handleShare}
              className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors"
            >
              <Share size={20} />
              <span className="text-sm">{formatNumber(content.shares)}</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Comments Section */}
      <CommentSection
        contentId={content.id}
        isVisible={showComments}
        onClose={() => setShowComments(false)}
        initialCommentsCount={content.comments}
      />
    </div>
  );
};

export default ContentCard;