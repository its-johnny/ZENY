'use client';

import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY, MY_COMPANY_EVENTS_QUERY, MY_TICKETS_QUERY, flattenMyTickets } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import {
  CalendarPlus,
  Building2,
  Search,
  User,
  Ticket,
  Bell,
  Calendar,
  ArrowRight,
  Sparkles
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

interface TicketNode {
  id: string;
  status: string;
  event: { id: string; title: string; startDate: string };
  ticketType: { name: string };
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

  const { data: ticketsData, loading: ticketsLoading } = useQuery<{
    myTickets: { edges: Array<{ node: TicketNode } | null> };
  }>(MY_TICKETS_QUERY, {
    variables: { first: 5 },
  });

  const user = userData?.currentUser;
  const companies = user?.companyRoles ?? [];
  const events = eventsData?.myCompanyEvents?.edges ?? [];
  const myTickets = flattenMyTickets(ticketsData?.myTickets);

  if (userLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label={t('title')}>
        <div className="space-y-2">
          <div className="h-9 w-64 animate-pulse rounded-lg bg-foreground/5" />
          <div className="h-4 w-96 animate-pulse rounded-lg bg-foreground/5" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-foreground/5" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-56 animate-pulse rounded-2xl bg-foreground/5" />
            <div className="h-56 animate-pulse rounded-2xl bg-foreground/5" />
          </div>
          <div className="h-[400px] animate-pulse rounded-2xl bg-foreground/5" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* 1. Welcome Header Section */}
      <header className="space-y-2 relative overflow-hidden p-6 rounded-2xl glass-panel border border-glass-border/30 bg-gradient-to-r from-neon-violet/5 via-transparent to-transparent">
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-neon-violet/10 blur-xl pointer-events-none" />
        <h1 className="text-3xl font-extrabold text-foreground flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-neon-cyan animate-pulse" />
          <span>
            {user?.username ? t('welcomeUser', { name: user.username }) : t('welcome')}
          </span>
        </h1>
        <p className="text-sm text-foreground-secondary/90 font-light">{t('welcomeMessage')}</p>
      </header>

      {/* 2. Quick Actions Grid */}
      <section aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="sr-only">
          {t('quickActions')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickActionCard
            href="/manage/events/new"
            icon={<CalendarPlus className="h-5 w-5" />}
            label={t('createEvent')}
          />
          <QuickActionCard
            href="/companies/new"
            icon={<Building2 className="h-5 w-5" />}
            label={t('createCompany')}
          />
          <QuickActionCard
            href="/events"
            icon={<Search className="h-5 w-5" />}
            label={t('browseEvents')}
          />
          <QuickActionCard
            href="/profile"
            icon={<User className="h-5 w-5" />}
            label={t('viewProfile')}
          />
        </div>
      </section>

      {/* 3. Main Dashboard Grid Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Left Column: Companies + Events (Takes 2 spans) */}
        <div className="space-y-6 lg:col-span-2">
          
          {/* Section: My Companies */}
          <section aria-labelledby="companies-heading" className="glass-panel rounded-2xl border border-glass-border p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
              <Building2 className="h-5 w-5 text-neon-cyan" />
              <h2 id="companies-heading" className="text-lg font-bold text-foreground">
                {t('myCompanies')}
              </h2>
            </div>
            
            {companies.length === 0 ? (
              <p className="text-sm text-foreground-secondary/80 font-light italic py-4">{t('noCompanies')}</p>
            ) : (
              <ul className="space-y-2.5 list-none p-0" role="list">
                {companies.map(({ role, company }: CompanyRole) => (
                  <li key={company.id}>
                    <Link
                      href={`/companies/${company.id}`}
                      className="flex items-center justify-between rounded-xl border border-glass-border/40 bg-foreground/[0.02] p-4 transition-all duration-300 hover:scale-[1.01] hover:border-neon-violet/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet"
                      aria-label={`${t('viewCompany')}: ${company.name}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-sm font-black text-neon-cyan uppercase">
                          {company.name.charAt(0)}
                        </div>
                        <span className="font-semibold text-foreground">{company.name}</span>
                      </div>
                      <span className="rounded-full bg-neon-violet/10 border border-neon-violet/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-neon-violet">
                        {role === 'ADMIN' ? t('adminBadge') : t('managerBadge')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Section: My Events */}
          <section aria-labelledby="events-heading" className="glass-panel rounded-2xl border border-glass-border p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
              <Calendar className="h-5 w-5 text-neon-violet" />
              <h2 id="events-heading" className="text-lg font-bold text-foreground">
                {t('myEvents')}
              </h2>
            </div>
            
            {eventsLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-foreground/5" />
                ))}
              </div>
            ) : events.length === 0 ? (
              <p className="text-sm text-foreground-secondary/80 font-light italic py-4">{t('noEvents')}</p>
            ) : (
              <ul className="space-y-2.5 list-none p-0" role="list">
                {events.map(({ node: event }: EventEdge) => (
                  <li key={event.id}>
                    <Link
                      href={`/manage/events/${event.id}`}
                      className="flex items-center justify-between rounded-xl border border-glass-border/40 bg-foreground/[0.02] p-4 transition-all duration-300 hover:scale-[1.01] hover:border-neon-magenta/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet"
                    >
                      <div className="min-w-0 pr-4">
                        <p className="truncate font-semibold text-foreground">{event.title}</p>
                        <p className="text-xs text-foreground-secondary/80 font-light mt-1 flex items-center gap-1.5">
                          <span>
                            {new Date(event.startDate).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          {event.venue && (
                            <>
                              <span>·</span>
                              <span className="truncate">{event.venue.name}</span>
                            </>
                          )}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-foreground-secondary/60" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Tickets + Notifications */}
        <div className="space-y-6">
          
          {/* Section: My Tickets */}
          <section aria-labelledby="tickets-heading" className="glass-panel rounded-2xl border border-glass-border p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
              <Ticket className="h-5 w-5 text-neon-magenta" />
              <h2 id="tickets-heading" className="text-lg font-bold text-foreground">
                {t('myTickets')}
              </h2>
            </div>
            
            {ticketsLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-foreground/5" />
                ))}
              </div>
            ) : myTickets.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center space-y-4">
                <div className="p-3 bg-foreground/5 border border-glass-border rounded-full text-foreground-secondary/40">
                  <Ticket className="h-8 w-8" />
                </div>
                <p className="text-sm text-foreground-secondary/80 font-light max-w-[200px]">{t('noTickets')}</p>
                <Button asChild size="sm" className="rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta border-0 text-white font-bold px-6">
                  <Link href="/events">{t('browseEvents')}</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-2.5 list-none p-0" role="list">
                {myTickets.map((ticket) => (
                  <li key={ticket.id}>
                    <Link
                      href={`/tickets/${ticket.id}`}
                      className="flex items-center justify-between rounded-xl border border-glass-border/40 bg-foreground/[0.02] p-3 transition-all duration-300 hover:scale-[1.01] hover:border-neon-cyan/50"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-semibold text-foreground">{ticket.event.title}</p>
                        <p className="text-[10px] text-foreground-secondary/80 font-light mt-0.5">{ticket.ticketType.name}</p>
                      </div>
                      <span className={`ml-2 shrink-0 rounded-full border px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                        ticket.status === 'VALID' || ticket.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : ticket.status === 'USED'
                          ? 'bg-foreground/5 border-glass-border text-foreground-secondary'
                          : 'bg-red-500/10 border-red-500/20 text-red-400'
                      }`}>{ticket.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Section: Notifications */}
          <section aria-labelledby="notifications-heading" className="glass-panel rounded-2xl border border-glass-border p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
              <Bell className="h-5 w-5 text-neon-violet" />
              <h2 id="notifications-heading" className="text-lg font-bold text-foreground">
                {t('notifications')}
              </h2>
            </div>
            
            <div className="flex flex-col items-center py-8 text-center space-y-3">
              <div className="p-3 bg-foreground/5 border border-glass-border rounded-full text-foreground-secondary/40">
                <Bell className="h-7 w-7" />
              </div>
              <p className="text-sm text-foreground-secondary/80 font-light max-w-[200px]">{t('noNotifications')}</p>
            </div>
          </section>
        </div>

      </div>
    </div>
  );
}

/* ─── Sub-Component: QuickActionCard ─── */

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
      className="group flex items-center gap-3 rounded-2xl glass-panel p-4 transition-all duration-300 hover:scale-[1.02] hover:border-neon-violet/50 hover:shadow-[0_0_15px_rgba(123,47,190,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neon-violet/10 border border-neon-violet/20 text-neon-violet transition-colors group-hover:bg-neon-violet/20 group-hover:text-neon-cyan">
        {icon}
      </div>
      <span className="text-sm font-bold text-foreground group-hover:text-neon-cyan transition-colors">{label}</span>
    </Link>
  );
}
