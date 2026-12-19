import type { ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/misc';
import { DynamicInput } from '@/components/forms/DynamicInput';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { buildDataSchema, reconcileData } from '@/lib/fields';
import {
  APPLICATION_STATUSES,
  type ApplicationData,
  type ApplicationStatus,
  type FieldValue,
  type TemplateField,
} from '@/types';
import { toISODate } from '@/lib/utils';

export interface ApplicationValues {
  company: string;
  position: string;
  appliedDate: string;
  status: ApplicationStatus;
  notes: string;
  data: ApplicationData;
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-10">
    <SectionHeading>{title}</SectionHeading>
    <div className="grid gap-x-5 gap-y-5 pt-5 sm:grid-cols-2">{children}</div>
  </section>
);

export function ApplicationForm({
  fields,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  fields: TemplateField[];
  initial?: ApplicationValues;
  submitLabel: string;
  onSubmit: (v: ApplicationValues) => Promise<void>;
  onCancel: () => void;
}) {
  const schema = z.object({
    company: z.string().trim().min(1, 'Company is required'),
    position: z.string().trim().min(1, 'Position is required'),
    appliedDate: z.string().min(1, 'Applied date is required'),
    status: z.enum(APPLICATION_STATUSES),
    notes: z.string(),
    data: buildDataSchema(fields),
  });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(schema as unknown as z.ZodType<ApplicationValues, ApplicationValues>),
    defaultValues: {
      company: initial?.company ?? '',
      position: initial?.position ?? '',
      appliedDate: initial?.appliedDate ?? toISODate(new Date()),
      status: initial?.status ?? 'Applied',
      notes: initial?.notes ?? '',
      data: reconcileData(fields, initial?.data ?? {}),
    },
  });
  const guard = useUnsavedGuard(isDirty);
  const dataErrors = errors.data as Record<string, { message?: string }> | undefined;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (v) => {
        guard.allow();
        await onSubmit(v);
        guard.rearm(); // still on this page, e.g. the save failed
      })}
    >
      <Section title="The role">
        <Field label="Company" required error={errors.company?.message}>
          {(a) => <Input {...a} {...register('company')} />}
        </Field>
        <Field label="Position" required error={errors.position?.message}>
          {(a) => <Input {...a} {...register('position')} />}
        </Field>
        <Field label="Applied date" required error={errors.appliedDate?.message}>
          {(a) => <Input {...a} type="date" {...register('appliedDate')} />}
        </Field>
        <Field label="Status">
          {(a) => (
            <Select {...a} {...register('status')}>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          )}
        </Field>
      </Section>
      {fields.length > 0 && (
        <Section title="Details">
          {fields.map((f) => (
            <Controller
              key={f.id}
              control={control}
              name={`data.${f.id}`}
              render={({ field }) => (
                <Field
                  label={f.name}
                  required={f.required}
                  error={dataErrors?.[f.id]?.message}
                  className={
                    ['TEXTAREA', 'MULTI_SELECT', 'FILE'].includes(f.type) ? 'sm:col-span-2' : undefined
                  }
                >
                  {(a) => (
                    <DynamicInput
                      {...a}
                      ref={field.ref}
                      field={f}
                      value={field.value as FieldValue}
                      onChange={field.onChange}
                    />
                  )}
                </Field>
              )}
            />
          ))}
        </Section>
      )}
      <Section title="Notes">
        <Textarea
          aria-label="Notes"
          className="sm:col-span-2"
          placeholder="Anything to remember about this one"
          {...register('notes')}
        />
      </Section>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-5">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
