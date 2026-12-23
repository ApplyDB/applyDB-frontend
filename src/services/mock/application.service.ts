import type { ApplicationService } from '../contracts';
import { uid, appCode } from '@/lib/utils';
import { reconcileData } from '@/lib/fields';
import { findOwned, logActivity, request } from './storage';

export const applicationService: ApplicationService = {

    search: ({ q, company, status, date, from, to, sort = 'appliedDate', dir = 'desc', page = 1, size = 8 }) =>
    request((db, me) => {
      const has = (text: string, needle?: string) =>
        text.toLowerCase().includes((needle ?? '').trim().toLowerCase());
      const start = date || from;
      const end = date || to;

      const found = db.applications
        .filter((a) => a.ownerId === me)
        .filter(
          (a) =>
            [appCode(a.index), a.company, a.position, a.schema.templateName].some((text) => has(text, q)) &&
            has(a.company, company) &&
            (!status?.length || status.includes(a.status)) &&
            (!start || a.appliedDate >= start) &&
            (!end || a.appliedDate <= end),
        )
        .sort((a, b) => {
          const order =
            sort === 'index'
              ? a.index - b.index
              : sort === 'template'
                ? a.schema.templateName.localeCompare(b.schema.templateName)
                : a[sort].localeCompare(b[sort]);
          return order * (dir === 'asc' ? 1 : -1) || b.index - a.index;
        });

      const totalPages = Math.max(1, Math.ceil(found.length / size));
      const current = Math.min(page, totalPages);
      return {
        items: found.slice((current - 1) * size, current * size),
        page: current,
        size,
        total: found.length,
        totalPages,
      };
    }),

  getById: (id) => request((db, me) => findOwned(db.applications, id, me, 'Application')),
  create: ({ templateId, data, ...core }) =>
    request(
      (db, me) => {
        const template = findOwned(db.templates, templateId, me, 'Template');
        const now = new Date().toISOString();
        // Deep copy: from here on the application owns its structure.
        const fields = structuredClone(template.fields);
        const index = Math.max(0, ...db.applications.filter((a) => a.ownerId === me).map((a) => a.index)) + 1;
        const app = {
          ...core,
          id: uid('app'),
          ownerId: me,
          index,
          schema: { templateId, templateName: template.name, capturedAt: now, fields },
          data: reconcileData(fields, data),
          createdAt: now,
          updatedAt: now,
        };
        db.applications.push(app);
        logActivity(db, me, `Added ${app.company} — ${app.position}`, `/applications/${app.id}`);
        return app;
      },
      { write: true },
    ),
  update: (id, { fields, data, ...core }) =>
    request(
      (db, me) => {
        const app = findOwned(db.applications, id, me, 'Application');
        const statusChanged = core.status && core.status !== app.status;
        Object.assign(app, core);
        if (fields) app.schema.fields = structuredClone(fields);
        app.data = reconcileData(app.schema.fields, data ?? app.data);
        app.updatedAt = new Date().toISOString();
        logActivity(
          db,
          me,
          statusChanged
            ? `Moved ${app.company} to ${app.status}`
            : `Updated ${app.company} (${appCode(app.index)})`,
          `/applications/${id}`,
        );
        return app;
      },
      { write: true },
    ),
  delete: (id) =>
    request(
      (db, me) => {
        const app = findOwned(db.applications, id, me, 'Application');
        db.applications = db.applications.filter((a) => a.id !== id);
        db.notifications = db.notifications.filter((n) => n.link !== `/applications/${id}`);
        db.activity.forEach((a) => {
          if (a.link === `/applications/${id}`) delete a.link;
        });
        logActivity(db, me, `Deleted ${app.company} — ${app.position}`);
      },
      { write: true },
    ),
};
