import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FilePlus2, LayoutTemplate, ListFilter, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  SectionHeading,
  Skeleton,
  StatusBadge,
  STATUS_DOT,
} from '@/components/ui/misc';
import { useActivity, useApplications, useStats, useTemplates } from '@/hooks/queries';
import { useAuth } from '@/features/auth/AuthContext';
import { APPLICATION_STATUSES, type DashboardStats } from '@/types';
import { appCode, cn, formatDate, timeAgo } from '@/lib/utils';

const panel = 'border border-line bg-surface p-5 sm:p-6';
const more = (to: string, label: string) => (
  <Link to={to} className="flex items-center gap-1 text-xs font-medium text-primary-hover hover:underline">
    {label}
    <ArrowRight className="size-3" />
  </Link>
);

function Metrics({ stats }: { stats: DashboardStats }) {
  const small = [
    {
      label: 'In progress',
      value: stats.inProgress,
      to: '/applications?status=active',
      note: 'Applied, assessment or interview',
    },
    { label: 'Offers', value: stats.offers, to: '/applications?status=Offer', note: 'Worth celebrating' },
    { label: 'Templates', value: stats.templates, to: '/templates', note: 'Reusable blueprints' },
  ];
  return (
    <>
      <Link
        to="/applications"
        className={cn(
          panel,
          'group col-span-full flex flex-col justify-between gap-6 lg:col-span-6 lg:row-span-1',
        )}
      >
        <div className="flex justify-between">
          <span className="label-caps">Total applications</span>
          <ArrowUpRight className="size-4 text-muted group-hover:text-primary" />
        </div>
        <span className="text-7xl font-semibold leading-none tracking-[-0.06em] tabular-nums">
          {String(stats.totalApplications).padStart(2, '0')}
        </span>
        <div>
          <div className="flex h-1.5 gap-0.5" aria-hidden>
            {APPLICATION_STATUSES.map(
              (s) =>
                stats.byStatus[s] > 0 && (
                  <span key={s} className={STATUS_DOT[s]} style={{ flex: stats.byStatus[s] }} />
                ),
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
            {APPLICATION_STATUSES.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className={cn('size-1.5 rounded-full', STATUS_DOT[s])} />
                {s} {stats.byStatus[s]}
              </li>
            ))}
          </ul>
        </div>
      </Link>
      <div className="col-span-full grid border border-line bg-surface sm:grid-cols-3 lg:col-span-6">
        {small.map((m) => (
          <Link
            key={m.label}
            to={m.to}
            className="flex flex-col justify-between gap-4 border-line p-5 not-last:border-b hover:bg-subtle sm:not-last:border-b-0 sm:not-last:border-r"
          >
            <span className="label-caps">{m.label}</span>
            <span>
              <span className="block text-4xl font-semibold tracking-[-0.04em] tabular-nums">{m.value}</span>
              <span className="mt-1 block text-xs text-secondary">{m.note}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const stats = useStats();
  const apps = useApplications();
  const templates = useTemplates();
  const activity = useActivity();
  const queries = [stats, apps, templates, activity];
  const failed = queries.find((q) => q.isError);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const recent = [...(apps.data ?? [])]
    .sort((a, b) => b.appliedDate.localeCompare(a.appliedDate) || b.index - a.index)
    .slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting}, ${user?.name.split(' ')[0]}.`}
        description="Your job search, organized in one place."
        actions={
          <Button size="lg" asChild>
            <Link to="/applications/new">
              <Plus />
              New Application
            </Link>
          </Button>
        }
      />
      {failed ? (
        <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      ) : !stats.data || !apps.data || !templates.data || !activity.data ? (
        <Skeleton rows={6} />
      ) : (
        <div className="grid grid-cols-12 gap-4">
          <Metrics stats={stats.data} />
          <section className={cn(panel, 'col-span-full lg:col-span-8')}>
            <SectionHeading action={more('/applications', 'All applications')}>
              Recent applications
            </SectionHeading>
            {recent.length ? (
              <ul>
                {recent.map((a) => (
                  <li key={a.id} className="border-b border-line last:border-0">
                    <Link to={`/applications/${a.id}`} className="flex items-center gap-4 py-3.5 hover:bg-bg">
                      <span className="index-id hidden sm:block">{appCode(a.index)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{a.company}</span>
                        <span className="block truncate text-xs text-secondary">{a.position}</span>
                      </span>
                      <span className="hidden text-xs text-secondary md:block">
                        {formatDate(a.appliedDate)}
                      </span>
                      <StatusBadge status={a.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pt-4">
                <EmptyState
                  title="No applications yet"
                  description="Create a template, then file your first application from it."
                  action={
                    <Button asChild>
                      <Link to="/applications/new">Get started</Link>
                    </Button>
                  }
                />
              </div>
            )}
          </section>
          <section className={cn(panel, 'col-span-full lg:col-span-4')}>
            <SectionHeading action={more('/templates', 'All')}>Your templates</SectionHeading>
            <ul>
              {templates.data.slice(0, 4).map((t) => (
                <li key={t.id} className="flex items-center gap-3 border-b border-line py-3.5 last:border-0">
                  <Link to={`/templates/${t.id}`} className="min-w-0 flex-1 hover:text-primary-hover">
                    <span className="block truncate font-medium">{t.name}</span>
                    <span className="text-xs text-secondary">{t.fields.length} fields</span>
                  </Link>
                  <Button variant="ghost" size="icon" asChild>
                    <Link
                      to={`/applications/new?template=${t.id}`}
                      aria-label={`New application from ${t.name}`}
                    >
                      <Plus />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
            {!templates.data.length && (
              <p className="pt-4 text-secondary">
                No templates yet.{' '}
                <Link to="/templates/new" className="text-primary-hover underline">
                  Create one
                </Link>
              </p>
            )}
          </section>
          <section className={cn(panel, 'col-span-full lg:col-span-4')}>
            <SectionHeading>Quick actions</SectionHeading>
            {[
              { to: '/applications/new', label: 'File an application', icon: FilePlus2 },
              { to: '/templates/new', label: 'Design a template', icon: LayoutTemplate },
              { to: '/applications?status=Interview', label: 'Review interviews', icon: ListFilter },
            ].map((q) => (
              <Link
                key={q.to}
                to={q.to}
                className="group flex items-center gap-3 border-b border-line py-3.5 last:border-0"
              >
                <q.icon className="size-4 text-secondary group-hover:text-primary" />
                <span className="flex-1 group-hover:text-primary-hover">{q.label}</span>
                <ArrowRight className="size-4 text-muted" />
              </Link>
            ))}
          </section>
          <section className={cn(panel, 'col-span-full lg:col-span-8')}>
            <SectionHeading>Recent activity</SectionHeading>
            <ul>
              {activity.data.slice(0, 5).map((a) => (
                <li key={a.id} className="flex gap-4 border-b border-line py-3 last:border-0">
                  <span className="index-id w-16 shrink-0 pt-0.5">{timeAgo(a.at)}</span>
                  {a.link ? (
                    <Link to={a.link} className="hover:text-primary-hover">
                      {a.message}
                    </Link>
                  ) : (
                    <span>{a.message}</span>
                  )}
                </li>
              ))}
            </ul>
            {!activity.data.length && <p className="pt-4 text-secondary">Your changes will appear here.</p>}
          </section>
        </div>
      )}
    </>
  );
}
