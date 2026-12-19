import type { AuthService } from '../contracts';
import type { User } from '@/types';
import { uid } from '@/lib/utils';
import { delay, readDb, session, writeDb } from './storage';

export const publicUser = ({ id, name, email, avatarUrl }: User): User => ({ id, name, email, avatarUrl });

export const authService: AuthService = {
  async getCurrentUser() {
    const s = session.get();
    const user = s && readDb().users.find((u) => u.id === s.userId);
    return user ? publicUser(user) : null;
  },
  async login(email, password) {
    await delay(500);
    const user = readDb().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) throw new Error('Email or password is incorrect.');
    session.start(user.id);
    return publicUser(user);
  },
  async register({ name, email, password }) {
    await delay(600);
    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
      throw new Error('An account with that email already exists.');
    const user = { id: uid('usr'), name: name.trim(), email: email.trim(), password };
    db.users.push(user);
    writeDb(db);
    session.start(user.id);
    return publicUser(user);
  },
  async requestPasswordReset() {
    await delay(600);
  },
  async logout() {
    session.end();
  },
};
