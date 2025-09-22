import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TrendingUp, Search, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import NotificationBell from './NotificationBell';
import SearchBar from './SearchBar';

const Navbar: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (location.pathname === '/auth') {
    return null;
  }

  const handleSearchClick = () => {
    navigate('/search');
  };

  const handleSettingsClick = () => {
    navigate('/settings');
  };

  return (
    <nav className="sticky top-0 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-50">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2">
            <TrendingUp className="text-purple-400" size={28} />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Trend
            </h1>
          </Link>

          <div className="hidden md:flex flex-1 max-w-md mx-8">
             <SearchBar />
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={handleSearchClick}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
            >
              <Search size={24} />
            </button>
            <NotificationBell />
            <button
              onClick={handleSettingsClick}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <Settings size={24} />
            </button>
            {user && (
              <Link
                to={`/profile/${user.username}`}
                className="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-800/50 transition-colors"
              >
                <div className="gradient-border">
                  <img
                    src={user.profilePicture}
                    alt={user.username}
                    className="w-8 h-8 rounded-full object-cover"
                  y/>
                </div>
                <span className="hidden md:block text-white font-medium">
                  {user.username}
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;


