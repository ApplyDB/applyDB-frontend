import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export const control =
  'w-full rounded-md border border-line bg-surface px-3 text-base sm:text-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 aria-invalid:border-red-500';

export const Input = ({
  className,
  ...p
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) => (
  <input className={cn(control, 'h-10', className)} {...p} />
);
export const Textarea = ({
  className,
  ...p
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) => (
  <textarea className={cn(control, 'min-h-28 py-2.5 leading-relaxed', className)} {...p} />
);
export const Select = ({
  className,
  children,
  ...p
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) => (
  <span className={cn('relative block', className)}>
    <select className={cn(control, 'h-10 appearance-none pr-9')} {...p}>
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-3 size-4 text-secondary" aria-hidden />
  </span>
);

export function Field({
  label,
  error,
  required,
  hint,
  children,
  className,
}: {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">
        {label}
        {required && (
          <span className="ml-0.5 text-red-600" aria-hidden>
            *
          </span>
        )}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={cn('mt-1.5 text-xs', error ? 'text-red-600' : 'text-secondary')}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  ...p
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  id?: string;
  'aria-invalid'?: boolean;
}) {
  return (
    <button
      {...p}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full transition-colors',
        checked ? 'bg-primary' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'absolute left-0.5 top-0.5 size-4 rounded-full bg-white transition-transform',
          checked && 'translate-x-4',
        )}
      />
    </button>
  );
}
