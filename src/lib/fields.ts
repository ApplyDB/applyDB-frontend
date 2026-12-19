import { z } from 'zod';
import {
  AlignLeft,
  Calendar,
  CircleChevronDown,
  Hash,
  Link2,
  ListChecks,
  Paperclip,
  ToggleLeft,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { ApplicationData, FieldType, FieldValue, TemplateField } from '@/types';
import { uid } from './utils';

export const FIELD_TYPES: Record<FieldType, { label: string; icon: LucideIcon; hint: string }> = {
  TEXT: { label: 'Text', icon: Type, hint: 'A single line' },
  TEXTAREA: { label: 'Textarea', icon: AlignLeft, hint: 'Longer writing' },
  NUMBER: { label: 'Number', icon: Hash, hint: 'Salary, counts' },
  DATE: { label: 'Date', icon: Calendar, hint: 'A calendar date' },
  BOOLEAN: { label: 'Boolean', icon: ToggleLeft, hint: 'Yes or no' },
  SELECT: { label: 'Select', icon: CircleChevronDown, hint: 'Pick one' },
  MULTI_SELECT: { label: 'Multi-select', icon: ListChecks, hint: 'Pick several' },
  URL: { label: 'URL', icon: Link2, hint: 'A web link' },
  FILE: { label: 'File', icon: Paperclip, hint: 'Resume, letter' },
};

export function createField(type: FieldType, name = `${FIELD_TYPES[type].label} field`): TemplateField {
  const base = { id: uid('fld'), name, required: false, placeholder: '' };
  if (type === 'SELECT' || type === 'MULTI_SELECT')
    return {
      ...base,
      type,
      options: [
        { id: uid('opt'), label: 'Option 1' },
        { id: uid('opt'), label: 'Option 2' },
      ],
    };
  return { ...base, type } as TemplateField;
}

/** Keeps id, name and required; type-specific settings start fresh. */
export function changeFieldType(field: TemplateField, type: FieldType): TemplateField {
  const next = {
    ...createField(type, field.name),
    id: field.id,
    required: field.required,
    placeholder: field.placeholder,
  };
  if ('options' in field && 'options' in next) next.options = field.options;
  return next;
}

export const emptyValue = (field: TemplateField): FieldValue =>
  field.type === 'BOOLEAN' ? false : field.type === 'MULTI_SELECT' ? [] : field.type === 'FILE' ? null : '';

export const isEmptyValue = (v: FieldValue | undefined) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Makes stored data match the current schema: drops removed fields and stale options. */
export function reconcileData(fields: TemplateField[], data: ApplicationData): ApplicationData {
  return Object.fromEntries(
    fields.map((f) => {
      let v = data[f.id] ?? emptyValue(f);
      if (f.type === 'SELECT') v = f.options.some((o) => o.id === v) ? v : '';
      if (f.type === 'MULTI_SELECT')
        v = Array.isArray(v) ? v.filter((id) => f.options.some((o) => o.id === id)) : [];
      if (f.type === 'NUMBER' && typeof v !== 'number') v = '';
      if (f.type === 'BOOLEAN') v = v === true;
      if (f.type === 'FILE') v = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
      if (['TEXT', 'TEXTAREA', 'DATE', 'URL'].includes(f.type) && typeof v !== 'string') v = '';
      return [f.id, v];
    }),
  );
}

function fieldSchema(f: TemplateField): z.ZodType {
  return z.custom<FieldValue>().superRefine((v, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    const empty = isEmptyValue(v) || (f.type === 'BOOLEAN' && v !== true);
    if (empty || (typeof v === 'string' && !v.trim())) {
      if (f.required) fail(f.type === 'BOOLEAN' ? `${f.name} must be checked` : `${f.name} is required`);
      return;
    }
    if (f.type === 'NUMBER') {
      if (typeof v !== 'number' || !Number.isFinite(v)) return fail('Enter a number');
      if (f.min !== undefined && v < f.min) fail(`Must be at least ${f.min}`);
      if (f.max !== undefined && v > f.max) fail(`Must be at most ${f.max}`);
    }
    if (f.type === 'URL' && !/^https?:\/\/[^\s.]+\.\S+$/i.test(String(v)))
      fail('Enter a full link, such as https://example.com');
    if ((f.type === 'TEXT' || f.type === 'TEXTAREA') && f.maxLength && String(v).length > f.maxLength)
      fail(`Keep it under ${f.maxLength} characters`);
  });
}

export const buildDataSchema = (fields: TemplateField[]) =>
  z.object(Object.fromEntries(fields.map((f) => [f.id, fieldSchema(f)])));

/** Returns a message for the first invalid field definition, or null. */
export function validateFields(fields: TemplateField[]): { id: string; message: string } | null {
  const seen = new Set<string>();
  for (const f of fields) {
    const name = f.name.trim().toLowerCase();
    const bad = (message: string) => ({ id: f.id, message });
    if (!name) return bad('Every field needs a name');
    if (seen.has(name)) return bad(`Two fields are named “${f.name.trim()}”`);
    seen.add(name);
    if ('options' in f) {
      const labels = f.options.map((o) => o.label.trim().toLowerCase());
      if (!labels.length || labels.some((l) => !l))
        return bad(`“${f.name}” needs at least one option, with no blanks`);
      if (new Set(labels).size !== labels.length) return bad(`“${f.name}” has duplicate options`);
    }
    if (f.type === 'NUMBER' && f.min !== undefined && f.max !== undefined && f.min > f.max)
      return bad(`“${f.name}”: minimum is greater than maximum`);
  }
  return null;
}
