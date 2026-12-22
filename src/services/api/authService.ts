import type { AuthService } from '../contracts';
import type { User } from '@/types';
import { api, refreshAccessToken, setAccessToken } from './http';

interface UserResponse {
  id: string;
  name: string;
  email: string;
  hasPassword: boolean;
  avatarUrl?: string;
}

export const fetchMe = async (): Promise<User> => {
  const { id, name, email, hasPassword, avatarUrl } = await api<UserResponse>('/api/v1/users/me');
  return { id, name, email, hasPassword, avatarUrl };
};

const login = async (email: string, password: string): Promise<User> => {
  const { accessToken } = await api<{ accessToken: string }>('/api/v1/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
    auth: false,
  });
  setAccessToken(accessToken);
  return fetchMe();
};

export const authService: AuthService = {
  async getCurrentUser() {
    // the refresh cookie is the only proof of a session across page loads
    const token = await refreshAccessToken();
    if (!token) return null;
    try {
      return await fetchMe();
    } catch {
      setAccessToken(null);
      return null;
    }
  },

  login,

  // the backend does not log the user in at registration, so log in right after
  async register({ name, email, password }) {
    await api('/api/v1/auth/register', {
      method: 'POST',
      body: { name: name.trim(), email: email.trim(), password },
      auth: false,
    });
    return login(email, password);
  },

  async requestPasswordReset() {
    // no backend endpoint yet
  },

  async logout() {
    try {
      await api('/api/v1/auth/logout', { method: 'POST', auth: false });
    } finally {
      setAccessToken(null);
    }
  },
};