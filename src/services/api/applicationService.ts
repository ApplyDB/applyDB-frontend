import { api } from './http';
import type { ApplicationService } from '../contracts';
import type { Application } from '@/types';

const BASE = '/api/v1/applications';

// The backend returns the frontend's Application shape (index, schema with templateId and
// templateName, data with every field id, notes as ''), so nothing needs converting.
// Update is a PATCH: properties that are left out stay unchanged on the server.
export const applicationService: ApplicationService = {
  getAll: () => api<Application[]>(BASE),
  getById: (id) => api<Application>(`${BASE}/${id}`),
  create: (data) => api<Application>(BASE, { method: 'POST', body: data }),
  update: (id, data) => api<Application>(`${BASE}/${id}`, { method: 'PATCH', body: data }),
  delete: (id) => api<void>(`${BASE}/${id}`, { method: 'DELETE' }),
};