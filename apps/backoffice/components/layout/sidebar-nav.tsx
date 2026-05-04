import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  MapPin,
  ScrollText,
  Settings,
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/companies', label: 'Companies', icon: Building2 },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/venues', label: 'Venues', icon: MapPin },
  { href: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

/**
 * Backoffice sidebar navigation.
 * Active state highlighting is added in task 42.3 (client component with usePathname).
 */
export function SidebarNav() {
  return (
    <aside className="flex w-64 flex-col border-r border-border bg-background-card">
      <div className="flex h-16 items-center border-b border-border px-6">
        <span className="text-lg font-bold text-foreground">ZENY</span>
        <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
          Backoffice
        </span>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground-secondary transition-colors hover:bg-background-surface hover:text-foreground"
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
