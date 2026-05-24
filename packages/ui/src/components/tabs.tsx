import * as React from 'react';
import { cn } from '../lib/utils';

export interface TabItem {
  id: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  tabClassName?: string;
  activeTabClassName?: string;
}

export function Tabs({
  items,
  activeId,
  onChange,
  className,
  tabClassName,
  activeTabClassName,
}: TabsProps) {
  return (
    <div
      className={cn(
        'flex items-center space-x-1 rounded-lg bg-black/40 border border-white/10 p-1 backdrop-blur-md',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              'flex-1 rounded-md px-3 py-1.5 text-sm font-medium text-white/60 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 hover:text-white',
              isActive &&
                'bg-white/10 text-white shadow-sm border border-white/10 font-semibold',
              item.disabled && 'opacity-40 cursor-not-allowed',
              isActive ? activeTabClassName : '',
              tabClassName
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
