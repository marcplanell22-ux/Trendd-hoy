import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { contentService, ContentMetadata } from '../services/contentService';

interface ContentItem {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnail: string;
  caption: string;
  likes: number;
  views: number;
  shares: number;
  comments: number;
  createdAt: Date;
  isLiked?: boolean;
  trendScore: number;
  processingStatus?: 'uploading' | 'processing' | 'ready' | 'failed';
  processingProgress?: number;
  streamingUrls?: {
    [quality: string]: string;
  };
}

interface DataContextType {
  feed: ContentItem[];
  userContent: ContentItem[];
  loading: boolean;
  addContent: (content: Omit<ContentItem, 'id' | 'createdAt' | 'trendScore' | 'likes' | 'views' | 'shares' | 'comments' | 'isLiked'>) => void;
  likeContent: (contentId: string) => void;
  viewContent: (contentId: string) => void;
  shareContent: (contentId: string) => void;
  refreshFeed: () => void;
  uploadContent: (title: string, description: string, file: File) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const sampleContent: ContentItem[] = [
  {
    id: '1',
    userId: 'user1',
    username: 'tech_guru',
    userAvatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400',
    videoUrl: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800',
    thumbnail: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=400',
    caption: 'Amazing tech tips that will blow your mind! 🚀 #TechTips #Innovation',
    likes: 15420,
    views: 89532,
    shares: 1234,
    comments: 892,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    trendScore: 95.2
  },
  {
    id: '2',
    userId: 'user2',
    username: 'creative_soul',
    userAvatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400',
    videoUrl: 'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=800',
    thumbnail: 'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=400',
    caption: 'Creating art from everyday objects ✨ What do you see? #Art #Creative #Trending',
    likes: 23890,
    views: 156743,
    shares: 2156,
    comments: 1543,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    trendScore: 87.8
  },
  {
    id: '3',
    userId: 'user3',
    username: 'fitness_coach',
    userAvatar: 'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400',
    videoUrl: 'https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?w=800',
    thumbnail: 'https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?w=400',
    caption: '5-minute morning workout routine 💪 Start your day right! #Fitness #Health #Motivation',
    likes: 8734,
    views: 45632,
    shares: 892,
    comments: 456,
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
    trendScore: 72.4
  },
  {
    id: '4',
    userId: 'user4',
    username: 'food_explorer',
    userAvatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?w=400',
    videoUrl: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=800',
    thumbnail: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=400',
    caption: 'Street food adventure in Tokyo 🍜 This place is incredible! #Food #Travel #Tokyo',
    likes: 31245,
    views: 187234,
    shares: 3421,
    comments: 2134,
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
    trendScore: 91.7
  },
  {
    id: '5',
    userId: 'user5',
    username: 'music_maker',
    userAvatar: 'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?w=400',
    videoUrl: 'https://images.pexels.com/photos/1047442/pexels-photo-1047442.jpeg?w=800',
    thumbnail: 'https://images.pexels.com/photos/1047442/pexels-photo-1047442.jpeg?w=400',
    caption: 'Making beats from kitchen sounds 🎵 Creativity has no limits #Music #Creative #Beats',
    likes: 19876,
    views: 98765,
    shares: 1876,
    comments: 987,
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
    trendScore: 79.3
  }
];

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [feed, setFeed] = useState<ContentItem[]>([]);
  const [userContent, setUserContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingContent, setProcessingContent] = useState<Map<string, ContentMetadata>>(new Map());

