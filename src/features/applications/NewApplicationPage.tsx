import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, PageHeader, Skeleton } from '@/components/ui/misc';
import { useSave, useTemplates } from '@/hooks/queries';
import { applicationService } from '@/services';
import type { CreateApplicationDto } from '@/types';
import { ApplicationForm } from './ApplicationForm';

export function NewApplicationPage() {
  const templates = useTemplates();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const create = useSave(
    (dto: CreateApplicationDto) => applicationService.create(dto),
    'Application created',
  );
  const template = templates.data?.find((t) => t.id === params.get('template'));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={template ? 'Step 2 of 2' : 'Step 1 of 2'}
        title="New application"
        description={
          template
            ? `From the ${template.name} template. The structure is copied, so this record is its own.`
            : 'Choose the blueprint to file it from.'
        }
        actions={
          template && (
            <Button variant="outline" onClick={() => setParams({})}>
              Change template
            </Button>
          )
        }
      />
      {templates.isError ? (
        <ErrorState error={templates.error} onRetry={() => void templates.refetch()} />
      ) : templates.isPending ? (
        <Skeleton />
      ) : !templates.data.length ? (
        <EmptyState
          title="Create a template first"
          description="Every application starts from a template."
          action={
            <Button asChild>
              <Link to="/templates/new">New template</Link>
            </Button>
          }
        />
      ) : !template ? (
        <ul className="border-t border-line">
          {templates.data.map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => setParams({ template: t.id })}
                className="group flex w-full items-center gap-5 border-b border-line px-2 py-5 text-left hover:bg-surface"
              >
                <span className="index-id">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold tracking-tight">{t.name}</span>
                  <span className="block text-secondary">{t.description}</span>
                </span>
                <span className="hidden text-xs text-secondary sm:block">{t.fields.length} fields</span>
                <ArrowRight className="size-4 text-muted group-hover:text-primary" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border border-line bg-surface p-5 sm:p-10">
          <ApplicationForm
            key={template.id}
            fields={template.fields}
            submitLabel="Create application"
            onCancel={() => navigate('/applications')}
            onSubmit={async (values) => {
              try {
                const app = await create.mutateAsync({ ...values, templateId: template.id });
                navigate(`/applications/${app.id}`);
              } catch {
                /* toast shown by useSave; the form keeps its values */
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
