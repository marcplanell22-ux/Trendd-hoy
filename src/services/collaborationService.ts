// Collaboration Service V1 - Gestión de proyectos colaborativos entre creadores
import { apiClient } from './apiClient';
import { notificationService, NotificationEvent } from './notificationService';

export interface CollabProject {
  id: string;
  title: string;
  description?: string;
  ownerUserId: string;
  ownerUsername: string;
  ownerAvatar: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
  members?: CollabMember[];
}

export interface CollabMember {
  projectId: string;
  userId: string;
  username: string;
  userAvatar: string;
  role: string;
  status: 'invited' | 'accepted' | 'declined';
  invitedAt: Date;
  respondedAt?: Date;
}

export interface CollabInvite {
  projectId: string;
  projectTitle: string;
  ownerUsername: string;
  ownerAvatar: string;
  role: string;
  invitedAt: Date;
  status: 'invited';
}

export interface CreateProjectRequest {
  title: string;
  description?: string;
}

export interface InviteUserRequest {
  userId: string;
  role: string;
}

export interface RespondInviteRequest {
  action: 'accept' | 'decline';
}

// Simulación del collaboration-service (Go con Gin)
class CollaborationService {
  private projects: Map<string, CollabProject> = new Map();
  private members: Map<string, CollabMember[]> = new Map(); // projectId -> members
  private userInvites: Map<string, CollabInvite[]> = new Map(); // userId -> invites
  private eventBus: EventTarget = new EventTarget();
  private kafka: CollabKafkaSimulator = new CollabKafkaSimulator();

  constructor() {
    this.setupEventHandlers();
    this.seedInitialData();
  }

  // Configurar manejadores de eventos
  private setupEventHandlers() {
    // Escuchar eventos de proyectos completados para generar contenido
    this.kafka.subscribe('collab.completed', (event: any) => {
      console.log(`[COLLABORATION-SERVICE] Project completed:`, event);
      this.handleProjectCompletion(event);
    });
  }