  useEffect(() => {
    // Suscribirse a actualizaciones del content-service
    contentService.onContentUpdate((metadata: ContentMetadata) => {
      setProcessingContent(prev => {
        const updated = new Map(prev);
        updated.set(metadata.id, metadata);
        return updated;
      });

      // Si el contenido está listo, agregarlo al feed
      if (metadata.status === 'ready') {
        const contentItem: ContentItem = {
          id: metadata.id,
          userId: metadata.userId,
          username: 'You', // Se actualizaría con datos reales del usuario
          userAvatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?w=400',
          videoUrl: metadata.streamingUrls?.['1080p'] || metadata.originalUrl,
          thumbnail: metadata.streamingUrls?.['720p'] || metadata.originalUrl,
          caption: metadata.description,
          likes: 0,
          views: 1,
          shares: 0,
          comments: 0,
          createdAt: metadata.createdAt,
          trendScore: 100, // Contenido nuevo tiene alta puntuación inicial
          processingStatus: metadata.status,
          processingProgress: metadata.processingProgress,
          streamingUrls: metadata.streamingUrls
        };

        setFeed(prev => [contentItem, ...prev].sort((a, b) => b.trendScore - a.trendScore));
        setUserContent(prev => [contentItem, ...prev]);
      }
    });
  }, []);

  useEffect(() => {
    // Simulate loading feed
    setTimeout(() => {
      setFeed(sampleContent.sort((a, b) => b.trendScore - a.trendScore));
      setLoading(false);
    }, 1000);
  }, []);

  const calculateTrendScore = (content: ContentItem): number => {
    const weights = { view: 0.1, like: 1.0, share: 3.0, comment: 2.5 };
    let score = (content.views * weights.view) + 
                (content.likes * weights.like) + 
                (content.shares * weights.share) + 
                (content.comments * weights.comment);
    
    // Time decay - fresher content gets higher score
    const hoursOld = (Date.now() - content.createdAt.getTime()) / (1000 * 60 * 60);
    score = score / (hoursOld + 1);
    
    return Math.min(score / 1000, 100); // Normalize to 0-100
  };

  const addContent = (contentData: Omit<ContentItem, 'id' | 'createdAt' | 'trendScore' | 'likes' | 'views' | 'shares' | 'comments' | 'isLiked'>) => {
    const newContent: ContentItem = {
      ...contentData,
      id: `content_${Date.now()}`,
      likes: 0,
      views: 1,
      shares: 0,
      comments: 0,
      createdAt: new Date(),
      trendScore: 0
    };
    
    newContent.trendScore = calculateTrendScore(newContent);
    
    setFeed(prev => [newContent, ...prev].sort((a, b) => b.trendScore - a.trendScore));
    setUserContent(prev => [newContent, ...prev]);
  };

  const likeContent = (contentId: string) => {
    setFeed(prev => prev.map(item => {
      if (item.id === contentId) {
        const updated = { 
          ...item, 
          likes: item.isLiked ? item.likes - 1 : item.likes + 1,
          isLiked: !item.isLiked 
        };
        updated.trendScore = calculateTrendScore(updated);
        return updated;
      }
      return item;
    }).sort((a, b) => b.trendScore - a.trendScore));
  };

  const viewContent = (contentId: string) => {
    setFeed(prev => prev.map(item => {
      if (item.id === contentId) {
        const updated = { ...item, views: item.views + 1 };
        updated.trendScore = calculateTrendScore(updated);
        return updated;
      }
      return item;
    }));
  };

  const shareContent = (contentId: string) => {
    setFeed(prev => prev.map(item => {
      if (item.id === contentId) {
        const updated = { ...item, shares: item.shares + 1 };
        updated.trendScore = calculateTrendScore(updated);
        return updated;
      }
      return item;
    }).sort((a, b) => b.trendScore - a.trendScore));
  };

  const refreshFeed = () => {
    setLoading(true);
    setTimeout(() => {
      // Simulate fetching new content
      setFeed(prev => [...prev].sort((a, b) => b.trendScore - a.trendScore));
      setLoading(false);
    }, 1000);
  };

  const uploadContent = async (title: string, description: string, file: File): Promise<void> => {
    try {
      // Usar el content-service para subir el contenido
      const userId = 'current-user-id'; // Se obtendría del AuthContext
      await contentService.uploadContent(userId, title, description, file);
    } catch (error) {
      console.error('Error uploading content:', error);
      throw error;
    }
  };

  return (
    <DataContext.Provider value={{
      feed,
      userContent,
      loading,
      addContent,
      likeContent,
      viewContent,
      shareContent,
      refreshFeed,
      uploadContent
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};