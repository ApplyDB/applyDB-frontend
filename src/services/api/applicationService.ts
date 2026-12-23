import { api } from './http';
import type { ApplicationService } from '../contracts';
import type { Application, ApplicationPage, ApplicationSearchParams } from '@/types';

const BASE = '/api/v1/applications';


function toQuery(params: ApplicationSearchParams) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const text = Array.isArray(value) ? value.join(',') : String(value ?? '');
    if (text) query.set(key, text);
  });
  return query.toString();
}

export const applicationService: ApplicationService = {
  getById: (id) => api<Application>(`${BASE}/${id}`),
  create: (data) => api<Application>(BASE, { method: 'POST', body: data }),
  update: (id, data) => api<Application>(`${BASE}/${id}`, { method: 'PATCH', body: data }),
  delete: (id) => api<void>(`${BASE}/${id}`, { method: 'DELETE' }),
  search: (params) => api<ApplicationPage>(`${BASE}?${toQuery(params)}`),
};