  // POST /api/v1/collabs/projects - Crear proyecto de colaboración
  async createProject(ownerUserId: string, request: CreateProjectRequest): Promise<CollabProject> {
    console.log(`[COLLABORATION-SERVICE] Creating project for user ${ownerUserId}:`, request);
    
    const project: CollabProject = {
      id: `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: request.title,
      description: request.description,
      ownerUserId,
      ownerUsername: this.getRandomUsername(), // En producción vendría de la BD
      ownerAvatar: this.getRandomAvatar(),
      status: 'open',
      createdAt: new Date(),
      updatedAt: new Date(),
      memberCount: 1 // El owner cuenta como miembro
    };

    this.projects.set(project.id, project);
    this.members.set(project.id, []); // Inicializar lista de miembros

    console.log(`[COLLABORATION-SERVICE] Project created: ${project.id} - ${project.title}`);
    
    // Publicar evento
    this.kafka.publish('collab.created', {
      projectId: project.id,
      ownerUserId,
      title: project.title,
      timestamp: new Date()
    });

    return project;
  }

  // POST /api/v1/collabs/projects/{projectId}/invite - Invitar usuario
  async inviteUser(projectId: string, inviterUserId: string, request: InviteUserRequest): Promise<void> {
    console.log(`[COLLABORATION-SERVICE] Inviting user ${request.userId} to project ${projectId} as ${request.role}`);
    
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    if (project.ownerUserId !== inviterUserId) {
      throw new Error('Only project owner can invite users');
    }

    // Verificar si ya está invitado
    const existingMembers = this.members.get(projectId) || [];
    const existingMember = existingMembers.find(m => m.userId === request.userId);
    if (existingMember) {
      throw new Error('User already invited or member of this project');
    }

    // Crear invitación
    const member: CollabMember = {
      projectId,
      userId: request.userId,
      username: this.getRandomUsername(), // En producción vendría de la BD
      userAvatar: this.getRandomAvatar(),
      role: request.role,
      status: 'invited',
      invitedAt: new Date()
    };

    // Añadir a miembros del proyecto
    existingMembers.push(member);
    this.members.set(projectId, existingMembers);

    // Añadir a invitaciones del usuario
    const invite: CollabInvite = {
      projectId,
      projectTitle: project.title,
      ownerUsername: project.ownerUsername,
      ownerAvatar: project.ownerAvatar,
      role: request.role,
      invitedAt: new Date(),
      status: 'invited'
    };

    const userInvites = this.userInvites.get(request.userId) || [];
    userInvites.push(invite);
    this.userInvites.set(request.userId, userInvites);

    console.log(`[COLLABORATION-SERVICE] Invitation sent to ${request.userId} for project ${project.title}`);

    // Publicar evento para notificaciones
    this.kafka.publish('collab.invited', {
      projectId,
      inviterUserId,
      inviteeUserId: request.userId,
      projectTitle: project.title,
      role: request.role,
      timestamp: new Date()
    });

    // Crear notificación
    const notificationEvent: NotificationEvent = {
      type: 'user.followed', // Reutilizamos el tipo por simplicidad
      actorUserId: inviterUserId,
      recipientUserId: request.userId,
      timestamp: new Date(),
      metadata: {
        actorUsername: project.ownerUsername,
        projectTitle: project.title,
        role: request.role,
        type: 'collaboration_invite'
      }
    };
    notificationService.publishEvent(notificationEvent);
  }

  // GET /api/v1/collabs/invites - Obtener invitaciones del usuario
  async getUserInvites(userId: string): Promise<CollabInvite[]> {
    console.log(`[COLLABORATION-SERVICE] Getting invites for user ${userId}`);
    
    const invites = this.userInvites.get(userId) || [];
    
    // Filtrar solo invitaciones pendientes
    const pendingInvites = invites.filter(invite => invite.status === 'invited');
    
    console.log(`[COLLABORATION-SERVICE] Found ${pendingInvites.length} pending invites for user ${userId}`);
    return pendingInvites;
  }

  // POST /api/v1/collabs/invites/{projectId}/respond - Responder invitación
  async respondToInvite(projectId: string, userId: string, request: RespondInviteRequest): Promise<void> {
    console.log(`[COLLABORATION-SERVICE] User ${userId} responding to project ${projectId}: ${request.action}`);
    
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    // Actualizar estado del miembro
    const members = this.members.get(projectId) || [];
    const member = members.find(m => m.userId === userId);
    
    if (!member || member.status !== 'invited') {
      throw new Error('Invitation not found or already responded');
    }

    member.status = request.action === 'accept' ? 'accepted' : 'declined';
    member.respondedAt = new Date();

    // Actualizar contador de miembros si aceptó
    if (request.action === 'accept') {
      project.memberCount++;
      project.status = 'in_progress';
      this.projects.set(projectId, project);
    }

    // Remover de invitaciones pendientes del usuario
    const userInvites = this.userInvites.get(userId) || [];
    const filteredInvites = userInvites.filter(invite => invite.projectId !== projectId);
    this.userInvites.set(userId, filteredInvites);

    console.log(`[COLLABORATION-SERVICE] User ${userId} ${request.action}ed invitation to ${project.title}`);

    // Publicar evento
    this.kafka.publish('collab.responded', {
      projectId,
      userId,
      action: request.action,
      projectTitle: project.title,
      timestamp: new Date()
    });

    // Notificar al owner del proyecto
    if (request.action === 'accept') {
      const notificationEvent: NotificationEvent = {
        type: 'user.followed', // Reutilizamos el tipo por simplicidad
        actorUserId: userId,
        recipientUserId: project.ownerUserId,
        timestamp: new Date(),
        metadata: {
          actorUsername: member.username,
          projectTitle: project.title,
          type: 'collaboration_accepted'
        }
      };
      notificationService.publishEvent(notificationEvent);
    }
  }

  // GET /api/v1/collabs/projects - Obtener proyectos del usuario
  async getUserProjects(userId: string): Promise<CollabProject[]> {
    console.log(`[COLLABORATION-SERVICE] Getting projects for user ${userId}`);
    
    const userProjects: CollabProject[] = [];
    
    // Proyectos como owner
    for (const [projectId, project] of this.projects.entries()) {
      if (project.ownerUserId === userId) {
        const projectWithMembers = { ...project };
        projectWithMembers.members = this.members.get(projectId) || [];
        userProjects.push(projectWithMembers);
      }
    }
    
    // Proyectos como miembro
    for (const [projectId, members] of this.members.entries()) {
      const member = members.find(m => m.userId === userId && m.status === 'accepted');
      if (member) {
        const project = this.projects.get(projectId);
        if (project) {
          const projectWithMembers = { ...project };
          projectWithMembers.members = members;
          userProjects.push(projectWithMembers);
        }
      }
    }
    
    // Ordenar por fecha de actualización
    userProjects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    
    console.log(`[COLLABORATION-SERVICE] Found ${userProjects.length} projects for user ${userId}`);
    return userProjects;
  }

  // Completar proyecto y generar contenido colaborativo
  async completeProject(projectId: string, ownerUserId: string): Promise<void> {
    console.log(`[COLLABORATION-SERVICE] Completing project ${projectId}`);
    
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    if (project.ownerUserId !== ownerUserId) {
      throw new Error('Only project owner can complete project');
    }

    project.status = 'completed';
    project.updatedAt = new Date();
    this.projects.set(projectId, project);

    // Publicar evento de proyecto completado
    this.kafka.publish('collab.completed', {
      projectId,
      ownerUserId,
      title: project.title,
      memberCount: project.memberCount,
      timestamp: new Date()
    });
  }

  // Manejar finalización de proyecto
  private handleProjectCompletion(event: any) {
    console.log(`[COLLABORATION-SERVICE] Handling project completion for ${event.projectId}`);
    
    // Aquí se podría integrar con el content-service para crear contenido colaborativo
    // Por ejemplo, combinar videos de diferentes miembros en una colaboración
  }

  // Datos de muestra iniciales
  private seedInitialData() {
    // Crear algunos proyectos de ejemplo
    const sampleProjects = [
      {
        ownerUserId: 'user_tech_guru',
        title: 'Tech Review Collaboration',
        description: 'Looking for editors and voice-over artists for tech reviews'
      },
      {
        ownerUserId: 'user_creative_soul',
        title: 'Art Challenge Collab',
        description: 'Creating a collaborative art piece with multiple artists'
      }
    ];

    sampleProjects.forEach((project, index) => {
      setTimeout(() => {
        this.createProject(project.ownerUserId, project).catch(console.error);
      }, index * 100);
    });
  }

  // Helpers para datos de muestra
  private getRandomUsername(): string {
    const usernames = ['artist_jane', 'video_pro', 'sound_master', 'edit_wizard', 'creative_mind'];
    return usernames[Math.floor(Math.random() * usernames.length)];
  }

  private getRandomAvatar(): string {
    const avatars = [
      'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400',
      'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400',
      'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400',
      'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?w=400',
    ];
    return avatars[Math.floor(Math.random() * avatars.length)];
  }

  // API públicas para estadísticas
  getServiceStats() {
    return {
      totalProjects: this.projects.size,
      activeProjects: Array.from(this.projects.values()).filter(p => p.status === 'in_progress').length,
      completedProjects: Array.from(this.projects.values()).filter(p => p.status === 'completed').length,
      totalInvites: Array.from(this.userInvites.values()).reduce((sum, invites) => sum + invites.length, 0)
    };
  }

  // Suscribirse a eventos
  onProjectCreated(callback: (project: CollabProject) => void) {
    this.eventBus.addEventListener('project.created', (event: any) => {
      callback(event.detail);
    });
  }
}

// Simulador de Kafka para colaboraciones
class CollabKafkaSimulator {
  private topics: Map<string, ((event: any) => void)[]> = new Map();

  subscribe(topic: string, handler: (event: any) => void) {
    const handlers = this.topics.get(topic) || [];
    handlers.push(handler);
    this.topics.set(topic, handlers);
    console.log(`[COLLAB-KAFKA] Subscribed to topic: ${topic}`);
  }

  publish(topic: string, event: any) {
    const handlers = this.topics.get(topic) || [];
    console.log(`[COLLAB-KAFKA] Publishing to topic ${topic}:`, event);
    
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[COLLAB-KAFKA] Error in handler for topic ${topic}:`, error);
        }
      });
    }, 10);
  }
}

// Singleton instance
export const collaborationService = new CollaborationService();