import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Eye, FilePlus2, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Menu, MenuItem } from '@/components/ui/menu';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, Marker, PageHeader, Skeleton } from '@/components/ui/misc';
import { useTemplates } from '@/hooks/queries';
import { FIELD_TYPES } from '@/lib/fields';
import type { Template } from '@/types';
import { formatDate } from '@/lib/utils';
import { useTemplateActions } from './useTemplateActions';

export function TemplatesPage() {
  const query = useTemplates();
  const [q, setQ] = useState('');
  const [viewing, setViewing] = useState<Template | null>(null);
  const navigate = useNavigate();
  const actions = useTemplateActions();
  const list = (query.data ?? []).filter((t) =>
    `${t.name} ${t.description}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const newButton = (
    <Button asChild>
      <Link to="/templates/new">
        <Plus />
        New Template
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Blueprints"
        title="Templates"
        actions={newButton}
        description="Reusable structures. Editing one only affects applications you create afterwards."
      />
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-3 size-4 text-muted" />
        <Input
          className="pl-9"
          placeholder="Search templates"
          aria-label="Search templates"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <Skeleton />
      ) : !query.data.length ? (
        <EmptyState
          title="No templates yet"
          description="A template is the blueprint every application is filed from."
          action={newButton}
        />
      ) : !list.length ? (
        <EmptyState
          title="No matches"
          description={`No template matches “${q}”.`}
          action={
            <Button variant="outline" onClick={() => setQ('')}>
              Clear search
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t, i) => (
            <li key={t.id} className="flex flex-col border border-line border-t-2 border-t-ink bg-surface">
              <div className="flex items-start justify-between gap-2 px-5 pt-4">
                <span className="index-id pt-2">BP-{String(i + 1).padStart(2, '0')}</span>
                <Menu
                  trigger={
                    <Button variant="ghost" size="icon" aria-label={`Actions for ${t.name}`}>
                      <MoreHorizontal />
                    </Button>
                  }
                >
                  <MenuItem onSelect={() => setViewing(t)}>
                    <Eye />
                    View details
                  </MenuItem>
                  <MenuItem onSelect={() => navigate(`/templates/${t.id}`)}>
                    <Pencil />
                    Edit
                  </MenuItem>
                  <MenuItem onSelect={() => void actions.duplicate(t)}>
                    <Copy />
                    Duplicate
                  </MenuItem>
                  <MenuItem danger onSelect={() => void actions.remove(t)}>
                    <Trash2 />
                    Delete
                  </MenuItem>
                </Menu>
              </div>
              <div className="flex-1 px-5 pb-4">
                <h2 className="text-xl font-semibold tracking-tight wrap-break-word">
                  <Link to={`/templates/${t.id}`} className="hover:text-primary-hover">
                    {t.name}
                  </Link>
                </h2>
                <p className="mt-1 text-secondary">{t.description || 'No description'}</p>
                <ul className="mt-4 border-t border-line">
                  {t.fields.slice(0, 4).map((f) => (
                    <li key={f.id} className="flex justify-between gap-3 border-b border-line py-1.5 text-xs">
                      <span className="truncate">{f.name}</span>
                      <span className="text-secondary">{FIELD_TYPES[f.type].label}</span>
                    </li>
                  ))}
                </ul>
                {t.fields.length > 4 && (
                  <p className="mt-1.5 text-xs text-secondary">+ {t.fields.length - 4} more</p>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-line px-5 py-3">
                <span className="text-xs text-secondary">
                  {t.fields.length} fields · Updated {formatDate(t.updatedAt)}
                </span>
                <Button variant="link" size="sm" asChild>
                  <Link to={`/applications/new?template=${t.id}`}>
                    <FilePlus2 />
                    Use
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ''}
        description={viewing?.description}
      >
        <ol className="mt-5 border-t border-line">
          {viewing?.fields.map((f) => (
            <li key={f.id} className="flex items-center gap-3 border-b border-line py-2.5">
              <Marker />
              <span className="flex-1">{f.name}</span>
              <span className="text-xs text-secondary">
                {FIELD_TYPES[f.type].label}
                {f.required && ' · Required'}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to={`/templates/${viewing?.id}`}>Edit</Link>
          </Button>
          <Button asChild>
            <Link to={`/applications/new?template=${viewing?.id}`}>Use template</Link>
          </Button>
        </div>
      </Dialog>
    </>
  );
}
