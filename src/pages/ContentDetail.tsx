import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart, MessageCircle, Share, Eye, MoreHorizontal, Flag } from 'lucide-react';
import { apiClient, ContentItem } from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import CommentSection from '../components/CommentSection';

const ContentDetail: React.FC = () => {
  const { username, contentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [content, setContent] = useState<ContentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(true); // Show comments by default in detail view
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contentId) {
      setError('Content ID not found');
      setLoading(false);
      return;
    }

    const loadContent = async () => {
      try {
        const response = await apiClient.getContent(contentId);
        if (response.success && response.data) {
          setContent(response.data);
          // Record view
          await apiClient.recordView(contentId);
        } else {
          setError(response.error || 'Content not found');
        }
      } catch (err) {
        setError('Failed to load content');
        console.error('Content loading error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [contentId]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleLike = async () => {
    if (!content) return;
    
    const response = await apiClient.likeContent(content.id);
    if (response.success) {
      setContent(prev => prev ? {
        ...prev,
        likes: prev.isLiked ? prev.likes - 1 : prev.likes + 1,
        isLiked: !prev.isLiked
      } : prev);
    }
  };

  const handleShare = async () => {
    if (!content) return;
    
    const response = await apiClient.shareContent(content.id);
    if (response.success) {
      setContent(prev => prev ? { ...prev, shares: prev.shares + 1 } : prev);
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Check out ${content.username}'s content`,
          text: content.caption,
          url: window.location.href
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl text-gray-400 mb-2">Content not found</h2>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-0 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-50">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            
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
                <p className="text-sm text-gray-400">
                  {new Date(content.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <button 
              onClick={() => setShowOptions(!showOptions)}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <MoreHorizontal size={24} />
            </button>

            {showOptions && (
              <div className="absolute right-0 top-12 bg-gray-900 rounded-lg border border-gray-700 shadow-lg z-10">
                <button className="flex items-center space-x-2 px-4 py-3 text-gray-300 hover:text-white hover:bg-gray-800 w-full text-left">
                  <Flag size={16} />
                  <span>Report</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto">
        {/* Media */}
        <div className="relative">
          <img 
            src={content.videoUrl} 
            alt="Content" 
            className="w-full max-h-screen object-contain"
          />
          
          {/* View counter */}
          <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1 flex items-center space-x-1">
            <Eye size={16} className="text-gray-300" />
            <span className="text-white text-sm font-medium">{formatNumber(content.views)}</span>
          </div>
        </div>

        {/* Content Info */}
        <div className="p-6">
          {/* Caption */}
          <p className="text-white text-lg leading-relaxed mb-4">{content.caption}</p>

          {/* Hashtags */}
          {content.hashtags && content.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {content.hashtags.map((hashtag, index) => (
                <span 
                  key={index}
                  className="text-purple-400 hover:text-purple-300 cursor-pointer transition-colors"
                >
                  {hashtag}
                </span>
              ))}
            </div>
          )}

          {/* Location */}
          {content.location && (
            <p className="text-gray-400 text-sm mb-4">📍 {content.location}</p>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-between border-t border-gray-800 pt-4">
            <div className="flex items-center space-x-6">
              <button 
                onClick={handleLike}
                className={`flex items-center space-x-2 transition-all duration-200 ${
                  content.isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
                }`}
              >
                <Heart 
                  size={24} 
                  className={`${content.isLiked ? 'fill-current' : ''}`} 
                />
                <span className="font-medium">{formatNumber(content.likes)}</span>
              </button>
              
              <button className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors">
                <MessageCircle size={24} />
                <span>{formatNumber(content.comments)}</span>
              </button>
              
              <button 
                onClick={() => setShowComments(!showComments)}
                className={`flex items-center space-x-2 transition-colors ${
                  showComments ? 'text-blue-400' : 'text-gray-400 hover:text-blue-400'
                }`}
              >
                <MessageCircle size={24} />
                <span>{formatNumber(content.comments)}</span>
              </button>
              
              <button 
                onClick={handleShare}
                className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors"
              >
                <Share size={24} />
                <span>{formatNumber(content.shares)}</span>
              </button>
            </div>

            <div className="text-sm text-gray-500">
              {formatNumber(content.views)} views
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <CommentSection
          contentId={content.id}
          isVisible={showComments}
          initialCommentsCount={content.comments}
        />
      </div>

      {/* Bottom spacing for mobile navigation */}
      <div className="h-20"></div>
    </div>
  );
};

export default ContentDetail;