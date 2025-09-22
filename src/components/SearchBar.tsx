import React, { useState, useEffect, useRef } from 'react';
import { Search, X, TrendingUp, Users, Film, Loader } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiClient, SearchResponse } from '../services/apiClient';

const SearchBar: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  // Debounce search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query.trim().length >= 2) {
        performSearch(query.trim());
      } else {
        setResults(null);
        setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query]);

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(event.target as Node)) {
        setShowMobileSearch(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close search when route changes
  useEffect(() => {
    setShowResults(false);
    setShowMobileSearch(false);
    setQuery('');
  }, [location.pathname]);

  const performSearch = async (searchQuery: string) => {
    setIsSearching(true);
    try {
      const response = await apiClient.search(searchQuery);
      if (response.success && response.data) {
        setResults(response.data);
        setShowResults(true);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleResultClick = (type: 'user' | 'content', id: string, username?: string) => {
    if (type === 'user' && username) {
      navigate(`/profile/${username}`);
    } else if (type === 'content') {
      // Navigate to content detail - we'll need to implement this route
      navigate(`/content/${id}`);
    }
    setShowResults(false);
    setShowMobileSearch(false);
  };

  const handleViewAllResults = () => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
    setShowResults(false);
    setShowMobileSearch(false);
  };

  const handleMobileSearchOpen = () => {
    setShowMobileSearch(true);
  };
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Desktop Search Component
  const DesktopSearch = () => (
    <div className="hidden md:flex flex-1 max-w-md mx-8 relative" ref={searchRef}>
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search creators, hashtags, or content..."
          className="w-full pl-12 pr-4 py-2 bg-gray-900/50 border border-gray-700 rounded-full text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
        />
        {isSearching && (
          <Loader className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 animate-spin" size={16} />
        )}
      </div>

      {/* Search Results Dropdown */}
      {showResults && results && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl max-h-96 overflow-y-auto z-50">
          {results.users.length > 0 && (
            <div className="p-4">
              <div className="flex items-center space-x-2 mb-3">
                <Users size={16} className="text-purple-400" />
                <h3 className="text-white font-semibold">Users</h3>
              </div>
              <div className="space-y-2">
                {results.users.slice(0, 3).map((user) => (
                  <button
                    key={user.userId}
                    onClick={() => handleResultClick('user', user.userId, user.username)}
                    className="w-full flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-xl transition-colors text-left"
                  >
                    <img
                      src={user.profilePicture}
                      alt={user.username}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-white font-medium">{user.username}</span>
                        {user.verified && <span className="text-blue-400">✓</span>}
                      </div>
                      <div className="text-gray-400 text-sm">
                        {formatNumber(user.followers)} followers
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.content.length > 0 && (
            <div className="p-4 border-t border-gray-700">
              <div className="flex items-center space-x-2 mb-3">
                <Film size={16} className="text-pink-400" />
                <h3 className="text-white font-semibold">Content</h3>
              </div>
              <div className="space-y-2">
                {results.content.slice(0, 3).map((content) => (
                  <button
                    key={content.contentId}
                    onClick={() => handleResultClick('content', content.contentId)}
                    className="w-full flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-xl transition-colors text-left"
                  >
                    <img
                      src={content.thumbnail}
                      alt="Content thumbnail"
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <p className="text-white text-sm line-clamp-2 mb-1">
                        {content.description}
                      </p>
                      <div className="flex items-center space-x-3 text-gray-400 text-xs">
                        <span>@{content.authorUsername}</span>
                        <span>{formatNumber(content.likes)} likes</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* View All Results */}
          {(results.users.length > 3 || results.content.length > 3) && (
            <div className="p-4 border-t border-gray-700">
              <button
                onClick={handleViewAllResults}
                className="w-full py-2 text-purple-400 hover:text-purple-300 transition-colors text-sm"
              >
                View all results for "{query}"
              </button>
            </div>
          )}

          {/* No Results */}
          {results.users.length === 0 && results.content.length === 0 && (
            <div className="p-8 text-center">
              <Search size={48} className="text-gray-600 mx-auto mb-4" />
              <h3 className="text-gray-400 mb-2">No results found</h3>
              <p className="text-gray-500 text-sm">Try different keywords</p>
            </div>
          )}

          {/* Suggestions */}
          {results.suggestions && results.suggestions.length > 0 && (
            <div className="p-4 border-t border-gray-700">
              <h4 className="text-gray-400 text-sm mb-2">Try searching for:</h4>
              <div className="flex flex-wrap gap-2">
                {results.suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => setQuery(suggestion)}
                    className="px-3 py-1 bg-gray-800 text-gray-300 rounded-full text-sm hover:bg-gray-700 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Mobile Search Button and Overlay
  const MobileSearch = () => (
    <>
      {/* Mobile Search Button */}
      <button 
        className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
        onClick={handleMobileSearchOpen}
        title="Search"
      >
        <Search size={24} />
      </button>

      {/* Mobile Search Overlay */}
      {showMobileSearch && (
        <div className="fixed inset-0 bg-black/90 z-50 md:hidden">
          <div ref={mobileSearchRef} className="flex flex-col h-full">
            {/* Search Header */}
            <div className="flex items-center p-4 border-b border-gray-700">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search creators, hashtags, or content..."
                  className="w-full pl-12 pr-4 py-3 bg-gray-800 border border-gray-600 rounded-full text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  autoFocus
                />
                {isSearching && (
                  <Loader className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 animate-spin" size={16} />
                )}
              </div>
              <button
                onClick={() => setShowMobileSearch(false)}
                className="ml-4 p-2 text-gray-400 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            {/* Search Results */}
            <div className="flex-1 overflow-y-auto">
              {results ? (
                <div className="p-4">
                  {/* Similar structure to desktop results but optimized for mobile */}
                  {results.users.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                        <Users size={16} className="text-purple-400" />
                        <span>Users</span>
                      </h3>
                      <div className="space-y-3">
                        {results.users.map((user) => (
                          <button
                            key={user.userId}
                            onClick={() => handleResultClick('user', user.userId, user.username)}
                            className="w-full flex items-center space-x-3 p-3 hover:bg-gray-800 rounded-xl transition-colors text-left"
                          >
                            <img
                              src={user.profilePicture}
                              alt={user.username}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-white font-medium">{user.username}</span>
                                {user.verified && <span className="text-blue-400">✓</span>}
                              </div>
                              <div className="text-gray-400 text-sm">
                                {formatNumber(user.followers)} followers
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.content.length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                        <Film size={16} className="text-pink-400" />
                        <span>Content</span>
                      </h3>
                      <div className="space-y-3">
                        {results.content.map((content) => (
                          <button
                            key={content.contentId}
                            onClick={() => handleResultClick('content', content.contentId)}
                            className="w-full flex items-center space-x-3 p-3 hover:bg-gray-800 rounded-xl transition-colors text-left"
                          >
                            <img
                              src={content.thumbnail}
                              alt="Content thumbnail"
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                            <div className="flex-1">
                              <p className="text-white text-sm line-clamp-2 mb-1">
                                {content.description}
                              </p>
                              <div className="flex items-center space-x-3 text-gray-400 text-xs">
                                <span>@{content.authorUsername}</span>
                                <span>{formatNumber(content.likes)} likes</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : query.trim().length >= 2 ? (
                <div className="flex items-center justify-center h-32">
                  <Loader className="animate-spin text-purple-500" size={32} />
                </div>
              ) : (
                <div className="p-4">
                  <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                    <TrendingUp size={16} className="text-yellow-400" />
                    <span>Trending</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {['trending', 'music', 'fitness', 'food', 'travel', 'tech', 'art', 'comedy'].map((tag) => (
                      <button
                        key={tag}
                        onClick={() => setQuery(tag)}
                        className="px-4 py-2 bg-gray-800 text-gray-300 rounded-full text-sm hover:bg-gray-700 transition-colors"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      <DesktopSearch />
      <MobileSearch />
    </>
  );
};

export default SearchBar;