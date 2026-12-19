import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Eye, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { ErrorState, PageHeader, Skeleton } from '@/components/ui/misc';
import { FieldBuilder } from '@/components/forms/FieldBuilder';
import { DynamicInput } from '@/components/forms/DynamicInput';
import { useSave, useTemplate } from '@/hooks/queries';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { templateService } from '@/services';
import { emptyValue, validateFields } from '@/lib/fields';
import type { ApplicationData, Template, TemplateDto, TemplateField } from '@/types';
import { useTemplateActions } from './useTemplateActions';

export function TemplateEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const query = useTemplate(id ?? '', !isNew);
  if (isNew) return <Editor key="new" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton rows={6} />;
  return <Editor key={query.data.id} template={query.data} />;
}

function Preview({ fields }: { fields: TemplateField[] }) {
  const [values, setValues] = useState<ApplicationData>({});
  if (!fields.length) return <p className="mt-5 text-secondary">Add fields to see a preview.</p>;
  return (
    <div className="mt-5 space-y-5">
      {fields.map((f) => (
        <Field key={f.id} label={f.name} required={f.required}>
          {(a) => (
            <DynamicInput
              {...a}
              field={f}
              value={values[f.id] ?? emptyValue(f)}
              onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))}
            />
          )}
        </Field>
      ))}
    </div>
  );
}

function Editor({ template }: { template?: Template }) {
  const initial: TemplateDto = {
    name: template?.name ?? '',
    description: template?.description ?? '',
    fields: template?.fields ?? [],
  };
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [selectedId, setSelectedId] = useState<string | null>(template?.fields[0]?.id ?? null);
  const [preview, setPreview] = useState(false);
  const [nameError, setNameError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const actions = useTemplateActions();
  const dirty = JSON.stringify(draft) !== saved;
  const guard = useUnsavedGuard(dirty);
  const save = useSave(
    (dto: TemplateDto) => (template ? templateService.update(template.id, dto) : templateService.create(dto)),
    template ? 'Template saved' : 'Template created',
  );

  const submit = () => {
    if (!draft.name.trim()) {
      setNameError('Give the template a name');
      return toast('Give the template a name', 'error');
    }
    if (!draft.fields.length) return toast('Add at least one field', 'error');
    const issue = validateFields(draft.fields);
    if (issue) {
      setSelectedId(issue.id);
      return toast(issue.message, 'error');
    }
    const dto = { ...draft, name: draft.name.trim() };
    save.mutate(dto, {
      onSuccess: (t) => {
        setDraft(dto);
        setSaved(JSON.stringify(dto));
        if (!template) {
          guard.allow();
          navigate(`/templates/${t.id}`, { replace: true });
        }
      },
    });
  };

  return (
    <>
      <PageHeader
        eyebrow={template ? 'Template editor' : 'New template'}
        title={draft.name || 'Untitled template'}
        description={
          dirty
            ? 'Unsaved changes'
            : template
              ? 'All changes saved. Existing applications are not affected by edits here.'
              : 'Name it, then add fields.'
        }
        actions={
          <>
            {template && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Duplicate template"
                  disabled={dirty}
                  title={dirty ? 'Save first' : 'Duplicate'}
                  onClick={async () => {
                    const copy = await actions.duplicate(template);
                    navigate(`/templates/${copy.id}`);
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete template"
                  onClick={async () => {
                    if (await actions.remove(template)) {
                      guard.allow();
                      navigate('/templates');
                    }
                  }}
                >
                  <Trash2 />
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setPreview(true)}>
              <Eye />
              Preview
            </Button>
            <Button onClick={submit} loading={save.isPending} disabled={!!template && !dirty}>
              <Save />
              Save template
            </Button>
          </>
        }
      />
      <div className="mb-4 grid gap-4 md:grid-cols-[1fr_2fr]">
        <Field label="Template name" required error={nameError}>
          {(a) => (
            <Input
              {...a}
              value={draft.name}
              placeholder="Software Engineer"
              onChange={(e) => {
                setDraft({ ...draft, name: e.target.value });
                setNameError('');
              }}
            />
          )}
        </Field>
        <Field label="Description">
          {(a) => (
            <Input
              {...a}
              value={draft.description}
              placeholder="What is this blueprint for?"
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          )}
        </Field>
      </div>
      <FieldBuilder
        fields={draft.fields}
        onChange={(fields) => setDraft((d) => ({ ...d, fields }))}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <Dialog
        open={preview}
        onClose={() => setPreview(false)}
        title="Preview"
        className="max-w-xl"
        description="How the custom fields appear on a new application. Nothing typed here is saved."
      >
        <Preview fields={draft.fields} />
      </Dialog>
    </>
  );
}
