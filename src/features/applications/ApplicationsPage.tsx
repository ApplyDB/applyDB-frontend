import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Eye, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Menu, MenuItem } from '@/components/ui/menu';
import { useConfirm } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useApplications, useSave } from '@/hooks/queries';
import { applicationService } from '@/services';
import { APPLICATION_STATUSES, type Application } from '@/types';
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
const sortValue = (a: Application, k: SortKey) => (k === 'template' ? a.schema.templateName : a[k]);

export function ApplicationsPage() {
  const query = useApplications();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const remove = useSave((id: string) => applicationService.delete(id), 'Application deleted');

  const q = params.get('q') ?? '';
  const status = params.get('status') ?? 'all';
  const sort = (params.get('sort') ?? 'appliedDate') as SortKey;
  const dir = params.get('dir') === 'asc' ? 1 : -1;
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

  const all = query.data ?? [];
  const matches = (a: Application, s: string) =>
    s === 'all' ||
    (s === 'active' ? ['Applied', 'Assessment', 'Interview'].includes(a.status) : a.status === s);
  const filtered = all
    .filter((a) => matches(a, status))
    .filter((a) =>
      `${appCode(a.index)} ${a.company} ${a.position} ${a.schema.templateName}`
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const x = sortValue(a, sort),
        y = sortValue(b, sort);
      return (
        (typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y))) * dir ||
        b.index - a.index
      );
    });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const toggleSort = (k: SortKey) => set({ sort: k, dir: sort === k && dir === 1 ? 'desc' : 'asc' });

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
        {['all', 'active', ...APPLICATION_STATUSES].map((s) => (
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
            {s === 'active' ? 'In progress' : s}{' '}
            <span className="index-id">{all.filter((a) => matches(a, s)).length}</span>
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:justify-between">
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
          value={`${sort}:${dir === 1 ? 'asc' : 'desc'}`}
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

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <Skeleton rows={8} />
      ) : !all.length ? (
        <EmptyState
          title="Your index is empty"
          description="File your first application and it will appear here."
          action={newButton}
        />
      ) : !filtered.length ? (
        <EmptyState
          title="Nothing matches"
          description="Try another search or status."
          action={
            <Button variant="outline" onClick={() => setParams({})}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <table className="hidden w-full table-fixed border border-line bg-surface text-left md:table">
            <thead>
              <tr className="border-b border-line">
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={sort === c.key ? (dir === 1 ? 'ascending' : 'descending') : undefined}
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
                        (dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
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
              {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + rows.length} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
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
                disabled={page === pages}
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
