// Notification Service V1 - Simulación del microservicio de notificaciones (Go)
import { apiClient } from './apiClient';

export interface NotificationEvent {
  type: 'user.followed' | 'comment.posted' | 'content.liked';
  actorUserId: string;
  recipientUserId: string;
  entityId?: string;
  timestamp: Date;
  metadata?: {
    contentId?: string;
    commentId?: string;
    contentTitle?: string;
    actorUsername?: string;
  };
}

export interface Notification {
  id: string;
  recipientUserId: string;
  actorUserId: string;
  actorUsername: string;
  actorAvatar: string;
  type: 'new_follower' | 'new_comment' | 'new_like';
  entityId?: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationResponse {
  notifications: Notification[];
  unreadCount: number;
  hasMore: boolean;
  nextCursor?: string;
}

// Simulación del notification-service (Go con Gin)
class NotificationService {
  private notifications: Map<string, Notification[]> = new Map();
  private eventBus: EventTarget = new EventTarget();
  private kafka: KafkaSimulator = new KafkaSimulator();

  constructor() {
    // Simular consumidor de Kafka
    this.setupKafkaConsumers();
  }

  // Simular consumidor de Kafka que escucha eventos
  private setupKafkaConsumers() {
    // Consumidor para user.followed
    this.kafka.subscribe('user.followed', (event: NotificationEvent) => {
      console.log(`[NOTIFICATION-SERVICE] Consumed user.followed event:`, event);
      this.createNotification({
        recipientUserId: event.recipientUserId,
        actorUserId: event.actorUserId,
        type: 'new_follower',
        message: `${event.metadata?.actorUsername || 'Someone'} started following you`,
        entityId: event.entityId,
        createdAt: event.timestamp
      });
    });

    // Consumidor para comment.posted
    this.kafka.subscribe('comment.posted', (event: NotificationEvent) => {
      console.log(`[NOTIFICATION-SERVICE] Consumed comment.posted event:`, event);
      this.createNotification({
        recipientUserId: event.recipientUserId,
        actorUserId: event.actorUserId,
        type: 'new_comment',
        message: `${event.metadata?.actorUsername || 'Someone'} commented on your post`,
        entityId: event.entityId,
        createdAt: event.timestamp
      });
    });

    // Consumidor para content.liked
    this.kafka.subscribe('content.liked', (event: NotificationEvent) => {
      console.log(`[NOTIFICATION-SERVICE] Consumed content.liked event:`, event);
      this.createNotification({
        recipientUserId: event.recipientUserId,
        actorUserId: event.actorUserId,
        type: 'new_like',
        message: `${event.metadata?.actorUsername || 'Someone'} liked your post`,
        entityId: event.entityId,
        createdAt: event.timestamp
      });
    });
  }

  // Crear notificación en la base de datos (simulado)
  private async createNotification(data: {
    recipientUserId: string;
    actorUserId: string;
    type: 'new_follower' | 'new_comment' | 'new_like';
    message: string;
    entityId?: string;
    createdAt: Date;
  }) {
    const notification: Notification = {
      id: `notification_${Date.now()}_${Math.random().toString(36)}`,
      recipientUserId: data.recipientUserId,
      actorUserId: data.actorUserId,
      actorUsername: this.getRandomUsername(),
      actorAvatar: this.getRandomAvatar(),
      type: data.type,
      entityId: data.entityId,
      message: data.message,
      isRead: false,
      createdAt: data.createdAt
    };

    // Guardar en "base de datos" simulada
    const userNotifications = this.notifications.get(data.recipientUserId) || [];
    userNotifications.unshift(notification); // Añadir al principio (más recientes primero)
    this.notifications.set(data.recipientUserId, userNotifications);

    console.log(`[NOTIFICATION-SERVICE] Created notification: ${notification.type} for user ${data.recipientUserId}`);

    // Notificar cambios para actualizaciones en tiempo real
    this.eventBus.dispatchEvent(new CustomEvent('notification.created', { 
      detail: { notification, recipientUserId: data.recipientUserId }
    }));
  }

  // GET /api/v1/notifications - Obtener notificaciones del usuario
  async getUserNotifications(userId: string, page: number = 0, limit: number = 20): Promise<NotificationResponse> {
    await new Promise(resolve => setTimeout(resolve, 200)); // Simular latencia de red

    const userNotifications = this.notifications.get(userId) || [];
    const startIndex = page * limit;
    const endIndex = startIndex + limit;
    
    const paginatedNotifications = userNotifications.slice(startIndex, endIndex);
    const unreadCount = userNotifications.filter(n => !n.isRead).length;

    return {
      notifications: paginatedNotifications,
      unreadCount,
      hasMore: endIndex < userNotifications.length,
      nextCursor: endIndex < userNotifications.length ? `cursor_${endIndex}` : undefined
    };
  }

