'use client';

import { useEffect } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';
import { useToastStore, type Toast } from '@/lib/backoffice/stores/toast-store';

const TOAST_DURATION_SUCCESS = 5000;
const TOAST_DURATION_INFO = 5000;

function ToastItem({ toast }: { toast: Toast }) {
  const removeToast = useToastStore((s) => s.removeToast);

  useEffect(() => {
    // Error toasts are persistent — no auto-dismiss
    if (toast.type === 'error') return;

    const duration =
      toast.duration ?? (toast.type === 'success' ? TOAST_DURATION_SUCCESS : TOAST_DURATION_INFO);

    const timer = setTimeout(() => {
      removeToast(toast.id);
    }, duration);

    return () => clearTimeout(timer);
  }, [toast.id, toast.type, toast.duration, removeToast]);

  const icon = {
    success: <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" aria-hidden="true" />,
    error: <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" aria-hidden="true" />,
    info: <Info className="h-5 w-5 text-blue-500 flex-shrink-0" aria-hidden="true" />,
  }[toast.type];

  const bgColor = {
    success: 'bg-green-50 border-green-200 dark:bg-green-950/30 dark:border-green-800',
    error: 'bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800',
    info: 'bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800',
  }[toast.type];

  return (
    <div
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-md ${bgColor} animate-in slide-in-from-right-full duration-300`}
    >
      {icon}
      <p className="text-sm text-foreground flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={() => removeToast(toast.id)}
        className="flex-shrink-0 text-foreground-secondary hover:text-foreground transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
