import { redirect } from 'next/navigation';

/**
 * Root route — redirect to the dashboard.
 * Auth guard (SUPERADMIN / SUPPORT check) is added in task 42.2.
 */
export default function RootPage() {
  redirect('/dashboard');
}
