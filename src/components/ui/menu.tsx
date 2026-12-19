import type { ReactNode } from 'react';
import * as M from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';

export function Menu({
  trigger,
  children,
  align = 'end',
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
  className?: string;
}) {
  return (
    <M.Root>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content
          align={align}
          sideOffset={6}
          className={cn('z-50 min-w-44 rounded-md border border-line bg-surface p-1 shadow-lg', className)}
        >
          {children}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
export const MenuItem = ({
  children,
  onSelect,
  danger,
}: {
  children: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}) => (
  <M.Item
    onSelect={onSelect}
    className={cn(
      'flex items-center gap-2 rounded px-2.5 py-2 text-sm outline-none data-highlighted:bg-subtle [&_svg]:size-4 [&_svg]:shrink-0',
      danger && 'text-red-600',
    )}
  >
    {children}
  </M.Item>
);
