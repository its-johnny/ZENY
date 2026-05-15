'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { REMOVE_MANAGER_MUTATION, COMPANY_WITH_MANAGERS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';

interface Manager {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
}

interface ManagersListProps {
  companyId: string;
  managers: Manager[];
  currentUserId: string;
}

export function ManagersList({ companyId, managers, currentUserId }: ManagersListProps) {
  const t = useTranslations('companies');
  const tCommon = useTranslations('common');
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const [removeManager] = useMutation(REMOVE_MANAGER_MUTATION, {
    refetchQueries: [{ query: COMPANY_WITH_MANAGERS_QUERY, variables: { id: companyId } }],
    onCompleted: () => {
      setRemovingId(null);
      setRemoveError(null);
    },
    onError: (error) => {
      setRemovingId(null);
      setRemoveError(error.message || t('removeFailed'));
    },
  });

  const handleRemove = (userId: string) => {
    setRemovingId(userId);
    setRemoveError(null);
    removeManager({ variables: { companyId, userId } });
  };

  if (managers.length === 0) {
    return (
      <p className="text-sm text-foreground-secondary">
        {t('noManagers')}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {removeError && <p className="text-sm text-destructive">{removeError}</p>}
      {managers.map((manager) => {
        const isCurrentUser = manager.id === currentUserId;
        const initial = manager.username.charAt(0).toUpperCase();

        return (
          <div
            key={manager.id}
            className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted">
                {manager.avatarUrl ? (
                  <Image
                    src={manager.avatarUrl}
                    alt={`${manager.username} avatar`}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-muted-foreground">
                    {initial}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{manager.username}</p>
                <p className="text-xs text-foreground-secondary">{manager.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground-secondary capitalize">
                {manager.role.toLowerCase().replace('_', ' ')}
              </span>
              {!isCurrentUser && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={removingId === manager.id}
                  onClick={() => handleRemove(manager.id)}
                  className="text-destructive hover:text-destructive border-destructive/30 hover:border-destructive"
                >
                  {removingId === manager.id ? tCommon('removing') : t('remove')}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
