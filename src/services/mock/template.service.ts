import type { TemplateService } from '../contracts';
import type { Template, TemplateDto } from '@/types';
import { uid } from '@/lib/utils';
import { findOwned, logActivity, request, type Db } from './storage';

function insert(db: Db, ownerId: string, dto: TemplateDto, verb: string): Template {
  const now = new Date().toISOString();
  const template = { ...structuredClone(dto), id: uid('tpl'), ownerId, createdAt: now, updatedAt: now };
  db.templates.push(template);
  logActivity(db, ownerId, `${verb} the ${template.name} template`, `/templates/${template.id}`);
  return template;
}

/** No method here touches applications: they hold their own snapshots. */
export const templateService: TemplateService = {
  getAll: () => request((db, me) => db.templates.filter((t) => t.ownerId === me)),
  getById: (id) => request((db, me) => findOwned(db.templates, id, me, 'Template')),
  create: (dto) => request((db, me) => insert(db, me, dto, 'Created'), { write: true }),
  duplicate: (id) =>
    request(
      (db, me) => {
        const source = findOwned(db.templates, id, me, 'Template');
        const fields = source.fields.map((f) => ({ ...structuredClone(f), id: uid('fld') }));
        return insert(
          db,
          me,
          { name: `${source.name} (copy)`, description: source.description, fields },
          'Duplicated',
        );
      },
      { write: true },
    ),
  update: (id, dto) =>
    request(
      (db, me) => {
        const t = findOwned(db.templates, id, me, 'Template');
        Object.assign(t, structuredClone(dto), { updatedAt: new Date().toISOString() });
        logActivity(db, me, `Updated the ${t.name} template`, `/templates/${id}`);
        return t;
      },
      { write: true },
    ),
  delete: (id) =>
    request(
      (db, me) => {
        const t = findOwned(db.templates, id, me, 'Template');
        db.templates = db.templates.filter((x) => x.id !== id);
        db.activity.forEach((a) => {
          if (a.link === `/templates/${id}`) delete a.link;
        });
        logActivity(db, me, `Deleted the ${t.name} template`);
      },
      { write: true },
    ),
};
