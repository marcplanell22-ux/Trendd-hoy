import React, { useState, useEffect } from 'react';
import { X, Users, UserPlus, UserCheck, Loader } from 'lucide-react';
import { apiClient, User } from '../services/apiClient';

interface FollowersModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  type: 'followers' | 'following';
}

const FollowersModal: React.FC<FollowersModalProps> = ({
  isOpen,
  onClose,
  userId,
  username,
  type
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [followingStatus, setFollowingStatus] = useState<{ [key: string]: boolean }>({});
  const [followLoading, setFollowLoading] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    if (isOpen) {
      loadUsers(0, true);
    }
  }, [isOpen, userId, type]);

  const loadUsers = async (pageNum: number, reset = false) => {
    if (loading) return;
    
    setLoading(true);
    try {
      const response = type === 'followers' 
        ? await apiClient.getUserFollowers(userId, pageNum)
        : await apiClient.getUserFollowing(userId, pageNum);
      
      if (response.success && response.data) {
        const newUsers = response.data.users;
        setUsers(prev => reset ? newUsers : [...prev, ...newUsers]);
        setHasMore(response.data.hasMore);
        setPage(pageNum);
        
        // Update following status
        const statusUpdate: { [key: string]: boolean } = {};
        newUsers.forEach(user => {
          statusUpdate[user.id] = user.isFollowing || false;
        });
        setFollowingStatus(prev => ({ ...prev, ...statusUpdate }));
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (targetUserId: string) => {
    if (followLoading[targetUserId]) return;
    
    setFollowLoading(prev => ({ ...prev, [targetUserId]: true }));
    try {
      const isCurrentlyFollowing = followingStatus[targetUserId];
      
      if (isCurrentlyFollowing) {
        console.log(`[FOLLOWERS-MODAL] Unfollowing user ${targetUserId}`);
        const response = await apiClient.unfollowUser(targetUserId);
        if (response.success) {
          setFollowingStatus(prev => ({ ...prev, [targetUserId]: false }));
        }
      } else {
        console.log(`[FOLLOWERS-MODAL] Following user ${targetUserId}`);
        const response = await apiClient.followUser(targetUserId);
        if (response.success) {
          setFollowingStatus(prev => ({ ...prev, [targetUserId]: true }));
        }
      }
    } catch (error) {
      console.error('Error updating follow status:', error);
    } finally {
      setFollowLoading(prev => ({ ...prev, [targetUserId]: false }));
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      loadUsers(page + 1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <Users size={20} className="text-purple-400" />
            <h2 className="text-xl font-bold text-white">
              {type === 'followers' ? `${username}'s Followers` : `${username} Following`}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-96">
          {users.length === 0 && !loading ? (
            <div className="text-center py-12">
              <Users size={48} className="text-gray-600 mx-auto mb-4" />
              <h3 className="text-gray-400 mb-2">
                {type === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
              </h3>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {users.map((user) => (
                <div key={user.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="gradient-border">
                      <img
                        src={user.profilePicture}
                        alt={user.username}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center space-x-1">
                        <h3 className="font-semibold text-white">{user.username}</h3>
                        {user.verified && (
                          <div className="text-blue-400">
                            <UserCheck size={16} />
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-400">
                        {user.followers > 0 && `${user.followers.toLocaleString()} followers`}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleFollow(user.id)}
                    disabled={followLoading[user.id]}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 flex items-center space-x-1 ${
                      followingStatus[user.id]
                        ? 'bg-gray-700 text-white hover:bg-gray-600'
                        : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {followLoading[user.id] ? (
                      <Loader size={16} className="animate-spin" />
                    ) : followingStatus[user.id] ? (
                      <UserCheck size={16} />
                    ) : (
                      <UserPlus size={16} />
                    )}
                    <span>
                      {followLoading[user.id] 
                        ? 'Loading...' 
                        : followingStatus[user.id] 
                          ? 'Following' 
                          : 'Follow'
                      }
                    </span>
                  </button>
                </div>
              ))}

              {/* Load More Button */}
              {hasMore && (
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className="w-full py-3 text-purple-400 hover:text-purple-300 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader size={20} className="animate-spin" />
                  ) : (
                    <span>Load More</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowersModal;