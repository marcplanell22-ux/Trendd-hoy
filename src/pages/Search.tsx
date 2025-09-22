import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search as SearchIcon, Users, Film, TrendingUp, Loader, ArrowLeft } from 'lucide-react';
import { apiClient, SearchResponse } from '../services/apiClient';

const Search: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const query = searchParams.get('q') || '';

  useEffect(() => {
    if (query.trim()) {
      performSearch(query.trim());
    }
  }, [query]);

  const performSearch = async (searchQuery: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.search(searchQuery, 50);
      if (response.success && response.data) {
        setResults(response.data);
      } else {
        setError(response.error || 'Search failed');
      }
    } catch (err) {
      setError('Network error occurred');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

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

  return (
    <div className="max-w-4xl mx-auto bg-black min-h-screen">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link 
              to="/"
              className="p-2 text-gray-400 hover:text-white transition-colors md:hidden"
            >
              <ArrowLeft size={24} />
            </Link>
            
            <div className="flex items-center space-x-2">
              <SearchIcon className="text-purple-400" size={20} />
              <h1 className="text-xl font-bold text-white">
                Search Results
              </h1>
            </div>
          </div>
          
          {results && (
            <div className="text-sm text-gray-500">
              {results.queryTime}ms
            </div>
          )}
        </div>
        
        {query && (
          <div className="mt-3">
            <p className="text-gray-400 text-sm">
              Results for: <span className="text-white font-medium">"{query}"</span>
            </p>
          </div>
        )}
      </div>

      <div className="p-4">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader size={32} className="animate-spin text-purple-500 mx-auto mb-4" />
              <p className="text-gray-400">Searching...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="text-center py-12">
            <SearchIcon size={48} className="text-gray-600 mx-auto mb-4" />
            <h2 className="text-xl text-gray-400 mb-2">Search Error</h2>
            <p className="text-gray-500">{error}</p>
          </div>
        )}

        {results && !loading && (
          <div>
            {/* Users Section */}
            {results.users.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center space-x-2 mb-4">
                  <Users size={20} className="text-purple-400" />
                  <h2 className="text-xl font-bold text-white">
                    Users ({results.totalUsers})
                  </h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.users.map((user) => (
                    <Link
                      key={user.userId}
                      to={`/profile/${user.username}`}
                      className="block p-4 bg-gray-900/50 rounded-xl border border-gray-700 hover:bg-gray-900/70 hover:border-gray-600 transition-all"
                    >
                      <div className="flex items-center space-x-3 mb-3">
                        <img
                          src={user.profilePicture}
                          alt={user.username}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold text-white">{user.username}</h3>
                            {user.verified && <span className="text-blue-400">✓</span>}
                          </div>
                          <p className="text-sm text-gray-400">
                            {formatNumber(user.followers)} followers
                          </p>
                        </div>
                      </div>
                      
                      {user.bio && (
                        <p className="text-sm text-gray-300 line-clamp-2">
                          {user.bio}
                        </p>
                      )}
                      
                      <div className="mt-2 text-xs text-purple-400">
                        Score: {user.score}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Content Section */}
            {results.content.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center space-x-2 mb-4">
                  <Film size={20} className="text-pink-400" />
                  <h2 className="text-xl font-bold text-white">
                    Content ({results.totalContent})
                  </h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.content.map((content) => (
                    <Link
                      key={content.contentId}
                      to={`/content/${content.contentId}`}
                      className="block bg-gray-900/50 rounded-xl border border-gray-700 hover:bg-gray-900/70 hover:border-gray-600 transition-all overflow-hidden"
                    >
                      <div className="relative">
                        <img
                          src={content.thumbnail}
                          alt="Content thumbnail"
                          className="w-full h-48 object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
                        
                        <div className="absolute bottom-2 left-2 right-2">
                          <div className="flex items-center space-x-2 text-white text-sm">
                            <span>{formatNumber(content.likes)} likes</span>
                            <span>{formatNumber(content.views)} views</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="p-4">
                        <p className="text-white text-sm line-clamp-3 mb-3">
                          {content.description}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <img
                              src={content.authorAvatar}
                              alt={content.authorUsername}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                            <span className="text-gray-400 text-sm">
                              @{content.authorUsername}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <span>{formatTimeAgo(content.createdAt)}</span>
                            <span className="text-pink-400">Score: {content.score}</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* No Results */}
            {results.users.length === 0 && results.content.length === 0 && (
              <div className="text-center py-12">
                <SearchIcon size={64} className="text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl text-gray-400 mb-2">No results found</h2>
                <p className="text-gray-500 mb-6">
                  No users or content found for "{query}"
                </p>
                
                {results.suggestions && results.suggestions.length > 0 && (
                  <div>
                    <p className="text-gray-400 mb-3">Try searching for:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {results.suggestions.map((suggestion, index) => (
                        <Link
                          key={index}
                          to={`/search?q=${encodeURIComponent(suggestion)}`}
                          className="px-4 py-2 bg-gray-800 text-gray-300 rounded-full text-sm hover:bg-gray-700 transition-colors"
                        >
                          {suggestion}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Search Stats */}
            {(results.users.length > 0 || results.content.length > 0) && (
              <div className="mt-8 p-4 bg-gray-900/30 rounded-xl border border-gray-700">
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <TrendingUp size={16} />
                      <span>Search Quality Score</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span>Query Time: {results.queryTime}ms</span>
                    <span>Total Results: {results.totalUsers + results.totalContent}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;