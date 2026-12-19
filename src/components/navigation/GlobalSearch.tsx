import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, LayoutTemplate } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useApplications, useTemplates } from '@/hooks/queries';
import { cn } from '@/lib/utils';

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const apps = useApplications().data ?? [];
  const templates = useTemplates().data ?? [];
  const needle = q.trim().toLowerCase();
  const results = [
    ...apps.map((a) => ({
      to: `/applications/${a.id}`,
      title: `${a.company} — ${a.position}`,
      kind: 'Application',
      icon: Briefcase,
    })),
    ...templates.map((t) => ({
      to: `/templates/${t.id}`,
      title: t.name,
      kind: 'Template',
      icon: LayoutTemplate,
    })),
  ]
    .filter((r) => r.title.toLowerCase().includes(needle))
    .slice(0, 8);

  const close = () => {
    setQ('');
    setActive(0);
    onClose();
  };
  const go = (to: string) => {
    close();
    navigate(to);
  };

  return (
    <Dialog open={open} onClose={close} title="Search" className="top-[12dvh] max-w-lg translate-y-0">
      <Input
        autoFocus
        className="mt-4"
        placeholder="Company, position or template"
        aria-label="Search everything"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          }
          if (e.key === 'Enter' && results[active]) go(results[active].to);
        }}
      />
      <ul className="mt-3">
        {results.map((r, i) => (
          <li key={r.to}>
            <button
              onClick={() => go(r.to)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'flex w-full items-center gap-3 border-b border-line px-2 py-2.5 text-left',
                i === active && 'bg-subtle',
              )}
            >
              <r.icon className="size-4 shrink-0 text-secondary" />
              <span className="min-w-0 flex-1 truncate">{r.title}</span>
              <span className="label-caps">{r.kind}</span>
            </button>
          </li>
        ))}
        {!results.length && <li className="py-8 text-center text-secondary">Nothing matches “{q}”.</li>}
      </ul>
    </Dialog>
  );
}
