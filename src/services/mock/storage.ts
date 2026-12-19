import type { Activity, Application, Notification, Session, Template, User } from '@/types';
import { seedApplications, seedActivity } from '@/mocks/applications';
import { seedTemplates } from '@/mocks/templates';
import { seedNotifications } from '@/mocks/notifications';
import { seedUsers } from '@/mocks/users';
import { uid } from '@/lib/utils';

export interface Db {
  users: (User & { password: string })[];
  templates: Template[];
  applications: Application[];
  activity: Activity[];
  notifications: Notification[];
}

const DB_KEY = 'applydb:v1';
const SESSION_KEY = 'applydb:session';
const ERROR_KEY = 'applydb:simulate-errors';

const seed = (): Db =>
  structuredClone({
    users: seedUsers,
    templates: seedTemplates,
    applications: seedApplications,
    activity: seedActivity,
    notifications: seedNotifications,
  });

export function readDb(): Db {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as Db;
    } catch {
      /* corrupted: reseed */
    }
  }
  const db = seed();
  writeDb(db);
  return db;
}

export function writeDb(db: Db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new Error('Browser storage is full. Remove a large attachment and try again.');
  }
}

export const resetDb = () => writeDb(seed());

export const demoErrors = {
  get: () => localStorage.getItem(ERROR_KEY) === '1',
  set: (on: boolean) => (on ? localStorage.setItem(ERROR_KEY, '1') : localStorage.removeItem(ERROR_KEY)),
};

export const session = {
  get(): Session | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return new Date(s.expiresAt) > new Date() ? s : null;
  },
  start(userId: string) {
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, expiresAt }));
  },
  end: () => localStorage.removeItem(SESSION_KEY),
};

export const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export function requireUserId() {
  const s = session.get();
  if (!s) throw new Error('Your session has ended. Sign in again.');
  return s.userId;
}

/** Runs a request against the mock database with latency; writes are saved atomically. */
export async function request<T>(fn: (db: Db, userId: string) => T, { write = false } = {}): Promise<T> {
  await delay();
  if (demoErrors.get()) throw new Error('Simulated network error. Turn it off in Settings.');
  const userId = requireUserId();
  const db = readDb();
  const result = fn(db, userId);
  if (write) writeDb(db);
  return structuredClone(result);
}

export function logActivity(db: Db, ownerId: string, message: string, link?: string) {
  db.activity.unshift({ id: uid('act'), ownerId, message, link, at: new Date().toISOString() });
  db.activity = db.activity.slice(0, 60);
}

export function findOwned<T extends { id: string; ownerId: string }>(
  list: T[],
  id: string,
  ownerId: string,
  label: string,
): T {
  const item = list.find((x) => x.id === id && x.ownerId === ownerId);
  if (!item) throw new Error(`${label} not found`);
  return item;
}
