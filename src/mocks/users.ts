import type { User } from '@/types';

export const DEMO_EMAIL = 'demo@applydb.dev';
export const DEMO_PASSWORD = 'password123';
export const seedUsers: (User & { password: string })[] = [
  { id: 'usr_demo', name: 'Nadia Rahman', email: DEMO_EMAIL, password: DEMO_PASSWORD },
];
