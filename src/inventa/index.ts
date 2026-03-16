// Project Inventa API Client
const API_BASE = 'http://localhost:3001/api';

class InventaAPI {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('inventa_token', token);
    } else {
      localStorage.removeItem('inventa_token');
    }
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('inventa_token');
    }
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // Auth
  async register(username: string, email: string, password: string, displayName?: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, displayName }),
    });
    this.setToken(data.token);
    return data;
  }

  async login(username: string, password: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.setToken(data.token);
    return data;
  }

  async getMe() {
    return this.request<any>('/auth/me');
  }

  async updateProfile(displayName?: string, avatar?: string) {
    return this.request<any>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ displayName, avatar }),
    });
  }

  logout() {
    this.setToken(null);
  }

  // Leaderboard
  async getLeaderboard(options: { season?: string; page?: number; limit?: number } = {}) {
    const params = new URLSearchParams();
    if (options.season) params.append('season', options.season);
    if (options.page) params.append('page', String(options.page));
    if (options.limit) params.append('limit', String(options.limit));
    return this.request<any>(`/leaderboard?${params}`);
  }

  async getMyRank(userId: string, season?: string) {
    const params = season ? `?season=${season}` : '';
    return this.request<any>(`/leaderboard/rank/${userId}${params}`);
  }

  async updateLeaderboard(stats: { score?: number; wins?: number; kills?: number; gamesPlayed?: number }) {
    return this.request<any>('/leaderboard/update', {
      method: 'POST',
      body: JSON.stringify(stats),
    });
  }

  // Public
  async getOnlineCount() {
    return this.request<{ count: number }>('/public/online');
  }

  async healthCheck() {
    return this.request<{ status: string }>('/health');
  }
}

export const Inventa = new InventaAPI();
export default Inventa;