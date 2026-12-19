import type { Ref } from 'react';
import { Input, Select, Switch, Textarea } from '@/components/ui/input';
import type { ApplicationFile, FieldValue, TemplateField } from '@/types';
import { FileInput } from './FileInput';

interface Props {
  field: TemplateField;
  value: FieldValue;
  onChange: (v: FieldValue) => void;
  id?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  ref?: Ref<HTMLElement>;
}

export function DynamicInput({ field, value, onChange, ref, ...a11y }: Props) {
  const common = { ...a11y, placeholder: field.placeholder, required: field.required };
  const text = typeof value === 'string' || typeof value === 'number' ? value : '';
  switch (field.type) {
    case 'TEXTAREA':
      return (
        <Textarea
          {...common}
          ref={ref as Ref<HTMLTextAreaElement>}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'NUMBER':
      return (
        <Input
          {...common}
          ref={ref as Ref<HTMLInputElement>}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          value={text}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      );
    case 'BOOLEAN':
      return (
        <div className="flex h-10 items-center gap-3">
          <Switch
            id={a11y.id}
            aria-invalid={a11y['aria-invalid']}
            label={field.name}
            checked={value === true}
            onChange={onChange}
          />
          <span className="text-secondary">{value === true ? 'Yes' : 'No'}</span>
        </div>
      );
    case 'SELECT':
      return (
        <Select
          {...a11y}
          ref={ref as Ref<HTMLSelectElement>}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{field.placeholder || 'Choose one'}</option>
          {field.options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </Select>
      );
    case 'MULTI_SELECT': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div id={a11y.id} role="group" aria-label={field.name} className="flex flex-wrap gap-2">
          {field.options.map((o) => (
            <label
              key={o.id}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 has-checked:border-primary has-checked:bg-primary-light"
            >
              <input
                type="checkbox"
                className="accent-primary"
                checked={selected.includes(o.id)}
                onChange={(e) =>
                  onChange(e.target.checked ? [...selected, o.id] : selected.filter((x) => x !== o.id))
                }
              />
              {o.label}
            </label>
          ))}
        </div>
      );
    }
    case 'FILE':
      return (
        <FileInput
          id={a11y.id}
          aria-invalid={a11y['aria-invalid']}
          value={value as ApplicationFile | null}
          onChange={onChange}
        />
      );
    default:
      return (
        <Input
          {...common}
          ref={ref as Ref<HTMLInputElement>}
          type={field.type === 'DATE' ? 'date' : field.type === 'URL' ? 'url' : 'text'}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}
