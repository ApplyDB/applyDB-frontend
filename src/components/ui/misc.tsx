import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import type { ApplicationStatus, User } from '@/types';
import { cn, errorMessage, initials } from '@/lib/utils';
import { Button } from './button';

const STATUS: Record<ApplicationStatus, string> = {
  Applied: 'bg-emerald-50 text-emerald-700',
  Assessment: 'bg-amber-50 text-amber-800',
  Interview: 'bg-blue-50 text-blue-700',
  Offer: 'bg-violet-50 text-violet-700',
  Rejected: 'bg-red-50 text-red-700',
};
export const STATUS_DOT: Record<ApplicationStatus, string> = {
  Applied: 'bg-emerald-500',
  Assessment: 'bg-amber-500',
  Interview: 'bg-blue-500',
  Offer: 'bg-violet-500',
  Rejected: 'bg-red-500',
};
export const StatusBadge = ({ status }: { status: ApplicationStatus }) => (
  <span
    className={cn('inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium', STATUS[status])}
  >
    <span className={cn('size-1.5 rounded-full', STATUS_DOT[status])} />
    {status}
  </span>
);

export const Marker = () => <span aria-hidden className="inline-block size-2 shrink-0 bg-primary" />;

export const SectionHeading = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
    <h2 className="label-caps flex items-center gap-2.5 text-ink!">
      <Marker />
      {children}
    </h2>
    {action}
  </div>
);

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="label-caps mb-2">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-[-0.03em] wrap-break-word sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export const Skeleton = ({ rows = 4 }: { rows?: number }) => (
  <div role="status" aria-label="Loading" className="animate-pulse space-y-3 py-4">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="h-10 rounded bg-subtle" />
    ))}
  </div>
);

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="border border-dashed border-line px-6 py-12 text-center">
      <div aria-hidden className="mx-auto mb-5 w-16 space-y-1.5">
        <div className="h-px bg-muted" />
        <div className="h-px bg-line" />
        <div className="flex items-center gap-1.5">
          <Marker />
          <div className="h-px flex-1 bg-line" />
        </div>
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-secondary">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => (
  <div role="alert" className="border border-red-200 bg-red-50/50 px-6 py-10 text-center">
    <CircleAlert className="mx-auto mb-3 size-5 text-red-600" />
    <p className="font-medium">We couldn’t load this.</p>
    <p className="mt-1 text-secondary">{errorMessage(error)}</p>
    <Button variant="outline" className="mt-4" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export function Avatar({ user, className }: { user: User; className?: string }) {
  return user.avatarUrl ? (
    <img src={user.avatarUrl} alt="" className={cn('size-9 shrink-0 rounded-full object-cover', className)} />
  ) : (
    <span
      aria-hidden
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-primary-hover',
        className,
      )}
    >
      {initials(user.name)}
    </span>
  );
}
