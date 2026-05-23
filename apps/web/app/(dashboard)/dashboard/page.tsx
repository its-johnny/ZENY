'use client';

import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY, MY_COMPANY_EVENTS_QUERY, MY_TICKETS_QUERY } from '@zeny/api-client';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import {
  CalendarPlus,
  Building2,
  Search,
  User,
  Ticket,
  Bell,
  Calendar,
  ArrowRight,
} from 'lucide-react';

interface CompanyRole {
  role: string;
  company: {
    id: string;
    name: string;
    logoUrl: string | null;
  };
}

interface CurrentUser {
  id: string;
  username: string;
  companyRoles: CompanyRole[];
}

interface EventNode {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  visibility: string;
  venue: { id: string; name: string } | null;
  company: { id: string; name: string };
}

interface EventEdge {
  node: EventNode;
  cursor: string;
}

export default function DashboardPage() {
  const t = useTranslations('dashboard');

  const { data: userData, loading: userLoading } = useQuery<{ currentUser: CurrentUser }>(
    CURRENT_USER_QUERY
  );

  const { data: eventsData, loading: eventsLoading } = useQuery<{
    myCompanyEvents: { edges: EventEdge[] };
  }>(MY_COMPANY_EVENTS_QUERY, {
    variables: { first: 5 },
    skip: !userData?.currentUser?.companyRoles?.length,
  });

  interface TicketNode {
    id: string;
    status: string;
    event: { id: string; title: string; startDate: string };
    ticketType: { name: string };
  }

  const { data: ticketsData, loading: ticketsLoading } = useQuery<{
    myTickets: TicketNode[];
  }>(MY_TICKETS_QUERY, {
    variables: { limit: 5 },
  });

  const user = userData?.currentUser;
  const companies = user?.companyRoles ?? [];
  const events = eventsData?.myCompanyEvents?.edges ?? [];
  const myTickets = ticketsData?.myTickets ?? [];

  if (userLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={t('title')}>
        <div className="h-10 w-64 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <header>
        <h1 className="text-3xl font-bold text-foreground">
          {user?.username ? t('welcomeUser', { name: user.username }) : t('welcome')}
        </h1>
        <p className="mt-1 text-foreground-secondary">{t('welcomeMessage')}</p>
      </header>

      {/* Quick Actions */}
      <section aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="sr-only">
          {t('quickActions')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickActionCard
            href="/manage/events/new"
            icon={<CalendarPlus className="h-6 w-6 text-primary" />}
            label={t('createEvent')}
          />
          <QuickActionCard
            href="/companies/new"
            icon={<Building2 className="h-6 w-6 text-primary" />}
            label={t('createCompany')}
          />
          <QuickActionCard
            href="/events"
            icon={<Search className="h-6 w-6 text-primary" />}
            label={t('browseEvents')}
          />
          <QuickActionCard
            href="/profile"
            icon={<User className="h-6 w-6 text-primary" />}
            label={t('viewProfile')}
          />
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column — Companies + Events */}
        <div className="space-y-6 lg:col-span-2">
          {/* My Companies */}
          <section aria-labelledby="companies-heading">
            <Card className="border-border bg-background-card">
              <CardHeader>
                <CardTitle id="companies-heading" className="flex items-center gap-2 text-foreground">
                  <Building2 className="h-5 w-5 text-primary" />
                  {t('myCompanies')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {companies.length === 0 ? (
                  <p className="text-sm text-foreground-secondary">{t('noCompanies')}</p>
                ) : (
                  <ul className="space-y-3" role="list">
                    {companies.map(({ role, company }: CompanyRole) => (
                      <li key={company.id}>
                        <Link
                          href={`/companies/${company.id}`}
                          className="flex items-center justify-between rounded-lg border border-border bg-background-surface p-3 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`${t('viewCompany')}: ${company.name}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-sm font-semibold text-primary">
                              {company.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-foreground">{company.name}</span>
                          </div>
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            {role === 'ADMIN' ? t('adminBadge') : t('managerBadge')}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>

          {/* My Events */}
          <section aria-labelledby="events-heading">
            <Card className="border-border bg-background-card">
              <CardHeader>
                <CardTitle id="events-heading" className="flex items-center gap-2 text-foreground">
                  <Calendar className="h-5 w-5 text-primary" />
                  {t('myEvents')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {eventsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
                    ))}
                  </div>
                ) : events.length === 0 ? (
                  <p className="text-sm text-foreground-secondary">{t('noEvents')}</p>
                ) : (
                  <ul className="space-y-3" role="list">
                    {events.map(({ node: event }: EventEdge) => (
                      <li key={event.id}>
                        <Link
                          href={`/manage/events/${event.id}`}
                          className="flex items-center justify-between rounded-lg border border-border bg-background-surface p-3 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{event.title}</p>
                            <p className="text-xs text-foreground-secondary">
                              {new Date(event.startDate).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                              {event.venue && ` · ${event.venue.name}`}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-foreground-secondary" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>
        </div>

        {/* Right Column — Tickets + Notifications */}
        <div className="space-y-6">
          {/* My Tickets */}
          <section aria-labelledby="tickets-heading">
            <Card className="border-border bg-background-card">
              <CardHeader>
                <CardTitle id="tickets-heading" className="flex items-center gap-2 text-foreground">
                  <Ticket className="h-5 w-5 text-primary" />
                  {t('myTickets')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ticketsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
                    ))}
                  </div>
                ) : myTickets.length === 0 ? (
                  <div className="flex flex-col items-center py-6 text-center">
                    <Ticket className="h-10 w-10 text-muted-foreground/50" />
                    <p className="mt-3 text-sm text-foreground-secondary">{t('noTickets')}</p>
                    <Button asChild variant="outline" className="mt-4" size="sm">
                      <Link href="/events">{t('browseEvents')}</Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-2" role="list">
                    {myTickets.map((ticket) => (
                      <li key={ticket.id}>
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="flex items-center justify-between rounded-lg border border-border bg-background-surface p-3 transition-colors hover:border-primary/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">{ticket.event.title}</p>
                            <p className="text-xs text-foreground-secondary">{ticket.ticketType.name}</p>
                          </div>
                          <span className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                            ticket.status === 'VALID' || ticket.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : ticket.status === 'USED'
                              ? 'bg-muted text-muted-foreground'
                              : 'bg-destructive/10 text-destructive'
                          }`}>{ticket.status}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Notifications — push notifications pending (Phase 17 task 111.1) */}
          <section aria-labelledby="notifications-heading">
            <Card className="border-border bg-background-card">
              <CardHeader>
                <CardTitle id="notifications-heading" className="flex items-center gap-2 text-foreground">
                  <Bell className="h-5 w-5 text-primary" />
                  {t('notifications')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center py-6 text-center">
                  <Bell className="h-10 w-10 text-muted-foreground/50" />
                  <p className="mt-3 text-sm text-foreground-secondary">{t('noNotifications')}</p>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ─── Quick Action Card ─── */

function QuickActionCard({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-border bg-background-card p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
        {icon}
      </div>
      <span className="text-sm font-medium text-foreground">{label}</span>
    </Link>
  );
}
