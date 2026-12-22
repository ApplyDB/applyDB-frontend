import { api } from './http';
import { fetchMe } from './authService';
import type { UserService } from '../contracts';
import type { DashboardStats } from '@/types';

// The settings form holds a newly picked picture as a data URL
async function uploadPicture(dataUrl: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const form = new FormData();
  form.append('file', blob, 'avatar');
  await api('/api/v1/users/me/picture', { method: 'PUT', body: form });
}

export const userService: UserService = {
  async updateProfile({ name, email, currentPassword, avatarUrl }) {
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
    if (avatarUrl?.startsWith('data:')) {
      await uploadPicture(avatarUrl);
    } else if (!avatarUrl && me.avatarUrl) {
      await api('/api/v1/users/me/picture', { method: 'DELETE' });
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