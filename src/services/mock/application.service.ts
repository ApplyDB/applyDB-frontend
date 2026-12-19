import type { ApplicationService } from '../contracts';
import { uid, appCode } from '@/lib/utils';
import { reconcileData } from '@/lib/fields';
import { findOwned, logActivity, request } from './storage';

export const applicationService: ApplicationService = {
  getAll: () => request((db, me) => db.applications.filter((a) => a.ownerId === me)),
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
