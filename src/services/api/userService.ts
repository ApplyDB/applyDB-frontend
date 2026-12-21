import { api } from './http';
import type { UserService } from '../contracts';
import type { DashboardStats } from '@/types';

// Profile editing and password change are not built on the backend yet.
const notAvailable = (what: string) => () => Promise.reject(new Error(`${what} is not available yet.`));

export const userService: UserService = {
  updateProfile: notAvailable('Profile editing'),
  changePassword: notAvailable('Changing the password'),
  getDashboardStats: () => api<DashboardStats>('/api/v1/dashboard/stats'),
};