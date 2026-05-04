'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Users, Building2, ScrollText, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuthStore } from '@/lib/auth/token-store';
import { useAuth } from '@/lib/auth/use-auth';

const navItems = [
  { href: '/dashboard', label: 'System Health', icon: Activity },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/companies', label: 'Companies', icon: Building2 },
  { href: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { logout } = useAuth();

  return (
    <aside className="w-64 min-h-screen bg-background-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="h-5 w-5 text-primary" />
          <span className="text-lg font-semibold text-foreground">ZENY Backoffice</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground-secondary hover:bg-background-surface hover:text-foreground',
              ].join(' ')}
            >
              <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer — user info + logout */}
      <div className="px-4 py-4 border-t border-border">
        {user && (
          <div className="mb-3 px-1">
            <p className="text-xs font-medium text-foreground truncate">{user.email}</p>
            <p className="text-xs text-foreground-secondary">{user.globalRole}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-foreground-secondary hover:bg-background-surface hover:text-foreground transition-colors"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
