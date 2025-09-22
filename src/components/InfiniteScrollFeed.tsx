import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, TrendingUp, Loader, Zap, BarChart3, Brain } from 'lucide-react';
import { apiClient, ContentItem } from '../services/apiClient';
import ContentCard from './ContentCard';
import { useAuth } from '../contexts/AuthContext';

interface InfiniteScrollFeedProps {
  className?: string;
}

const InfiniteScrollFeed: React.FC<InfiniteScrollFeedProps> = ({ className = '' }) => {
  const { user } = useAuth();
  // Estados de carga y error según especificación
  const [feedItems, setFeedItems] = useState<ContentItem[]>([]); // Asegurar que siempre sea array
  const [isLoading, setIsLoading] = useState(true); // Empezar en true
  const [error, setError] = useState<string | null>(null);
  
  // Estados adicionales para funcionalidad completa
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | undefined>();

  const loadInitialFeed = async () => {
    if (!user) {
      setError("Usuario no autenticado");
      setIsLoading(false);
      return;
    }

    setIsLoading(true); // Establecer loading
    setError(null);
    
    try {
      const response = await apiClient.getFeed(user.id, undefined, 10);
      
      if (response.success && response.data) {
        // Asegurar que siempre sea un array
        const content = Array.isArray(response.data.content) ? response.data.content : [];
        setFeedItems(content);
        setNextCursor(response.data.nextCursor);
        setHasMore(response.data.hasMore || false);
        setError(null);
      } else {
        setError("No se pudo cargar el feed. Inténtalo de nuevo.");
        setFeedItems([]); // Asegurar array vacío en caso de error
      }
    } catch (err) {
      setError("Error de conexión. Verifica tu internet.");
      setFeedItems([]); // Asegurar array vacío en caso de error
      console.error('Error loading feed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore || !nextCursor || !user) return;
    
    setLoadingMore(true);
    try {
      const response = await apiClient.getFeed(user.id, nextCursor, 10);
      
      if (response.success && response.data) {
        // Asegurar que ambos sean arrays antes del spread
        const newContent = Array.isArray(response.data.content) ? response.data.content : [];
        setFeedItems(prev => {
          const currentItems = Array.isArray(prev) ? prev : [];
          return [...currentItems, ...newContent];
        });
        setNextCursor(response.data.nextCursor);
        setHasMore(response.data.hasMore || false);
      }
    } catch (err) {
      console.error('Error loading more content:', err);
      // Don't set error for loadMore failures, just log them
    } finally {
      setLoadingMore(false);
    }
  };

  const handleRefresh = async () => {
    if (!user) {
      setError("Usuario no autenticado");
      return;
    }

    setRefreshing(true);
    setError(null);
    
    try {
      const response = await apiClient.getFeed(user.id, undefined, 10);
      
      if (response.success && response.data) {
        // Asegurar que siempre sea un array
        const content = Array.isArray(response.data.content) ? response.data.content : [];
        setFeedItems(content);
        setNextCursor(response.data.nextCursor);
        setHasMore(response.data.hasMore || false);
        setError(null);
      } else {
        setError("No se pudo actualizar el feed.");
        setFeedItems([]); // Mantener array vacío en caso de error
      }
    } catch (err) {
      setError("Error de conexión al actualizar.");
      setFeedItems([]); // Mantener array vacío en caso de error
      console.error('Error refreshing feed:', err);
    } finally {
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadInitialFeed();
  }, []);

  // Infinite scroll handler
  useEffect(() => {
    if (isLoading || error) return; // Don't add scroll listener if loading or error

    const handleScroll = () => {
      if (loadingMore || !hasMore || !nextCursor) return;

      const scrollTop = document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = document.documentElement.clientHeight;
      
      if (scrollTop + clientHeight >= scrollHeight - 1000) {
        loadMore();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoading, error, loadingMore, hasMore, nextCursor]);

  // --- LÓGICA DE RENDERIZADO CONDICIONAL ---

  // SI isLoading es true: Muestra indicador de carga
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
            <Brain size={24} className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-purple-400" />
          </div>
          <p className="text-gray-400 text-lg">Cargando tendencias...</p>
          <p className="text-gray-500 text-sm mt-2">Personalizando tu feed</p>
        </div>
      </div>
    );
  }

  // SI error tiene un valor: Muestra mensaje de error
  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center p-6">
          <TrendingUp size={48} className="text-gray-600 mx-auto mb-4" />
          <h2 className="text-xl text-gray-400 mb-2">¡Oops! Algo salió mal</h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={loadInitialFeed}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
          >
            Intentar de nuevo
          </button>
        </div>
      </div>
    );
  }

  // Funciones de interacción con contenido
  const handleViewContent = async (contentId: string) => {
    try {
      await apiClient.recordView(contentId);
      // Asegurar que prev sea array antes de map
      setFeedItems(prev => {
        if (!Array.isArray(prev)) return [];
        return prev.map(item => 
          item.id === contentId 
            ? { ...item, views: item.views + 1 }
            : item
        );
      });
    } catch (err) {
      console.error('Error recording view:', err);
    }
  };

  const handleLikeContent = async (contentId: string) => {
    try {
      const response = await apiClient.likeContent(contentId);
      if (response.success) {
        // Asegurar que prev sea array antes de map
        setFeedItems(prev => {
          if (!Array.isArray(prev)) return [];
          return prev.map(item => {
            if (item.id === contentId) {
              return {
                ...item,
                likes: item.isLiked ? item.likes - 1 : item.likes + 1,
                isLiked: !item.isLiked
              };
            }
            return item;
          });
        });
      }
    } catch (err) {
      console.error('Error liking content:', err);
    }
  };

  const handleShareContent = async (contentId: string) => {
    try {
      const response = await apiClient.shareContent(contentId);
      if (response.success) {
        // Asegurar que prev sea array antes de map
        setFeedItems(prev => {
          if (!Array.isArray(prev)) return [];
          return prev.map(item => 
            item.id === contentId 
              ? { ...item, shares: item.shares + 1 }
              : item
          );
        });
      }
    } catch (err) {
      console.error('Error sharing content:', err);
    }
  };

  // SOLO SI no está cargando y no hay errores: Renderizar el feed
  // Verificación adicional de seguridad para evitar errores .map
  const safeFeedItems = Array.isArray(feedItems) ? feedItems : [];

  return (
    <div className={`max-w-md mx-auto bg-black min-h-screen ${className}`}>
      {/* Feed Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2">
              <Brain className="text-purple-400" size={20} />
              <TrendingUp className="text-purple-400" size={24} />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Tendencias
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 text-xs text-gray-400">
              <BarChart3 size={14} />
              <span className="hidden sm:inline">ML v2.0</span>
            </div>
            <button 
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
              title="Refresh personalized feed"
            >
              <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Feed Content */}
      <div className="pb-20">
        {safeFeedItems.length === 0 ? (
          <div className="flex items-center justify-center min-h-96">
            <div className="text-center">
              <TrendingUp size={48} className="text-gray-600 mx-auto mb-4" />
              <h2 className="text-xl text-gray-400 mb-2">No hay contenido disponible</h2>
              <p className="text-gray-500">¡Tu feed personalizado aparecerá pronto!</p>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-6">
            {safeFeedItems.map((item, index) => (
              <ContentCard 
                key={`${item.id}-${index}`}
                content={item}
                onView={() => handleViewContent(item.id)}
                onLike={() => handleLikeContent(item.id)}
                onShare={() => handleShareContent(item.id)}
              />
            ))}
            
            {/* Loading more indicator */}
            {loadingMore && (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center space-x-2 text-gray-500">
                  <Loader size={20} className="animate-spin text-purple-400" />
                  <span>Cargando más contenido...</span>
                </div>
              </div>
            )}
            
            {/* End of content indicator */}
            {!hasMore && safeFeedItems.length > 0 && (
              <div className="text-center py-8">
                <div className="inline-flex items-center space-x-2 text-gray-500">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                  <span className="ml-2">¡Ya viste todo!</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default InfiniteScrollFeed;