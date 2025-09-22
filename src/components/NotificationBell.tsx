import React, { useState, useEffect, useRef } from 'react';
import { Bell, Loader } from 'lucide-react';
import { apiClient, Notification } from '../services/apiClient';
import NotificationPanel from './NotificationPanel';

const NotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadUnreadCount();
    
    // Poll for unread count every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        panelRef.current && 
        bellRef.current &&
        !panelRef.current.contains(event.target as Node) &&
        !bellRef.current.contains(event.target as Node)
      ) {
        setShowPanel(false);
      }
    };

    if (showPanel) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showPanel]);

  const loadUnreadCount = async () => {
    try {
      const response = await apiClient.getUnreadNotificationsCount();
      if (response.success && response.data) {
        setUnreadCount(response.data.count);
        setError(null);
      }
    } catch (err) {
      setError('Failed to load notifications');
      console.error('Error loading unread count:', err);
    }
  };

  const handleBellClick = async () => {
    if (loading) return;

    setShowPanel(!showPanel);
    
    // Mark as read when opening panel
    if (!showPanel && unreadCount > 0) {
      setLoading(true);
      try {
        const response = await apiClient.markNotificationsAsRead();
        if (response.success) {
          setUnreadCount(0);
        }
      } catch (err) {
        console.error('Error marking notifications as read:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleNotificationsRead = () => {
    setUnreadCount(0);
  };

  return (
    <div className="relative">
      <button 
        ref={bellRef}
        onClick={handleBellClick}
        disabled={loading}
        className={`relative p-2 transition-colors disabled:opacity-50 ${
          showPanel 
            ? 'text-purple-400' 
            : 'text-gray-400 hover:text-white'
        }`}
        title="Notifications"
      >
        {loading ? (
          <Loader size={24} className="animate-spin" />
        ) : (
          <Bell size={24} />
        )}
        
        {unreadCount > 0 && !loading && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center px-1 animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {showPanel && (
        <div ref={panelRef} className="absolute right-0 top-12 z-50">
          <NotificationPanel 
            onClose={() => setShowPanel(false)}
            onNotificationsRead={handleNotificationsRead}
          />
        </div>
      )}
    </div>
  );
};

export default NotificationBell;