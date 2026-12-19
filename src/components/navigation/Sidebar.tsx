import { NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronsUpDown,
  LayoutGrid,
  LayoutTemplate,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { Avatar } from '@/components/ui/misc';
import { Menu, MenuItem } from '@/components/ui/menu';
import { useConfirm } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function useLogout() {
  const { logout } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  return async () => {
    if (
      await confirm({
        title: 'Log out?',
        description: 'Your data stays saved in this browser.',
        confirmLabel: 'Log out',
      })
    ) {
      await logout();
      navigate('/login');
    }
  };
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const logout = useLogout();
  if (!user) return null;
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-16 shrink-0 items-center border-b border-line px-5">
        <Logo />
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto py-5">
        <p className="label-caps px-5 pb-3">Workspace</p>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 border-l-2 px-5 py-2.5 transition-colors',
                isActive
                  ? 'border-primary bg-primary-light font-medium text-primary-hover'
                  : 'border-transparent text-secondary hover:bg-subtle hover:text-ink',
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <Menu
          align="start"
          className="w-56"
          trigger={
            <button
              className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-subtle"
              aria-label="Profile menu"
            >
              <Avatar user={user} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{user.name}</span>
                <span className="block truncate text-xs text-secondary">{user.email}</span>
              </span>
              <ChevronsUpDown className="size-4 text-muted" />
            </button>
          }
        >
          <MenuItem
            onSelect={() => {
              navigate('/settings');
              onNavigate?.();
            }}
          >
            <UserRound />
            Profile settings
          </MenuItem>
          <MenuItem onSelect={() => void logout()}>
            <LogOut />
            Log out
          </MenuItem>
        </Menu>
      </div>
    </div>
  );
}
