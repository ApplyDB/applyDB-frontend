import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ExternalLink, Pencil, Save, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { ErrorState, PageHeader, SectionHeading, Skeleton, StatusBadge } from '@/components/ui/misc';
import { FieldBuilder } from '@/components/forms/FieldBuilder';
import { FileCard } from '@/components/forms/FileInput';
import { useApplication, useSave } from '@/hooks/queries';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { applicationService } from '@/services';
import { isEmptyValue, validateFields } from '@/lib/fields';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationFile,
  type ApplicationStatus,
  type TemplateField,
  type UpdateApplicationDto,
} from '@/types';
import { appCode, formatDate } from '@/lib/utils';
import { ApplicationForm } from './ApplicationForm';

function Value({ field, app }: { field: TemplateField; app: Application }) {
  const v = app.data[field.id];
  if (field.type === 'BOOLEAN') return <>{v === true ? 'Yes' : 'No'}</>;
  if (isEmptyValue(v)) return <span className="text-muted">Not filled in</span>;
  if ('options' in field) {
    const ids = Array.isArray(v) ? v : [v];
    return (
      <>
        {field.options
          .filter((o) => ids.includes(o.id))
          .map((o) => o.label)
          .join(', ')}
      </>
    );
  }
  if (field.type === 'DATE') return <>{formatDate(String(v))}</>;
  if (field.type === 'NUMBER')
    return <span className="tabular-nums">{Number(v).toLocaleString('en-US')}</span>;
  if (field.type === 'FILE') return <FileCard file={v as ApplicationFile} />;
  if (field.type === 'URL' && /^https?:\/\//i.test(String(v)))
    return (
      <a
        href={String(v)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 break-all text-primary-hover hover:underline"
      >
        {String(v)}
        <ExternalLink className="size-3.5 shrink-0" />
      </a>
    );
  return <span className="whitespace-pre-wrap">{String(v)}</span>;
}

export function ApplicationDetailsPage() {
  const { id = '' } = useParams();
  const query = useApplication(id);
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton rows={7} />;
  return <Details key={id} app={query.data} />;
}

function Details({ app }: { app: Application }) {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode');
  const navigate = useNavigate();
  const confirm = useConfirm();
  const update = useSave(
    (dto: UpdateApplicationDto) => applicationService.update(app.id, dto),
    'Changes saved',
  );
  const remove = useSave(() => applicationService.delete(app.id), 'Application deleted');
  const view = () => setParams({}, { replace: true });
  const header = (actions: React.ReactNode, description: React.ReactNode) => (
    <PageHeader
      eyebrow={`${appCode(app.index)} · ${app.schema.templateName}`}
      title={app.company}
      description={description}
      actions={actions}
    />
  );

  if (mode === 'fields') return <Customize app={app} onDone={view} header={header} />;
  if (mode === 'edit')
    return (
      <div className="mx-auto max-w-3xl">
        {header(null, 'Editing values')}
        <div className="border border-line bg-surface p-5 sm:p-10">
          <ApplicationForm
            fields={app.schema.fields}
            initial={app}
            submitLabel="Save changes"
            onCancel={view}
            onSubmit={async (v) => {
              try {
                await update.mutateAsync(v);
                view();
              } catch {
                /* toast already shown */
              }
            }}
          />
        </div>
      </div>
    );

  const files = app.schema.fields.filter((f) => f.type === 'FILE' && app.data[f.id]);
  const meta = [
    ['Applied', formatDate(app.appliedDate)],
    ['Template', app.schema.templateName],
    ['Structure copied', formatDate(app.schema.capturedAt)],
    ['Last updated', formatDate(app.updatedAt)],
  ];
  return (
    <>
      {header(
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete application"
            onClick={async () => {
              if (
                !(await confirm({
                  title: `Delete ${appCode(app.index)}?`,
                  description: 'This cannot be undone.',
                  confirmLabel: 'Delete',
                  danger: true,
                }))
              )
                return;
              await remove.mutateAsync(undefined);
              navigate('/applications');
            }}
          >
            <Trash2 />
          </Button>
          <Button variant="outline" onClick={() => setParams({ mode: 'fields' })}>
            <SlidersHorizontal />
            Customize fields
          </Button>
          <Button onClick={() => setParams({ mode: 'edit' })}>
            <Pencil />
            Edit values
          </Button>
        </>,
        app.position,
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="space-y-8">
          <section>
            <SectionHeading>Details</SectionHeading>
            <dl>
              {app.schema.fields
                .filter((f) => f.type !== 'FILE')
                .map((f) => (
                  <div
                    key={f.id}
                    className="grid gap-1 border-b border-line py-4 sm:grid-cols-[12rem_1fr] sm:gap-5"
                  >
                    <dt className="label-caps pt-0.5 wrap-break-word">{f.name}</dt>
                    <dd className="min-w-0 wrap-break-word">
                      <Value field={f} app={app} />
                    </dd>
                  </div>
                ))}
            </dl>
            {!app.schema.fields.length && (
              <p className="py-4 text-secondary">No custom fields. Add some with “Customize fields”.</p>
            )}
          </section>
          <section>
            <SectionHeading>Attachments</SectionHeading>
            {files.length ? (
              <ul className="space-y-3 pt-4">
                {files.map((f) => (
                  <li key={f.id}>
                    <p className="mb-1.5 text-xs text-secondary">{f.name}</p>
                    <FileCard file={app.data[f.id] as ApplicationFile} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-4 text-secondary">No files attached. Add them under “Edit values”.</p>
            )}
          </section>
          <section>
            <SectionHeading>Notes</SectionHeading>
            <p className="max-w-prose whitespace-pre-wrap pt-4 text-[15px] leading-relaxed wrap-break-word">
              {app.notes || <span className="text-muted">No notes yet.</span>}
            </p>
          </section>
        </div>
        <aside className="order-first h-fit border border-line bg-surface p-5 lg:order-last lg:sticky lg:top-20">
          <p className="label-caps mb-2">Status</p>
          <StatusBadge status={app.status} />
          <Select
            aria-label="Change status"
            className="mt-3"
            value={app.status}
            disabled={update.isPending}
            onChange={(e) => update.mutate({ status: e.target.value as ApplicationStatus })}
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <dl className="mt-5 grid grid-cols-2 gap-x-3 border-t border-line lg:grid-cols-1">
            {meta.map(([k, v]) => (
              <div key={k} className="py-2.5">
                <dt className="label-caps">{k}</dt>
                <dd className="mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-line pt-3 text-xs text-secondary">
            This record owns its fields. Template changes never alter it.{' '}
            <Link
              to={`/applications/new?template=${app.schema.templateId}`}
              className="text-primary-hover underline"
            >
              File another
            </Link>
          </p>
        </aside>
      </div>
    </>
  );
}

function Customize({
  app,
  onDone,
  header,
}: {
  app: Application;
  onDone: () => void;
  header: (actions: React.ReactNode, description: React.ReactNode) => React.ReactNode;
}) {
  const [fields, setFields] = useState(app.schema.fields);
  const [selectedId, setSelectedId] = useState<string | null>(app.schema.fields[0]?.id ?? null);
  const toast = useToast();
  const guard = useUnsavedGuard(JSON.stringify(fields) !== JSON.stringify(app.schema.fields));
  const update = useSave(
    (dto: UpdateApplicationDto) => applicationService.update(app.id, dto),
    'Fields updated for this application',
  );

  return (
    <>
      {header(
        <>
          <Button variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button
            loading={update.isPending}
            onClick={() => {
              const issue = validateFields(fields);
              if (issue) {
                setSelectedId(issue.id);
                return toast(issue.message, 'error');
              }
              update.mutate(
                { fields },
                {
                  onSuccess: () => {
                    guard.allow();
                    onDone();
                  },
                },
              );
            }}
          >
            <Save />
            Save fields
          </Button>
        </>,
        'Changes here affect this application only. Removing a field, or changing its type, can discard its value.',
      )}
      <FieldBuilder fields={fields} onChange={setFields} selectedId={selectedId} onSelect={setSelectedId} />
    </>
  );
}
