import type { UserService } from '../contracts';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types';
import { request } from './storage';
import { publicUser } from './auth.service';

export const userService: UserService = {
  updateProfile: (dto) =>
    request(
      (db, me) => {
        if (db.users.some((u) => u.id !== me && u.email.toLowerCase() === dto.email.toLowerCase()))
          throw new Error('Another account uses that email.');
        const user = db.users.find((u) => u.id === me)!;
        Object.assign(user, dto);
        return publicUser(user);
      },
      { write: true },
    ),
  changePassword: (current, next) =>
    request(
      (db, me) => {
        const user = db.users.find((u) => u.id === me)!;
        if (user.password !== current) throw new Error('Current password is incorrect.');
        user.password = next;
      },
      { write: true },
    ),
  getDashboardStats: () =>
    request((db, me) => {
      const apps = db.applications.filter((a) => a.ownerId === me);
      const byStatus = Object.fromEntries(
        APPLICATION_STATUSES.map((s) => [s, apps.filter((a) => a.status === s).length]),
      ) as Record<ApplicationStatus, number>;
      return {
        totalApplications: apps.length,
        templates: db.templates.filter((t) => t.ownerId === me).length,
        inProgress: byStatus.Applied + byStatus.Assessment + byStatus.Interview,
        offers: byStatus.Offer,
        byStatus,
      };
    }),
};