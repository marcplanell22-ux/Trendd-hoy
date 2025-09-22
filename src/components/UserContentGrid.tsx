import React, { useState, useEffect } from 'react';
import { Play, Heart, Eye, Grid, List } from 'lucide-react';
import { apiClient, ContentItem } from '../services/apiClient';
import { Link } from 'react-router-dom';

interface UserContentGridProps {
  userId: string;
  username: string;
}

const UserContentGrid: React.FC<UserContentGridProps> = ({ userId, username }) => {
  const [content, setContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUserContent = async () => {
      setLoading(true);
      try {
        const response = await apiClient.getUserContent(userId);
        if (response.success && response.data) {
          setContent(response.data);
          setError(null);
        } else {
          setError(response.error || 'Failed to load content');
        }
      } catch (err) {
        setError('Network error occurred');
        console.error('User content loading error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadUserContent();
  }, [userId]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-square bg-gray-800 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-2">Failed to load content</div>
        <p className="text-sm text-gray-500">{error}</p>
      </div>
    );
  }

  if (content.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-2">No content yet</div>
        <p className="text-sm text-gray-500">Start creating to see your content here</p>
      </div>
    );
  }

  return (
    <div>
      {/* View Toggle */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
          <Eye size={20} />
          <span>Content ({content.length})</span>
        </h3>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'grid' 
                ? 'bg-purple-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Grid size={20} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'list' 
                ? 'bg-purple-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <List size={20} />
          </button>
        </div>
      </div>

      {/* Content Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-3 gap-1 p-1">
          {content.map((item, index) => (
            <Link
              key={item.id}
              to={`/profile/${username}/content/${item.id}`}
              className="relative aspect-square group"
            >
              <img
                src={item.thumbnail}
                alt={item.caption}
                className="w-full h-full object-cover rounded-lg"
              />
              
              {/* Play overlay */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
                <Play size={24} className="text-white" />
              </div>

              {/* Stats overlay */}
              <div className="absolute bottom-2 left-2 right-2 text-white text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1">
                    <Heart size={12} />
                    <span>{formatNumber(item.likes)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Eye size={12} />
                    <span>{formatNumber(item.views)}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {content.map((item) => (
            <Link
              key={item.id}
              to={`/profile/${username}/content/${item.id}`}
              className="flex space-x-3 p-3 rounded-xl bg-gray-900/30 hover:bg-gray-900/50 transition-colors"
            >
              <div className="relative w-20 h-20 flex-shrink-0">
                <img
                  src={item.thumbnail}
                  alt={item.caption}
                  className="w-full h-full object-cover rounded-lg"
                />
                <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center">
                  <Play size={16} className="text-white" />
                </div>
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium line-clamp-2 mb-2">
                  {item.caption}
                </p>
                <div className="flex items-center space-x-4 text-xs text-gray-400">
                  <div className="flex items-center space-x-1">
                    <Heart size={12} />
                    <span>{formatNumber(item.likes)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Eye size={12} />
                    <span>{formatNumber(item.views)}</span>
                  </div>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserContentGrid;