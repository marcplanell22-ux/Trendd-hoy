import React, { useState, useEffect } from 'react';
import { Bell, User, MessageCircle, Heart, Clock, Loader, RefreshCw } from 'lucide-react';
import { apiClient, Notification } from '../services/apiClient';

interface NotificationPanelProps {
  onClose: () => void;
  onNotificationsRead: () => void;
}

const NotificationPanel: React.FC<NotificationPanelProps> = ({ onClose, onNotificationsRead }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await apiClient.getNotifications(0, 10);
      if (response.success && response.data) {
        setNotifications(response.data.notifications);
        setHasMore(response.data.hasMore);
        setError(null);
      } else {
        setError(response.error || 'Failed to load notifications');
      }
    } catch (err) {
      setError('Network error occurred');
      console.error('Error loading notifications:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_follower':
        return <User size={16} className="text-purple-400" />;
      case 'new_comment':
        return <MessageCircle size={16} className="text-blue-400" />;
      case 'new_like':
        return <Heart size={16} className="text-red-400" />;
      default:
        return <Bell size={16} className="text-gray-400" />;
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d`;
    
    return date.toLocaleDateString();
  };

  const handleRefresh = () => {
    loadNotifications(true);
  };

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-80 max-h-96 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <Bell size={20} className="text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Notifications</h3>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
            title="Refresh notifications"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
          
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-h-80 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader size={24} className="animate-spin text-purple-500 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">Loading notifications...</p>
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <Bell size={48} className="text-gray-600 mx-auto mb-4" />
            <h3 className="text-gray-400 mb-2">Failed to load</h3>
            <p className="text-gray-500 text-sm px-4">{error}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12">
            <Bell size={48} className="text-gray-600 mx-auto mb-4" />
            <h3 className="text-gray-400 mb-2">No notifications</h3>
            <p className="text-gray-500 text-sm">You're all caught up!</p>
          </div>
        ) : (
          <div className="p-2">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex items-start space-x-3 p-3 rounded-xl transition-colors hover:bg-gray-800/50 ${
                  !notification.isRead ? 'bg-purple-500/10 border-l-2 border-purple-500' : ''
                }`}
              >
                <div className="gradient-border flex-shrink-0">
                  <img
                    src={notification.actorAvatar}
                    alt={notification.actorUsername}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    {getNotificationIcon(notification.type)}
                    <span className="text-white text-sm font-medium">
                      {notification.actorUsername}
                    </span>
                    <div className="flex items-center space-x-1 text-gray-500">
                      <Clock size={12} />
                      <span className="text-xs">
                        {formatTimeAgo(notification.createdAt)}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {notification.message}
                  </p>
                </div>
                
                {!notification.isRead && (
                  <div className="w-2 h-2 bg-purple-500 rounded-full flex-shrink-0 mt-2"></div>
                )}
              </div>
            ))}
            
            {hasMore && (
              <div className="text-center py-3">
                <button 
                  onClick={() => loadNotifications()}
                  className="text-purple-400 hover:text-purple-300 text-sm transition-colors"
                >
                  View more notifications
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationPanel;