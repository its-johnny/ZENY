'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { X, Download, UserCog, Eye } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@zeny/ui';

interface BulkActionsToolbarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onExportCsv?: () => void;
  onAssignRole?: (role: string) => void;
  onChangeVisibility?: (visible: boolean) => void;
  availableRoles?: string[];
  showRoleAction?: boolean;
  showVisibilityAction?: boolean;
}

export function BulkActionsToolbar({
  selectedCount,
  onClearSelection,
  onExportCsv,
  onAssignRole,
  onChangeVisibility,
  availableRoles = [],
  showRoleAction = false,
  showVisibilityAction = false,
}: BulkActionsToolbarProps) {
  const t = useTranslations('bulkActions');
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [visibilityDialogOpen, setVisibilityDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(availableRoles[0] ?? '');

  if (selectedCount === 0) return null;

  const handleAssignRole = () => {
    if (onAssignRole && selectedRole) {
      onAssignRole(selectedRole);
    }
    setRoleDialogOpen(false);
  };

  const handleChangeVisibility = (visible: boolean) => {
    if (onChangeVisibility) {
      onChangeVisibility(visible);
    }
    setVisibilityDialogOpen(false);
  };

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
          {showRoleAction && onAssignRole && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRoleDialogOpen(true)}
              aria-label={t('assignRole')}
            >
              <UserCog className="h-4 w-4 mr-1" />
              {t('assignRole')}
            </Button>
          )}

          {showVisibilityAction && onChangeVisibility && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setVisibilityDialogOpen(true)}
              aria-label={t('changeVisibility')}
            >
              <Eye className="h-4 w-4 mr-1" />
              {t('changeVisibility')}
            </Button>
          )}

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

      {/* Role Assignment Dialog */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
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
            >
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)}>
              {t('cancel')}
            </Button>
            <Button onClick={handleAssignRole}>
              {t('confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Visibility Dialog */}
      <Dialog open={visibilityDialogOpen} onOpenChange={setVisibilityDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('changeVisibilityTitle')}</DialogTitle>
            <DialogDescription>
              {t('changeVisibilityDescription', { count: selectedCount })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => handleChangeVisibility(true)}
            >
              {t('makeVisible')}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => handleChangeVisibility(false)}
            >
              {t('makeHidden')}
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVisibilityDialogOpen(false)}>
              {t('cancel')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
