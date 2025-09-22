// Centralized API client for all backend communications
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// --- Interfaces (Tipos de Datos) ---

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  profilePicture?: string;
  bio?: string;
  verified?: boolean;
  createdAt: string;
  isFollowing?: boolean;
  followerCount?: number;
  followingCount?: number;
}

// ... (Otras interfaces como ContentItem, Comment, etc.)

// --- Clase ApiClient ---

class ApiClient {
  private authToken: string | null = null;

  constructor() {
    this.authToken = localStorage.getItem('auth_token');
  }

  setAuthToken(token: string | null) {
    this.authToken = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    try {
      const response = await fetch(url, { ...options, headers });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error(`[API-CLIENT] Error on ${options.method || 'GET'} ${endpoint}:`, error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // --- Auth Methods ---
  async login(username: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    return this.request<{ user: User; token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  // ... (otros métodos como register, logout)

  // --- User & Profile Methods ---
  async getUserByUsername(username: string): Promise<ApiResponse<User>> {
    return this.request<User>(`/api/v1/users/by-username/${username}`);
  }

  async updateProfile(request: { username: string; bio: string }): Promise<ApiResponse<User>> {
    return this.request<User>('/api/v1/users/me/profile', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  // --- Feed & Content Methods ---
  async getFeed(cursor?: string, limit: number = 10): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', String(limit));
    return this.request<any>(`/api/v1/feed?${params.toString()}`);
  }
  
  // ... (otros métodos como likeContent, postComment, etc.)

  // --- Settings Methods ---
  async getNotificationSettings(): Promise<ApiResponse<any>> {
    return this.request<any>('/api/v1/users/me/notifications');
  }

  async updateNotificationSettings(settings: any): Promise<ApiResponse<void>> {
    return this.request<void>('/api/v1/users/me/notifications', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // --- Trend Amplifier Methods ---
  async amplifyContent(request: { contentId: string; budget: number; duration: number }): Promise<ApiResponse<any>> {
    return this.request<any>('/api/v1/amplify/content', {
        method: 'POST',
        body: JSON.stringify(request),
    });
  }
}

// Exportar una única instancia del cliente
export const apiClient = new ApiClient();

