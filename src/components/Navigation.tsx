import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Plus, User, Search, Heart, BarChart3, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Navigation: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-lg border-t border-gray-800 z-50">
      <div className="flex items-center justify-around py-2">
        <Link 
          to="/" 
          className={`p-3 rounded-lg transition-all duration-200 ${
            isActive('/') ? 'text-purple-400 bg-purple-400/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Home size={24} />
        </Link>
        
        <button className="p-3 text-gray-400 hover:text-white transition-colors">
          <Search size={24} />
        </button>
        
        <Link 
          to="/upload" 
          className={`p-3 rounded-lg transition-all duration-200 ${
            isActive('/upload') ? 'text-pink-400 bg-pink-400/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <div className="relative">
            <Plus size={24} />
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg opacity-30 animate-pulse"></div>
          </div>
        </Link>
        
        <button className="p-3 text-gray-400 hover:text-white transition-colors">
          <Heart size={24} />
        </button>
        
        <Link 
          to="/collaborations" 
          className={`p-3 rounded-lg transition-all duration-200 ${
            isActive('/collaborations') ? 'text-purple-400 bg-purple-400/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Users size={24} />
        </Link>
        
        <Link 
          to="/creator-studio" 
          className={`p-3 rounded-lg transition-all duration-200 ${
            isActive('/creator-studio') ? 'text-yellow-400 bg-yellow-400/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <BarChart3 size={24} />
        </Link>
        
        <Link 
          to={`/profile/${user?.username}`} 
          className={`p-3 rounded-lg transition-all duration-200 ${
            isActive('/profile') ? 'text-yellow-400 bg-yellow-400/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <User size={24} />
        </Link>
      </div>
    </nav>
  );
};

export default Navigation;