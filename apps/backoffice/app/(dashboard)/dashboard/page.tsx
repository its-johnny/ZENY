import { Card } from '@zeny/ui';
import { Users, Building2, CalendarDays, ShieldCheck } from 'lucide-react';

/**
 * Backoffice main dashboard page.
 * Accessible only to SUPERADMIN and SUPPORT roles (enforced in task 42.2).
 */
export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="mt-1 text-foreground-secondary">
          Platform overview — ZENY Backoffice
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5 text-primary" />}
          label="Total Users"
          value="—"
        />
        <StatCard
          icon={<Building2 className="h-5 w-5 text-violet" />}
          label="Companies"
          value="—"
        />
        <StatCard
          icon={<CalendarDays className="h-5 w-5 text-magenta" />}
          label="Events"
          value="—"
        />
        <StatCard
          icon={<ShieldCheck className="h-5 w-5 text-primary" />}
          label="Audit Logs"
          value="—"
        />
      </div>

      <Card className="p-6">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Recent Activity</h2>
        <p className="text-sm text-foreground-secondary">
          Audit log feed will be wired in task 42.3.
        </p>
      </Card>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className="rounded-lg bg-background-surface p-2">{icon}</div>
      <div>
        <p className="text-sm text-foreground-secondary">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </div>
    </Card>
  );
}
