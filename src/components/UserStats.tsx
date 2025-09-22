import React from 'react';
import { Users, Heart } from 'lucide-react';

interface UserStatsProps {
  followers: number;
  following: number;
  likes: number;
  onFollowersClick: () => void;
  onFollowingClick: () => void;
}

const UserStats: React.FC<UserStatsProps> = ({
  followers,
  following,
  likes,
  onFollowersClick,
  onFollowingClick
}) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="flex justify-center space-x-8 mb-6">
      <button 
        onClick={onFollowersClick}
        className="text-center hover:bg-gray-800/50 rounded-xl p-3 transition-colors group"
      >
        <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
          {formatNumber(followers)}
        </div>
        <div className="text-sm text-gray-400 flex items-center justify-center space-x-1">
          <Users size={16} />
          <span>Followers</span>
        </div>
      </button>
      
      <button 
        onClick={onFollowingClick}
        className="text-center hover:bg-gray-800/50 rounded-xl p-3 transition-colors group"
      >
        <div className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
          {formatNumber(following)}
        </div>
        <div className="text-sm text-gray-400 group-hover:text-purple-300 transition-colors">
          Following
        </div>
      </button>
      
      <div className="text-center p-3">
        <div className="text-2xl font-bold text-white">{formatNumber(likes)}</div>
        <div className="text-sm text-gray-400 flex items-center justify-center space-x-1">
          <Heart size={16} />
          <span>Likes</span>
        </div>
      </div>
    </div>
  );
};

export default UserStats;