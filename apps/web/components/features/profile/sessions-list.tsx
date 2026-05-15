'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { MY_SESSIONS_QUERY, REVOKE_SESSION_MUTATION } from '@zeny/api-client';
import { Button, Card, CardContent } from '@zeny/ui';

interface Session {
  id: string;
  deviceType: string;
  deviceName: string | null;
  ipAddress: string;
  lastActiveAt: string;
  createdAt: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function SessionsList() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const [revoking, setRevoking] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery<{ mySessions: Session[] }>(MY_SESSIONS_QUERY, {
    fetchPolicy: 'network-only',
  });

  const [revokeSession] = useMutation(REVOKE_SESSION_MUTATION, {
    onCompleted: () => {
      setRevoking(null);
      refetch();
    },
    onError: () => setRevoking(null),
  });

  const handleRevoke = (sessionId: string) => {
    setRevoking(sessionId);
    revokeSession({ variables: { sessionId } });
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2].map((i) => (
          <div key={i} className="h-16 w-full animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  const sessions = data?.mySessions ?? [];

  if (sessions.length === 0) {
    return <p className="text-sm text-foreground-secondary">{t('noSessions')}</p>;
  }

  return (
    <div className="space-y-2">
      {sessions.map((session: Session, index: number) => {
        const isCurrentSession = index === 0;
        const displayName = session.deviceName ?? session.deviceType ?? t('unknownDevice');

        return (
          <Card key={session.id} className="bg-background border-border">
            <CardContent className="flex items-center justify-between py-4">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
                  {isCurrentSession && (
                    <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                      {t('currentSession')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-foreground-secondary">
                  {session.ipAddress} · {t('lastActive', { date: formatDate(session.lastActiveAt) })}
                </p>
              </div>

              {!isCurrentSession && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRevoke(session.id)}
                  disabled={revoking === session.id}
                  className="ml-4 shrink-0 border-destructive/50 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                >
                  {revoking === session.id ? tCommon('revoking') : t('revoke')}
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
