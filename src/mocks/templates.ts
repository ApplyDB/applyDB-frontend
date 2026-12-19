import type { Template, TemplateField } from '@/types';
import { daysAgo } from '@/lib/utils';

const opts = (prefix: string, ...labels: string[]) =>
  labels.map((label, i) => ({ id: `opt_${prefix}_${i}`, label }));
const make = (
  id: string,
  name: string,
  description: string,
  age: number,
  fields: TemplateField[],
): Template => ({
  id,
  ownerId: 'usr_demo',
  name,
  description,
  fields,
  createdAt: daysAgo(age + 40).toISOString(),
  updatedAt: daysAgo(age).toISOString(),
});

export const seedTemplates: Template[] = [
  make('tpl_swe', 'Software Engineer', 'Product engineering roles, from posting to offer.', 3, [
    { id: 'fld_salary', name: 'Salary', type: 'NUMBER', required: false, min: 0, placeholder: 'Annual, USD' },
    {
      id: 'fld_mode',
      name: 'Work mode',
      type: 'SELECT',
      required: true,
      options: opts('mode', 'Remote', 'Hybrid', 'On-site'),
    },
    {
      id: 'fld_stack',
      name: 'Tech stack',
      type: 'MULTI_SELECT',
      required: false,
      options: opts('stack', 'Java', 'Spring Boot', 'TypeScript', 'React', 'PostgreSQL', 'AWS'),
    },
    { id: 'fld_url', name: 'Job posting', type: 'URL', required: false, placeholder: 'https://' },
    {
      id: 'fld_jd',
      name: 'Job description',
      type: 'TEXTAREA',
      required: false,
      placeholder: 'Paste the parts that matter',
    },
    { id: 'fld_resume', name: 'Resume', type: 'FILE', required: false },
    { id: 'fld_referral', name: 'Referred', type: 'BOOLEAN', required: false },
  ]),
  make('tpl_intern', 'Internship', 'Campus and early-career applications with deadlines.', 12, [
    { id: 'fld_deadline', name: 'Deadline', type: 'DATE', required: true },
    { id: 'fld_duration', name: 'Duration (months)', type: 'NUMBER', required: false, min: 1, max: 24 },
    { id: 'fld_portal', name: 'Application portal', type: 'URL', required: false, placeholder: 'https://' },
    { id: 'fld_letter', name: 'Cover letter', type: 'FILE', required: false },
    { id: 'fld_mentor', name: 'Contact person', type: 'TEXT', required: false, placeholder: 'Name or email' },
  ]),
  make('tpl_freelance', 'Freelance Proposal', 'Client pitches, rates and scope.', 27, [
    { id: 'fld_rate', name: 'Hourly rate', type: 'NUMBER', required: true, min: 1, placeholder: 'USD' },
    {
      id: 'fld_platform',
      name: 'Source',
      type: 'SELECT',
      required: false,
      options: opts('src', 'Direct', 'Referral', 'Marketplace'),
    },
    { id: 'fld_scope', name: 'Scope', type: 'TEXTAREA', required: false },
  ]),
];