  // POST /api/v1/notifications/mark-as-read - Marcar como leídas
  async markAllAsRead(userId: string): Promise<{ success: boolean; markedCount: number }> {
    await new Promise(resolve => setTimeout(resolve, 100));

    const userNotifications = this.notifications.get(userId) || [];
    let markedCount = 0;

    userNotifications.forEach(notification => {
      if (!notification.isRead) {
        notification.isRead = true;
        markedCount++;
      }
    });

    console.log(`[NOTIFICATION-SERVICE] Marked ${markedCount} notifications as read for user ${userId}`);

    // Notificar cambios
    this.eventBus.dispatchEvent(new CustomEvent('notifications.marked_read', { 
      detail: { userId, markedCount }
    }));

    return { success: true, markedCount };
  }

  // GET /api/v1/notifications/unread-count - Conteo de no leídas
  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const userNotifications = this.notifications.get(userId) || [];
    const count = userNotifications.filter(n => !n.isRead).length;
    return { count };
  }

  // API pública para suscribirse a notificaciones nuevas
  onNotificationCreated(callback: (notification: Notification, recipientUserId: string) => void) {
    this.eventBus.addEventListener('notification.created', (event: any) => {
      callback(event.detail.notification, event.detail.recipientUserId);
    });
  }

  // API pública para suscribirse a cambios de "marcado como leído"
  onNotificationsMarkedRead(callback: (userId: string, markedCount: number) => void) {
    this.eventBus.addEventListener('notifications.marked_read', (event: any) => {
      callback(event.detail.userId, event.detail.markedCount);
    });
  }

  // Método público para que otros servicios publiquen eventos
  publishEvent(event: NotificationEvent) {
    this.kafka.publish(event.type, event);
  }

  // Generar datos de muestra iniciales
  async seedInitialNotifications(userId: string) {
    const sampleNotifications = [
      {
        recipientUserId: userId,
        actorUserId: 'user_tech_guru',
        type: 'new_follower' as const,
        message: 'tech_guru started following you',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      },
      {
        recipientUserId: userId,
        actorUserId: 'user_creative_soul',
        type: 'new_comment' as const,
        message: 'creative_soul commented on your post',
        entityId: 'content_123',
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000) // 4 hours ago
      },
      {
        recipientUserId: userId,
        actorUserId: 'user_fitness_coach',
        type: 'new_like' as const,
        message: 'fitness_coach liked your post',
        entityId: 'content_456',
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000) // 6 hours ago
      }
    ];

    for (const notificationData of sampleNotifications) {
      await this.createNotification(notificationData);
    }

    console.log(`[NOTIFICATION-SERVICE] Seeded ${sampleNotifications.length} notifications for user ${userId}`);
  }

  private getRandomUsername(): string {
    const usernames = ['tech_guru', 'creative_soul', 'fitness_coach', 'food_explorer', 'music_maker', 'travel_junkie'];
    return usernames[Math.floor(Math.random() * usernames.length)];
  }

  private getRandomAvatar(): string {
    const avatars = [
      'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400',
      'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400',
      'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400',
      'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?w=400'
    ];
    return avatars[Math.floor(Math.random() * avatars.length)];
  }
}

// Simulador de Kafka para desarrollo
class KafkaSimulator {
  private topics: Map<string, ((event: NotificationEvent) => void)[]> = new Map();

  subscribe(topic: string, handler: (event: NotificationEvent) => void) {
    const handlers = this.topics.get(topic) || [];
    handlers.push(handler);
    this.topics.set(topic, handlers);
    console.log(`[KAFKA] Subscribed to topic: ${topic}`);
  }

  publish(topic: string, event: NotificationEvent) {
    const handlers = this.topics.get(topic) || [];
    console.log(`[KAFKA] Publishing to topic ${topic}:`, event);
    
    // Simular propagación asíncrona de eventos
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[KAFKA] Error in handler for topic ${topic}:`, error);
        }
      });
    }, 10); // 10ms delay para simular propagación de red
  }
}

// Singleton instance
export const notificationService = new NotificationService();