'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { AUDIT_LOGS_QUERY } from '@zeny/api-client';

interface AuditLogUser {
  id: string;
  email: string;
  username: string;
}

interface AuditLog {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: AuditLogUser | null;
}

interface AuditLogsData {
  auditLogs: {
    edges: { node: AuditLog; cursor: string }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

const RESOURCE_TYPES = [
  '', 'USER', 'COMPANY', 'EVENT', 'TICKET', 'SESSION', 'INVITATION',
];

const ACTIONS = [
  '', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'REGISTER',
  'PASSWORD_RESET', 'ROLE_CHANGE', 'PUBLISH', 'ARCHIVE',
];

export default function AuditLogsPage() {
  const [userId, setUserId] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [after, setAfter] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, loading, error } = useQuery<AuditLogsData>(AUDIT_LOGS_QUERY, {
    variables: {
      userId: userId || undefined,
      resourceType: resourceType || undefined,
      action: action || undefined,
      from: from || undefined,
      to: to || undefined,
      first: 25,
      after,
    },
  });

  const logs = data?.auditLogs?.edges?.map((e) => e.node) ?? [];
  const pageInfo = data?.auditLogs?.pageInfo;

  const handleReset = () => {
    setUserId('');
    setResourceType('');
    setAction('');
    setFrom('');
    setTo('');
    setAfter(null);
    setExpandedId(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Audit Logs</h1>
        <p className="text-foreground-secondary mt-1">
          Immutable record of all administrative and user actions
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-border bg-background-card p-4 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Filters</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label htmlFor="filter-user-id" className="block text-xs text-foreground-secondary mb-1">
              User ID
            </label>
            <input
              id="filter-user-id"
              type="text"
              placeholder="Filter by user ID..."
              value={userId}
              onChange={(e) => { setUserId(e.target.value); setAfter(null); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="filter-resource-type" className="block text-xs text-foreground-secondary mb-1">
              Resource Type
            </label>
            <select
              id="filter-resource-type"
              value={resourceType}
              onChange={(e) => { setResourceType(e.target.value); setAfter(null); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {RESOURCE_TYPES.map((rt) => (
                <option key={rt} value={rt}>{rt || 'All types'}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-action" className="block text-xs text-foreground-secondary mb-1">
              Action
            </label>
            <select
              id="filter-action"
              value={action}
              onChange={(e) => { setAction(e.target.value); setAfter(null); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ACTIONS.map((a) => (
                <option key={a} value={a}>{a || 'All actions'}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-from" className="block text-xs text-foreground-secondary mb-1">
              From
            </label>
            <input
              id="filter-from"
              type="datetime-local"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setAfter(null); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="filter-to" className="block text-xs text-foreground-secondary mb-1">
              To
            </label>
            <input
              id="filter-to"
              type="datetime-local"
              value={to}
              onChange={(e) => { setTo(e.target.value); setAfter(null); }}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-sm bg-background-surface border border-border rounded-md text-foreground hover:bg-background-card transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
          <p className="text-destructive text-sm">{error.message}</p>
        </div>
      )}

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">User</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Action</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Resource</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Resource ID</th>
              <th className="px-4 py-3 text-left font-medium text-foreground-secondary">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-foreground-secondary">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-foreground-secondary">
                  No audit logs found
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <Fragment key={log.id}>
                <tr className="hover:bg-background-surface/50 transition-colors">
                  <td className="px-4 py-3 text-foreground-secondary text-xs whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {log.user ? (
                      <div>
                        <Link
                          href={`/users/${log.user.id}`}
                          className="text-primary hover:underline text-xs font-medium"
                        >
                          {log.user.username}
                        </Link>
                        <p className="text-foreground-secondary text-xs">{log.user.email}</p>
                      </div>
                    ) : (
                      <span className="text-foreground-secondary text-xs">System</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-background-surface border border-border text-foreground">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-foreground-secondary text-xs">{log.resourceType}</td>
                  <td className="px-4 py-3 text-foreground-secondary font-mono text-xs">
                    {log.resourceId ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {log.metadata && Object.keys(log.metadata).length > 0 ? (
                      <button
                        type="button"
                        onClick={() => toggleExpand(log.id)}
                        aria-expanded={expandedId === log.id}
                        aria-controls={`metadata-${log.id}`}
                        className="text-primary hover:underline text-xs"
                      >
                        {expandedId === log.id ? 'Hide' : 'Show'}
                      </button>
                    ) : (
                      <span className="text-foreground-secondary text-xs">—</span>
                    )}
                  </td>
                </tr>
                {expandedId === log.id && log.metadata && (
                  <tr key={`${log.id}-meta`} id={`metadata-${log.id}`}>
                    <td colSpan={6} className="px-4 py-3 bg-background-surface/30">
                      <pre className="text-xs text-foreground font-mono whitespace-pre-wrap break-all">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {pageInfo?.hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setAfter(pageInfo.endCursor)}
            className="px-4 py-2 text-sm bg-background-surface border border-border rounded-md text-foreground hover:bg-background-card transition-colors"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
