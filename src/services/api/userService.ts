import { api } from './http';
import { fetchMe } from './authService';
import type { UserService } from '../contracts';
import type { DashboardStats } from '@/types';

export const userService: UserService = {
  async updateProfile({ name, email, currentPassword }) {
    const me = await fetchMe();
    // Email first: it is the one likely to fail, so nothing is half saved
    if (email.trim().toLowerCase() !== me.email) {
      await api('/api/v1/auth/email', {
        method: 'PUT',
        body: { email: email.trim(), currentPassword },
      });
    }
    if (name.trim() !== me.name) {
      await api('/api/v1/users/me', { method: 'PATCH', body: { name: name.trim() } });
    }
    return fetchMe();
  },
  changePassword: (current, next) =>
    api<void>('/api/v1/auth/password', {
      method: 'PUT',
      body: { currentPassword: current, newPassword: next },
    }),
  getDashboardStats: () => api<DashboardStats>('/api/v1/dashboard/stats'),
};