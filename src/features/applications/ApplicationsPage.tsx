import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Eye, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Menu, MenuItem } from '@/components/ui/menu';
import { useConfirm } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useApplicationSearch, useSave, useStats } from '@/hooks/queries';
import { useDebounce } from '@/hooks/useDebounce';
import { applicationService } from '@/services';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from '@/types';
import { appCode, cn, formatDate } from '@/lib/utils';

const PAGE_SIZE = 8;
const COLUMNS = [
  { key: 'index', label: 'Index' },
  { key: 'company', label: 'Company' },
  { key: 'position', label: 'Position' },
  { key: 'appliedDate', label: 'Applied' },
  { key: 'status', label: 'Status' },
  { key: 'template', label: 'Template' },
] as const;
type SortKey = (typeof COLUMNS)[number]['key'];
const ACTIVE: ApplicationStatus[] = ['Applied', 'Assessment', 'Interview'];

export function ApplicationsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const remove = useSave((id: string) => applicationService.delete(id), 'Application deleted');
  const stats = useStats().data;

  const q = params.get('q') ?? '';
  const company = params.get('company') ?? '';
  const status = params.get('status') ?? 'all';
  const dateMode = params.get('dates') ?? '';
  const date = dateMode === 'on' ? (params.get('date') ?? '') : '';
  const from = dateMode === 'range' ? (params.get('from') ?? '') : '';
  const to = dateMode === 'range' ? (params.get('to') ?? '') : '';
  const sort: SortKey = COLUMNS.find((c) => c.key === params.get('sort'))?.key ?? 'appliedDate';
  const dir = params.get('dir') === 'asc' ? 'asc' : 'desc';
  const requestedPage = Math.max(1, Math.floor(Number(params.get('page'))) || 1);

  const set = (changes: Record<string, string>) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (!('page' in changes)) next.delete('page');
        Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        return next;
      },
      { replace: true },
    );

  const badRange = !!from && !!to && from > to;
  const query = useApplicationSearch(
    {
      q: useDebounce(q.trim()),
      company: useDebounce(company.trim()),
      status:
        status === 'active' ? ACTIVE : APPLICATION_STATUSES.filter((s) => s === status),
      date,
      from,
      to,
      sort,
      dir,
      page: requestedPage,
      size: PAGE_SIZE,
    },
    !badRange,
  );

  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const page = query.data?.page ?? 1;
  const pages = query.data?.totalPages ?? 1;
  const filtering = !!(q || company || date || from || to) || status !== 'all';
  const count = (s: 'all' | 'active' | ApplicationStatus) =>
    s === 'all' ? stats?.totalApplications : s === 'active' ? stats?.inProgress : stats?.byStatus[s];
  const toggleSort = (k: SortKey) => set({ sort: k, dir: sort === k && dir === 'asc' ? 'desc' : 'asc' });

  const actions = (a: Application) => (
    <Menu
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Actions for ${a.company}`}>
          <MoreHorizontal />
        </Button>
      }
    >
      <MenuItem onSelect={() => navigate(`/applications/${a.id}`)}>
        <Eye />
        View
      </MenuItem>
      <MenuItem onSelect={() => navigate(`/applications/${a.id}?mode=edit`)}>
        <Pencil />
        Edit
      </MenuItem>
      <MenuItem
        danger
        onSelect={async () => {
          if (
            await confirm({
              title: `Delete ${appCode(a.index)}?`,
              description: `${a.company} — ${a.position} will be permanently removed.`,
              confirmLabel: 'Delete',
              danger: true,
            })
          )
            remove.mutate(a.id);
        }}
      >
        <Trash2 />
        Delete
      </MenuItem>
    </Menu>
  );
  const newButton = (
    <Button asChild>
      <Link to="/applications/new">
        <Plus />
        New Application
      </Link>
    </Button>
  );
  const clearButton = (
    <Button variant="outline" onClick={() => setParams({})}>
      Clear filters
    </Button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Records"
        title="Applications"
        description="Every role you’ve applied to, in one index."
        actions={newButton}
      />
      <div
        className="mb-3 flex gap-1 overflow-x-auto border-b border-line"
        role="group"
        aria-label="Filter by status"
      >
        {(['all', 'active', ...APPLICATION_STATUSES] as const).map((s) => (
          <button
            key={s}
            aria-pressed={status === s}
            onClick={() => set({ status: s === 'all' ? '' : s })}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2.5 capitalize -outline-offset-2',
              status === s
                ? 'border-primary font-medium'
                : 'border-transparent text-secondary hover:text-ink',
            )}
          >
            {s === 'active' ? 'In progress' : s} <span className="index-id">{count(s)}</span>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:justify-between">
        <div className="relative sm:w-80">
          <Search className="absolute left-3 top-3 size-4 text-muted" />
          <Input
            className="pl-9"
            placeholder="Search company, position, index"
            aria-label="Search applications"
            value={q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>
        <Select
          aria-label="Sort by"
          className="sm:w-56"
          value={`${sort}:${dir}`}
          onChange={(e) => {
            const [s, d] = e.target.value.split(':');
            set({ sort: s!, dir: d! });
          }}
        >
          {COLUMNS.flatMap((c) =>
            (['asc', 'desc'] as const).map((d) => (
              <option key={c.key + d} value={`${c.key}:${d}`}>
                {c.label},{' '}
                {c.key === 'appliedDate'
                  ? d === 'asc'
                    ? 'oldest first'
                    : 'newest first'
                  : c.key === 'index'
                    ? d === 'asc'
                      ? 'low to high'
                      : 'high to low'
                    : d === 'asc'
                      ? 'A to Z'
                      : 'Z to A'}
              </option>
            )),
          )}
        </Select>
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          className="sm:w-56"
          placeholder="Company"
          aria-label="Filter by company"
          value={company}
          onChange={(e) => set({ company: e.target.value })}
        />
        <Select
          aria-label="Date filter"
          className="sm:w-40"
          value={dateMode}
          onChange={(e) => set({ dates: e.target.value, date: '', from: '', to: '' })}
        >
          <option value="">Any date</option>
          <option value="on">On a date</option>
          <option value="range">Date range</option>
        </Select>
        {dateMode === 'on' && (
          <Input
            type="date"
            className="sm:w-44"
            aria-label="Applied on"
            value={date}
            onChange={(e) => set({ date: e.target.value })}
          />
        )}
        {dateMode === 'range' && (
          <>
            <Input
              type="date"
              className="sm:w-44"
              aria-label="Applied from"
              value={from}
              onChange={(e) => set({ from: e.target.value })}
            />
            <Input
              type="date"
              className="sm:w-44"
              aria-label="Applied to"
              value={to}
              onChange={(e) => set({ to: e.target.value })}
            />
          </>
        )}
        {filtering && clearButton}
      </div>

      {badRange ? (
        <EmptyState
          title="Check the date range"
          description="The start date is after the end date."
          action={clearButton}
        />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <Skeleton rows={8} />
      ) : !total ? (
        filtering ? (
          <EmptyState title="Nothing matches" description="Try other filters." action={clearButton} />
        ) : (
          <EmptyState
            title="Your index is empty"
            description="File your first application and it will appear here."
            action={newButton}
          />
        )
      ) : (
        <>
          <table className="hidden w-full table-fixed border border-line bg-surface text-left md:table">
            <thead>
              <tr className="border-b border-line">
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={sort === c.key ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'px-3 py-3',
                      c.key === 'index' && 'w-24',
                      c.key === 'appliedDate' && 'w-28',
                      c.key === 'status' && 'w-32',
                      c.key === 'template' && 'hidden xl:table-cell',
                    )}
                  >
                    <button className="label-caps flex items-center gap-1" onClick={() => toggleSort(c.key)}>
                      {c.label}
                      {sort === c.key &&
                        (dir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  </th>
                ))}
                <th scope="col" className="w-14">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0 hover:bg-bg">
                  <td className="index-id px-3">{appCode(a.index)}</td>
                  <td className="px-3 py-3.5">
                    <Link
                      to={`/applications/${a.id}`}
                      className="block truncate font-medium hover:text-primary-hover"
                    >
                      {a.company}
                    </Link>
                  </td>
                  <td className="truncate px-3">{a.position}</td>
                  <td className="px-3 text-secondary tabular-nums">{formatDate(a.appliedDate)}</td>
                  <td className="px-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="hidden truncate px-3 text-secondary xl:table-cell">
                    {a.schema.templateName}
                  </td>
                  <td className="pr-2">{actions(a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="border-t border-line md:hidden">
            {rows.map((a) => (
              <li key={a.id} className="flex items-start gap-2 border-x border-b border-line bg-surface p-4">
                <Link to={`/applications/${a.id}`} className="min-w-0 flex-1">
                  <span className="index-id">
                    {appCode(a.index)} · {formatDate(a.appliedDate)}
                  </span>
                  <span className="mt-1 block truncate text-base font-semibold">{a.company}</span>
                  <span className="mb-2 block truncate text-secondary">{a.position}</span>
                  <StatusBadge status={a.status} />
                </Link>
                {actions(a)}
              </li>
            ))}
          </ul>
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-secondary">
              {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + rows.length} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1 || query.isPlaceholderData}
                onClick={() => set({ page: String(page - 1) })}
              >
                Previous
              </Button>
              <span className="index-id">
                {page} / {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page === pages || query.isPlaceholderData}
                onClick={() => set({ page: String(page + 1) })}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </>
  );
}