'use client';

import { useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { X, Download, UserCog, Globe, Archive } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@zeny/ui';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BulkActionResult {
  total: number;
  succeeded: number;
  failed: number;
  failures: { id: string; identifier: string; error: string }[];
}

export interface BulkActionsToolbarProps {
  readonly selectedCount: number;
  readonly onClearSelection: () => void;
  readonly onExportCsv?: () => void;
  readonly onAssignRole?: (role: string) => Promise<BulkActionResult>;
  readonly onPublish?: () => Promise<BulkActionResult>;
  readonly onArchive?: () => Promise<BulkActionResult>;
  readonly availableRoles?: string[];
  readonly showRoleAction?: boolean;
  readonly showPublishAction?: boolean;
  readonly showArchiveAction?: boolean;
}

// ---------------------------------------------------------------------------
// executeBulkAction utility
// ---------------------------------------------------------------------------

export async function executeBulkAction<T>(
  ids: string[],
  identifiers: string[],
  action: (id: string) => Promise<T>,
): Promise<BulkActionResult> {
  const results = await Promise.allSettled(ids.map((id) => action(id)));

  const failures: BulkActionResult['failures'] = [];
  let succeeded = 0;

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      succeeded++;
    } else {
      failures.push({
        id: ids[index],
        identifier: identifiers[index] ?? ids[index],
        error: result.reason?.message ?? 'Unknown error',
      });
    }
  });

  return {
    total: ids.length,
    succeeded,
    failed: failures.length,
    failures,
  };
}

// ---------------------------------------------------------------------------
// BulkActionsToolbar Component
// ---------------------------------------------------------------------------

export function BulkActionsToolbar({
  selectedCount,
  onClearSelection,
  onExportCsv,
  onAssignRole,
  onPublish,
  onArchive,
  availableRoles = [],
  showRoleAction = false,
  showPublishAction = false,
  showArchiveAction = false,
}: Readonly<BulkActionsToolbarProps>) {
  const t = useTranslations('bulkActions');

  // Dialog states
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(availableRoles[0] ?? '');
  const [pendingAction, setPendingAction] = useState<'publish' | 'archive' | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastResult, setLastResult] = useState<BulkActionResult | null>(null);

  // Open confirmation dialog for a specific action
  const openConfirmation = useCallback((action: 'publish' | 'archive' | 'assignRole') => {
    if (action === 'assignRole') {
      setRoleDialogOpen(true);
    } else {
      setPendingAction(action);
      setConfirmDialogOpen(true);
    }
  }, []);

  // Execute the pending bulk action after confirmation
  const handleConfirmAction = useCallback(async () => {
    setIsExecuting(true);
    let result: BulkActionResult | null = null;

    try {
      if (pendingAction === 'publish' && onPublish) {
        result = await onPublish();
      } else if (pendingAction === 'archive' && onArchive) {
        result = await onArchive();
      }
    } catch {
      result = { total: selectedCount, succeeded: 0, failed: selectedCount, failures: [] };
    }

    setIsExecuting(false);
    setConfirmDialogOpen(false);

    if (result) {
      setLastResult(result);
      setSummaryDialogOpen(true);
    }
  }, [pendingAction, onPublish, onArchive, selectedCount]);

  // Execute role assignment after role selection
  const handleAssignRole = useCallback(async () => {
    if (!onAssignRole || !selectedRole) return;

    setIsExecuting(true);
    let result: BulkActionResult | null = null;

    try {
      result = await onAssignRole(selectedRole);
    } catch {
      result = { total: selectedCount, succeeded: 0, failed: selectedCount, failures: [] };
    }

    setIsExecuting(false);
    setRoleDialogOpen(false);

    if (result) {
      setLastResult(result);
      setSummaryDialogOpen(true);
    }
  }, [onAssignRole, selectedRole, selectedCount]);

  // Close summary and clear selection
  const handleSummaryClose = useCallback(() => {
    setSummaryDialogOpen(false);
    setLastResult(null);
    setPendingAction(null);
    onClearSelection();
  }, [onClearSelection]);

  // Get summary description text
  const getSummaryDescription = (): string => {
    if (!lastResult) return '';
    if (lastResult.failed === 0) {
      return t('resultSuccess', { succeeded: lastResult.succeeded, total: lastResult.total });
    }
    return t('resultPartialFailure', { succeeded: lastResult.succeeded, failed: lastResult.failed });
  };

  // Don't render toolbar when nothing is selected
  if (selectedCount === 0) return null;

  return (
    <>
      <div
        className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3"
        role="toolbar"
        aria-label={t('toolbar')}
      >
        <span className="text-sm font-medium text-foreground">
          {t('selectedCount', { count: selectedCount })}
        </span>

        <div className="flex items-center gap-2 ml-auto">
          {/* Role assignment action (users) */}
          {showRoleAction && onAssignRole && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => openConfirmation('assignRole')}
              aria-label={t('assignRole')}
            >
              <UserCog className="h-4 w-4 mr-1" />
              {t('assignRole')}
            </Button>
          )}

          {/* Publish action (events) */}
          {showPublishAction && onPublish && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => openConfirmation('publish')}
              aria-label={t('publishSelected')}
            >
              <Globe className="h-4 w-4 mr-1" />
              {t('publishSelected')}
            </Button>
          )}

          {/* Archive action (events) */}
          {showArchiveAction && onArchive && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => openConfirmation('archive')}
              aria-label={t('archiveSelected')}
            >
              <Archive className="h-4 w-4 mr-1" />
              {t('archiveSelected')}
            </Button>
          )}

          {/* Export CSV action */}
          {onExportCsv && (
            <Button
              size="sm"
              variant="outline"
              onClick={onExportCsv}
              aria-label={t('exportCsv')}
            >
              <Download className="h-4 w-4 mr-1" />
              {t('exportCsv')}
            </Button>
          )}

          {/* Clear selection */}
          <Button
            size="sm"
            variant="outline"
            onClick={onClearSelection}
            aria-label={t('clearSelection')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Role Assignment Dialog with confirmation */}
      <Dialog open={roleDialogOpen} onOpenChange={isExecuting ? undefined : setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('assignRoleTitle')}</DialogTitle>
            <DialogDescription>
              {t('assignRoleDescription', { count: selectedCount })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label htmlFor="role-select" className="text-sm font-medium text-foreground-secondary block mb-2">
              {t('selectRole')}
            </label>
            <select
              id="role-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              disabled={isExecuting}
            >
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)} disabled={isExecuting}>
              {t('cancel')}
            </Button>
            <Button onClick={handleAssignRole} disabled={isExecuting || !selectedRole}>
              {isExecuting ? t('processing') : t('confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for publish/archive */}
      <Dialog open={confirmDialogOpen} onOpenChange={isExecuting ? undefined : setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('confirmBulkTitle')}</DialogTitle>
            <DialogDescription>
              {t('confirmBulkDescription', { count: selectedCount })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)} disabled={isExecuting}>
              {t('cancel')}
            </Button>
            <Button onClick={handleConfirmAction} disabled={isExecuting}>
              {isExecuting ? t('processing') : t('confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary Dialog after completion */}
      <Dialog open={summaryDialogOpen} onOpenChange={handleSummaryClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('confirmBulkTitle')}</DialogTitle>
            <DialogDescription>
              {getSummaryDescription()}
            </DialogDescription>
          </DialogHeader>
          {lastResult && lastResult.failures.length > 0 && (
            <div className="py-2">
              <p className="text-sm text-destructive">
                {t('failedItems', {
                  items: lastResult.failures.map((f) => f.identifier).join(', '),
                })}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleSummaryClose}>
              {t('confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
