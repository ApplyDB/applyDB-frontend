import { Fragment, useEffect, useState } from 'react';
import { Link, Navigate, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import * as D from '@radix-ui/react-dialog';
import {
  ChevronRight,
  LayoutTemplate,
  LogOut,
  Menu as MenuIcon,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { Sidebar, useLogout } from '@/components/navigation/Sidebar';
import { GlobalSearch } from '@/components/navigation/GlobalSearch';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem } from '@/components/ui/menu';
import { Avatar } from '@/components/ui/misc';
import { useAuth } from '@/features/auth/AuthContext';
import { useApplication, useTemplates } from '@/hooks/queries';

function Breadcrumbs() {
  const parts = useLocation().pathname.split('/').filter(Boolean);
  const templates = useTemplates().data;
  const section = parts[0] ?? 'dashboard';
  const app = useApplication(
    parts[1] ?? '',
    section === 'applications' && !!parts[1] && parts[1] !== 'new',
  ).data;
  const crumbs = [
    { to: parts[0] ? `/${parts[0]}` : '/', label: section[0]!.toUpperCase() + section.slice(1) },
  ];
  if (parts[1]) {
    const label =
      parts[1] === 'new'
        ? 'New'
        : section === 'applications'
          ? app?.company
          : templates?.find((t) => t.id === parts[1])?.name;
    crumbs.push({ to: `/${section}/${parts[1]}`, label: label ?? '…' });
  }
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 sm:flex">
      {crumbs.map((c, i) => (
        <Fragment key={c.to}>
          {i > 0 && <ChevronRight className="size-3.5 text-muted" />}
          {i === crumbs.length - 1 ? (
            <span aria-current="page" className="truncate font-medium">
              {c.label}
            </span>
          ) : (
            <Link to={c.to} className="text-secondary hover:text-ink">
              {c.label}
            </Link>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function AppLayout() {
  const { user, ready } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  return (
    <div className="min-h-dvh lg:pl-60">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-surface focus:p-2"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line lg:block">
        <Sidebar />
      </aside>
      <D.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden" />
          <D.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-line lg:hidden"
          >
            <D.Title className="sr-only">Navigation</D.Title>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <D.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-3.5"
                aria-label="Close menu"
              >
                <X />
              </Button>
            </D.Close>
          </D.Content>
        </D.Portal>
      </D.Root>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface px-4 sm:px-8">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
        >
          <MenuIcon />
        </Button>
        <Breadcrumbs />
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="flex h-9 items-center gap-2 rounded-md px-2.5 text-secondary hover:bg-subtle md:w-64 md:border md:border-line"
          >
            <Search className="size-4" />
            <span className="hidden md:inline">Search…</span>
            <kbd className="index-id ml-auto hidden md:inline">Ctrl K</kbd>
          </button>
          <Menu
            trigger={
              <button aria-label="Account" className="ml-1 rounded-full">
                <Avatar user={user} className="size-8" />
              </button>
            }
          >
            <MenuItem onSelect={() => navigate('/applications/new')}>
              <Plus />
              New application
            </MenuItem>
            <MenuItem onSelect={() => navigate('/templates/new')}>
              <LayoutTemplate />
              New template
            </MenuItem>
            <MenuItem onSelect={() => navigate('/settings')}>
              <Settings />
              Settings
            </MenuItem>
            <MenuItem onSelect={() => void logout()}>
              <LogOut />
              Log out
            </MenuItem>
          </Menu>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <Outlet />
      </main>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ScrollRestoration />
    </div>
  );
}