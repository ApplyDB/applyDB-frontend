import { api } from './http';
import { uid } from '@/lib/utils';
import type { TemplateService } from '../contracts';
import type { Template, TemplateDto } from '@/types';

const BASE = '/api/v1/templates';

// The backend already returns the frontend's Template shape (flat fields, option ids,
// no null properties, description as ''), so nothing needs converting.
// It also sends defaultTemplate and version, which the UI ignores.
const getById = (id: string) => api<Template>(`${BASE}/${id}`);
const create = (data: TemplateDto) => api<Template>(BASE, { method: 'POST', body: data });

export const templateService: TemplateService = {
  getAll: () => api<Template[]>(BASE),
  getById,
  create,
  update: (id, data) => api<Template>(`${BASE}/${id}`, { method: 'PUT', body: data }),
  // No backend endpoint: copy on the client. Field ids are new, option ids are kept,
  // like the mock does. The name is cut so "(copy)" stays within the 100-character limit.
  async duplicate(id) {
    const source = await getById(id);
    return create({
      name: `${source.name.slice(0, 93)} (copy)`,
      description: source.description,
      fields: source.fields.map((f) => ({ ...f, id: uid('fld') })),
    });
  },
  delete: (id) => api<void>(`${BASE}/${id}`, { method: 'DELETE' }),
};