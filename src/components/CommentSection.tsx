import React, { useState, useEffect } from 'react';
import { Send, Trash2, MessageCircle, Loader, Heart } from 'lucide-react';
import { apiClient, Comment } from '../services/apiClient';

interface CommentSectionProps {
  contentId: string;
  isVisible: boolean;
  onClose?: () => void;
  initialCommentsCount?: number;
}

const CommentSection: React.FC<CommentSectionProps> = ({
  contentId,
  isVisible,
  onClose,
  initialCommentsCount = 0
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isVisible && comments.length === 0) {
      loadComments(0, true);
    }
  }, [isVisible, contentId]);

  const loadComments = async (pageNum: number, reset = false) => {
    if (loading) return;

    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.getComments(contentId, pageNum);
      if (response.success && response.data) {
        const newComments = response.data.comments;
        setComments(prev => reset ? newComments : [...prev, ...newComments]);
        setHasMore(response.data.hasMore);
        setPage(pageNum);
      } else {
        setError(response.error || 'Failed to load comments');
      }
    } catch (err) {
      setError('Network error occurred');
      console.error('Error loading comments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || posting) return;

    setPosting(true);
    setError(null);

    try {
      const response = await apiClient.postComment(contentId, newComment.trim());
      if (response.success && response.data) {
        // Add comment optimistically to the end (newest)
        setComments(prev => [...prev, response.data!]);
        setNewComment('');
      } else {
        setError(response.error || 'Failed to post comment');
      }
    } catch (err) {
      setError('Failed to post comment');
      console.error('Error posting comment:', err);
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const response = await apiClient.deleteComment(commentId);
      if (response.success) {
        setComments(prev => prev.filter(comment => comment.id !== commentId));
      } else {
        setError(response.error || 'Failed to delete comment');
      }
    } catch (err) {
      setError('Failed to delete comment');
      console.error('Error deleting comment:', err);
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      loadComments(page + 1);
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

  if (!isVisible) return null;

  return (
    <div className="bg-gray-900/95 backdrop-blur-lg border-t border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <MessageCircle size={20} className="text-purple-400" />
          <h3 className="text-lg font-semibold text-white">
            Comments {comments.length > 0 && `(${comments.length})`}
          </h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-500/20 border-b border-red-500/30">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Comments List */}
      <div className="max-h-96 overflow-y-auto">
        {comments.length === 0 && !loading ? (
          <div className="text-center py-12">
            <MessageCircle size={48} className="text-gray-600 mx-auto mb-4" />
            <h3 className="text-gray-400 mb-2">No comments yet</h3>
            <p className="text-gray-500 text-sm">Be the first to share your thoughts!</p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="flex space-x-3">
                <div className="gradient-border flex-shrink-0">
                  <img
                    src={comment.userAvatar}
                    alt={comment.username}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="bg-gray-800/50 rounded-2xl px-3 py-2">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-semibold text-white text-sm">
                        {comment.username}
                      </span>
                      <span className="text-gray-500 text-xs">
                        {formatTimeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-gray-200 text-sm leading-relaxed break-words">
                      {comment.commentText}
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-4 mt-2 ml-3">
                    <button className="flex items-center space-x-1 text-gray-500 hover:text-red-400 transition-colors">
                      <Heart size={14} />
                      <span className="text-xs">Like</span>
                    </button>
                    
                    {comment.isOwn && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="flex items-center space-x-1 text-gray-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={14} />
                        <span className="text-xs">Delete</span>
                      </button>
                    )}
                  </div>
                </div>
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
                  <Loader size={16} className="animate-spin" />
                ) : (
                  <span>Load more comments</span>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Comment Form */}
      <form onSubmit={handlePostComment} className="p-4 border-t border-gray-700">
        <div className="flex space-x-3">
          <div className="gradient-border flex-shrink-0">
            <img
              src="https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?w=400"
              alt="Your avatar"
              className="w-8 h-8 rounded-full object-cover"
            />
          </div>
          
          <div className="flex-1">
            <div className="flex space-x-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                maxLength={500}
                className="flex-1 bg-gray-800/50 border border-gray-600 rounded-full px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 text-sm"
              />
              <button
                type="submit"
                disabled={!newComment.trim() || posting}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
              >
                {posting ? (
                  <Loader size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
              </button>
            </div>
            
            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
              <span>{newComment.length}/500 characters</span>
              {newComment.trim() && (
                <span className="text-purple-400">Press Enter or click Send</span>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CommentSection;