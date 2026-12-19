import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Switch } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/dialog';
import { EmptyState, SectionHeading } from '@/components/ui/misc';
import { FIELD_TYPES, changeFieldType, createField } from '@/lib/fields';
import type { FieldType, TemplateField } from '@/types';
import { cn, uid } from '@/lib/utils';

const numberOrUndefined = (v: string) => (v === '' ? undefined : Number(v));

function FieldConfig({ field, onChange }: { field: TemplateField; onChange: (f: TemplateField) => void }) {
  return (
    <div className="space-y-4 pt-4">
      <p className="index-id break-all">ID {field.id}</p>
      <Field label="Field name">
        {(a) => (
          <Input {...a} value={field.name} onChange={(e) => onChange({ ...field, name: e.target.value })} />
        )}
      </Field>
      <Field label="Field type">
        {(a) => (
          <Select
            {...a}
            value={field.type}
            onChange={(e) => onChange(changeFieldType(field, e.target.value as FieldType))}
          >
            {Object.entries(FIELD_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex items-center justify-between border-y border-line py-3">
        <span className="text-[13px] font-medium">Required</span>
        <Switch
          label="Required"
          checked={field.required}
          onChange={(required) => onChange({ ...field, required })}
        />
      </div>
      {!['BOOLEAN', 'FILE', 'DATE', 'MULTI_SELECT'].includes(field.type) && (
        <Field label="Placeholder">
          {(a) => (
            <Input
              {...a}
              value={field.placeholder ?? ''}
              onChange={(e) => onChange({ ...field, placeholder: e.target.value })}
            />
          )}
        </Field>
      )}
      {(field.type === 'TEXT' || field.type === 'TEXTAREA') && (
        <Field label="Maximum length">
          {(a) => (
            <Input
              {...a}
              type="number"
              min={1}
              value={field.maxLength ?? ''}
              onChange={(e) => onChange({ ...field, maxLength: numberOrUndefined(e.target.value) })}
            />
          )}
        </Field>
      )}
      {field.type === 'NUMBER' && (
        <div className="grid grid-cols-2 gap-3">
          {(['min', 'max'] as const).map((k) => (
            <Field key={k} label={k === 'min' ? 'Minimum' : 'Maximum'}>
              {(a) => (
                <Input
                  {...a}
                  type="number"
                  value={field[k] ?? ''}
                  onChange={(e) => onChange({ ...field, [k]: numberOrUndefined(e.target.value) })}
                />
              )}
            </Field>
          ))}
        </div>
      )}
      {'options' in field && (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium">Options</legend>
          <div className="space-y-2">
            {field.options.map((o, i) => (
              <div key={o.id} className="flex gap-1">
                <Input
                  aria-label={`Option ${i + 1}`}
                  value={o.label}
                  onChange={(e) =>
                    onChange({
                      ...field,
                      options: field.options.map((x) =>
                        x.id === o.id ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove option ${i + 1}`}
                  disabled={field.options.length === 1}
                  onClick={() => onChange({ ...field, options: field.options.filter((x) => x.id !== o.id) })}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
          <Button
            variant="link"
            size="sm"
            className="mt-2"
            onClick={() =>
              onChange({
                ...field,
                options: [...field.options, { id: uid('opt'), label: `Option ${field.options.length + 1}` }],
              })
            }
          >
            <Plus />
            Add option
          </Button>
        </fieldset>
      )}
    </div>
  );
}

const TABS = ['Library', 'Structure', 'Configure'] as const;

/** Three panels on wide screens, tabs below that. Used by templates and by single applications. */
export function FieldBuilder({
  fields,
  onChange,
  selectedId,
  onSelect,
}: {
  fields: TemplateField[];
  onChange: (f: TemplateField[]) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Structure');
  const [dragId, setDragId] = useState<string | null>(null);
  const confirm = useConfirm();
  const selected = fields.find((f) => f.id === selectedId);

  const add = (type: FieldType) => {
    let name = `${FIELD_TYPES[type].label} field`;
    for (let n = 2; fields.some((f) => f.name === name); n++) name = `${FIELD_TYPES[type].label} field ${n}`;
    const field = createField(type, name);
    onChange([...fields, field]);
    onSelect(field.id);
    setTab('Configure');
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= fields.length || from === to) return;
    const next = [...fields];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  const remove = async (f: TemplateField) => {
    if (
      !(await confirm({
        title: `Remove “${f.name}”?`,
        description: 'The change applies when you save.',
        confirmLabel: 'Remove field',
        danger: true,
      }))
    )
      return;
    onChange(fields.filter((x) => x.id !== f.id));
    if (selectedId === f.id) onSelect(null);
  };
  const panel = (name: (typeof TABS)[number]) =>
    cn('border border-line bg-surface p-4', tab !== name && 'hidden xl:block');

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 rounded-md border border-line bg-surface p-1 xl:hidden">
        {TABS.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded py-2 font-medium',
              tab === t ? 'bg-primary-light text-primary-hover' : 'text-secondary',
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[13rem_minmax(0,1fr)_18rem]">
        <section className={panel('Library')} aria-label="Field library">
          <SectionHeading>Field library</SectionHeading>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-1">
            {(Object.keys(FIELD_TYPES) as FieldType[]).map((type) => {
              const { label, icon: Icon, hint } = FIELD_TYPES[type];
              return (
                <button
                  key={type}
                  onClick={() => add(type)}
                  aria-label={`Add ${label} field`}
                  className="group flex items-center gap-3 border-b border-line px-1 py-2.5 text-left hover:bg-primary-light"
                >
                  <Icon className="size-4 shrink-0 text-secondary" />
                  <span className="flex-1">
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs text-secondary">{hint}</span>
                  </span>
                  <Plus className="size-3.5 text-muted group-hover:text-primary" />
                </button>
              );
            })}
          </div>
        </section>

        <section className={panel('Structure')} aria-label="Structure">
          <SectionHeading action={<span className="index-id">{fields.length} fields</span>}>
            Structure
          </SectionHeading>
          {!fields.length && (
            <div className="pt-4">
              <EmptyState
                title="A blank page"
                description="Add a field from the library to start the structure."
                action={
                  <Button variant="outline" className="xl:hidden" onClick={() => setTab('Library')}>
                    Open library
                  </Button>
                }
              />
            </div>
          )}
          <ol>
            {fields.map((f, i) => {
              const Icon = FIELD_TYPES[f.type].icon;
              return (
                <li
                  key={f.id}
                  draggable
                  onDragStart={(e) => {
                    setDragId(f.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDragEnd={() => setDragId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = fields.findIndex((x) => x.id === dragId);
                    if (from >= 0) move(from, i);
                  }}
                  className={cn(
                    'flex items-center gap-1 border-b border-l-2 border-b-line',
                    f.id === selectedId ? 'border-l-primary bg-primary-light' : 'border-l-transparent',
                    dragId === f.id && 'opacity-40',
                  )}
                >
                  <GripVertical
                    aria-hidden
                    className="hidden size-4 shrink-0 cursor-grab text-muted sm:block"
                  />
                  <button
                    className="flex min-w-0 flex-1 items-center gap-3 px-2 py-3 text-left"
                    aria-pressed={f.id === selectedId}
                    onClick={() => {
                      onSelect(f.id);
                      setTab('Configure');
                    }}
                  >
                    <span className="index-id">{String(i + 1).padStart(2, '0')}</span>
                    <Icon className="size-4 shrink-0 text-secondary" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {f.name || 'Untitled'}
                        {f.required && <span className="text-red-600"> *</span>}
                      </span>
                      <span className="block text-xs text-secondary">{FIELD_TYPES[f.type].label}</span>
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Move ${f.name} up`}
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Move ${f.name} down`}
                    disabled={i === fields.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => void remove(f)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className={cn(panel('Configure'), 'xl:sticky xl:top-20')} aria-label="Field configuration">
          <SectionHeading>Configuration</SectionHeading>
          {selected ? (
            <FieldConfig
              key={selected.id}
              field={selected}
              onChange={(n) => onChange(fields.map((f) => (f.id === n.id ? n : f)))}
            />
          ) : (
            <p className="pt-4 text-secondary">Select a field to edit its name, type and rules.</p>
          )}
        </section>
      </div>
    </div>
  );
}
