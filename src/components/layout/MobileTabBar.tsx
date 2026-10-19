import React from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';

export type AppRoute = 'notes' | 'chat' | 'tasks' | 'settings';

const ITEMS = [
  { key: 'notes', label: 'Notes', href: '/notes', icon: 'notes' },
  { key: 'chat', label: 'Chat', href: '/chat', icon: 'chat' },
  { key: 'tasks', label: 'Tasks', href: '/tasks', icon: 'tasks' },
  { key: 'settings', label: 'Settings', href: '/settings', icon: 'settings' },
] as const;

/** Bottom navigation for phones. The sidebar and icon rail only exist from tablet width up. */
export function MobileTabBar({ currentRoute, tasksCount = 0 }: { currentRoute?: AppRoute; tasksCount?: number }) {
  return (
    <nav
      aria-label="Main"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)] select-none"
    >
      <ul className="m-0 p-0 list-none grid grid-cols-4">
        {ITEMS.map((item) => {
          const active = currentRoute === item.key;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-micro font-medium no-underline transition-colors ${
                  active ? 'text-accent-text' : 'text-muted hover:text-ink'
                }`}
              >
                <span className={`relative px-4 py-1 rounded-full transition-colors ${active ? 'bg-accent-soft' : ''}`}>
                  <Icon name={item.icon} size={21} />
                  {item.key === 'tasks' && tasksCount > 0 && (
                    <span className="absolute -top-0.5 -end-0.5 min-w-4 h-4 px-1 rounded-full bg-gold text-surface text-[10px] leading-4 text-center font-mono">
                      {tasksCount > 9 ? '9+' : tasksCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
