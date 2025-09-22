import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Settings, LogOut, Eye, UserCheck, UserPlus, Shield, Loader, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient, User } from '../services/apiClient';
import UserContentGrid from '../components/UserContentGrid';
import FollowersModal from '../components/FollowersModal';
import UserStats from '../components/UserStats';
import CollaborateButton from '../components/CollaborateButton';

const Profile: React.FC = () => {
  const { username } = useParams();
  const { user, logout } = useAuth();
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followingModalOpen, setFollowingModalOpen] = useState(false);
  
  const isOwnProfile = !username || username === user?.username;

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        if (isOwnProfile && user) {
          setProfileUser(user);
        } else if (username) {
          const response = await apiClient.getUserByUsername(username);
          if (response.success && response.data) {
            setProfileUser(response.data);
            setIsFollowing(response.data.isFollowing || false);
          } else {
            setError(response.error || 'User not found');
          }
        }
      } catch (err) {
        setError('Failed to load profile');
        console.error('Profile loading error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [username, isOwnProfile, user]);

  const handleFollow = async () => {
    if (!profileUser || followLoading) return;
    
    setFollowLoading(true);
    try {
      if (isFollowing) {
        const response = await apiClient.unfollowUser(profileUser.id);
        if (response.success) {
          setIsFollowing(false);
          // Update follower count optimistically
          setProfileUser(prev => prev ? {
            ...prev,
            followerCount: (prev.followerCount || prev.followers) - 1
          } : prev);
        }
      } else {
        const response = await apiClient.followUser(profileUser.id);
        if (response.success) {
          setIsFollowing(true);
          // Update follower count optimistically
          setProfileUser(prev => prev ? {
            ...prev,
            followerCount: (prev.followerCount || prev.followers) + 1
          } : prev);
        }
      }
    } catch (error) {
      console.error('Error updating follow status:', error);
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-black min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error || !profileUser) {
    return (
      <div className="max-w-md mx-auto bg-black min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 mb-2">User not found</div>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="max-w-md mx-auto bg-black min-h-screen">
      {/* Header - now positioned below main navbar */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-white">{profileUser.username}</h1>
            {profileUser.verified && (
              <Shield className="text-blue-400" size={20} />
            )}
          </div>
          {isOwnProfile && (
            <div className="flex items-center space-x-2">
              <button className="p-2 text-gray-400 hover:text-white transition-colors">
                <Settings size={20} />
              </button>
              <button 
                onClick={logout}
                className="p-2 text-gray-400 hover:text-red-400 transition-colors"
              >
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-6">
        {/* Profile Info */}
        <div className="text-center mb-8">
          <div className="gradient-border w-24 h-24 mx-auto mb-4">
            <img 
              src={profileUser.profilePicture} 
              alt={profileUser.username}
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          
          <div className="flex items-center justify-center space-x-2 mb-2">
            <h2 className="text-2xl font-bold text-white">@{profileUser.username}</h2>
            {profileUser.verified && (
              <Shield className="text-blue-400" size={24} />
            )}
          </div>
          
          {profileUser.bio && (
            <p className="text-gray-300 mb-4 mx-4">{profileUser.bio}</p>
          )}
          
          <p className="text-gray-500 text-sm mb-6">
            Joined {new Date(profileUser.createdAt).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long' 
            })}
          </p>

          {/* Stats */}
          <UserStats
            followers={profileUser.followerCount || profileUser.followers}
            following={profileUser.followingCount || profileUser.following}
            likes={profileUser.likes}
            onFollowersClick={() => setFollowersModalOpen(true)}
            onFollowingClick={() => setFollowingModalOpen(true)}
          />

          {/* Follow/Edit Button */}
          {isOwnProfile ? (
            <div className="flex items-center space-x-3">
              <button className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center space-x-2">
                <Settings size={18} />
                <span>Edit Profile</span>
              </button>
              
              <Link 
                to="/creator-studio"
                className="px-6 py-3 bg-gray-800 text-white font-semibold rounded-full hover:bg-gray-700 transition-all duration-200 flex items-center space-x-2 border border-gray-600"
              >
                <BarChart3 size={18} />
                <span>Creator Studio</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center space-x-3">
              <button 
                onClick={handleFollow}
                disabled={followLoading}
                className={`px-6 py-3 font-semibold rounded-full transition-all duration-200 flex items-center justify-center space-x-2 min-w-[120px] ${
                  isFollowing 
                    ? 'bg-gray-700 text-white hover:bg-gray-600' 
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {followLoading ? (
                  <Loader size={18} className="animate-spin" />
                ) : isFollowing ? (
                  <UserCheck size={18} />
                ) : (
                  <UserPlus size={18} />
                )}
                <span>
                  {followLoading 
                    ? 'Loading...' 
                    : isFollowing 
                      ? 'Following' 
                      : 'Follow'
                  }
                </span>
              </button>
              
              <CollaborateButton
                targetUserId={profileUser.id}
                targetUsername={profileUser.username}
                targetAvatar={profileUser.profilePicture}
                size="md"
              />
              
              <CollaborateButton
                targetUserId={profileUser.id}
                targetUsername={profileUser.username}
                targetAvatar={profileUser.profilePicture}
                size="md"
              />
            </div>
          )}
        </div>

        {/* Content Grid */}
        <div className="border-t border-gray-800">
          <UserContentGrid 
            userId={profileUser.id} 
            username={profileUser.username}
          />
        </div>
      </div>

      {/* Followers Modal */}
      <FollowersModal
        isOpen={followersModalOpen}
        onClose={() => setFollowersModalOpen(false)}
        userId={profileUser?.id || ''}
        username={profileUser?.username || ''}
        type="followers"
      />

      {/* Following Modal */}
      <FollowersModal
        isOpen={followingModalOpen}
        onClose={() => setFollowingModalOpen(false)}
        userId={profileUser?.id || ''}
        username={profileUser?.username || ''}
        type="following"
      />
    </div>
  );
};

export default Profile;