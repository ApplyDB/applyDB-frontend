import type { Activity, Application, ApplicationData, ApplicationStatus } from '@/types';
import { daysAgo, toISODate } from '@/lib/utils';
import { reconcileData } from '@/lib/fields';
import { seedTemplates } from './templates';

type Row = [string, string, number, ApplicationStatus, string, string?];
const rows: Row[] = [
  [
    'Google',
    'Software Engineer',
    58,
    'Interview',
    'tpl_swe',
    'System design round next. Review consistent hashing and rate limiting.',
  ],
  [
    'Amazon',
    'Backend Engineer',
    52,
    'Assessment',
    'tpl_swe',
    'Online assessment: two coding problems and a work-style survey.',
  ],
  ['Microsoft', 'Java Developer', 47, 'Applied', 'tpl_swe'],
  [
    'Spotify',
    'Platform Engineer',
    44,
    'Rejected',
    'tpl_swe',
    'Rejected after screening. Ask about Kafka experience next time.',
  ],
  ['Stripe', 'API Engineer', 39, 'Offer', 'tpl_swe', 'Offer received. Respond by the end of next week.'],
  ['Shopify', 'Full Stack Developer', 35, 'Applied', 'tpl_swe'],
  ['Atlassian', 'Frontend Engineer', 31, 'Interview', 'tpl_swe'],
  ['Cloudflare', 'Systems Engineer Intern', 28, 'Applied', 'tpl_intern'],
  ['GitLab', 'Backend Engineer', 24, 'Rejected', 'tpl_swe'],
  ['Pathao', 'Software Engineer', 21, 'Interview', 'tpl_swe'],
  ['bKash', 'Java Engineer', 18, 'Assessment', 'tpl_swe'],
  ['Northwind Studio', 'Dashboard redesign', 15, 'Offer', 'tpl_freelance'],
  ['Datadog', 'Software Engineer Intern', 12, 'Applied', 'tpl_intern'],
  ['Notion', 'Product Engineer', 9, 'Applied', 'tpl_swe'],
  ['Brac IT', 'Associate Developer', 7, 'Applied', 'tpl_swe'],
  ['Figma', 'Web Engineer', 4, 'Assessment', 'tpl_swe'],
  ['Kite Labs', 'API integration', 2, 'Applied', 'tpl_freelance'],
  ['Vercel', 'Developer Experience Engineer', 0, 'Applied', 'tpl_swe'],
];

export const seedApplications: Application[] = rows.map(
  ([company, position, age, status, templateId, notes], i) => {
    const template = seedTemplates.find((t) => t.id === templateId)!;
    const fields = structuredClone(template.fields);
    const values: ApplicationData =
      templateId === 'tpl_swe'
        ? {
            fld_salary: 62000 + i * 2500,
            fld_mode: `opt_mode_${i % 3}`,
            fld_stack: ['opt_stack_0', `opt_stack_${1 + (i % 5)}`],
            fld_url: 'https://example.com/careers',
            fld_jd: 'Design, build and operate services used by millions of people.',
            fld_referral: i % 4 === 0,
          }
        : templateId === 'tpl_intern'
          ? {
              fld_deadline: toISODate(daysAgo(age - 14)),
              fld_duration: 6,
              fld_mentor: 'University recruiting',
            }
          : { fld_rate: 35, fld_platform: 'opt_src_1', fld_scope: 'Fixed scope, two milestones.' };

    // The first record shows independence: it has a field its template does not.
    if (i === 0) {
      fields.push({ id: 'fld_google_recruiter', name: 'Recruiter', type: 'TEXT', required: false });
      values.fld_google_recruiter = 'A. Karim';
    }
    const stamp = daysAgo(age).toISOString();
    return {
      id: `app_${i + 1}`,
      ownerId: 'usr_demo',
      index: i + 1,
      company,
      position,
      status,
      appliedDate: toISODate(daysAgo(age)),
      notes: notes ?? '',
      schema: { templateId, templateName: template.name, capturedAt: stamp, fields },
      data: reconcileData(fields, values),
      createdAt: stamp,
      updatedAt: stamp,
    };
  },
);

const act = (n: number, message: string, link: string, age: number): Activity => ({
  id: `act_${n}`,
  ownerId: 'usr_demo',
  message,
  link,
  at: new Date(Date.now() - age * 3600000).toISOString(),
});
export const seedActivity: Activity[] = [
  act(1, 'Added Vercel — Developer Experience Engineer', '/applications/app_18', 2),
  act(2, 'Moved Figma to Assessment', '/applications/app_16', 20),
  act(3, 'Updated the Software Engineer template', '/templates/tpl_swe', 72),
  act(4, 'Received an offer from Northwind Studio', '/applications/app_12', 120),
  act(5, 'Added Kite Labs — API integration', '/applications/app_17', 48),
];
