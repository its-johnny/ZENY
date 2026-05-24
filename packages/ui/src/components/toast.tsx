import * as React from 'react';
import { cn } from '../lib/utils';

export interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
  onClose: () => void;
}

export function Toast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const typeStyles = {
    success: 'bg-emerald-950/90 border-emerald-500/30 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]',
    error: 'bg-rose-950/90 border-rose-500/30 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.15)]',
    warning: 'bg-amber-950/90 border-amber-500/30 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]',
    info: 'bg-blue-950/90 border-blue-500/30 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]',
  };

  return (
    <div
      className={cn(
        'fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border backdrop-blur-md text-sm font-semibold max-w-sm animate-in slide-in-from-bottom-5 fade-in duration-200',
        typeStyles[type]
      )}
    >
      <div className="flex-1">{message}</div>
      <button
        onClick={onClose}
        className="text-white/40 hover:text-white transition-colors duration-150"
      >
        &times;
      </button>
    </div>
  );
}
