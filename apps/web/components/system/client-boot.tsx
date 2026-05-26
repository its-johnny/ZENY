'use client';

/** Side-effect imports that must run before any client fetch / Apollo traffic. */
import '@/lib/browser-rejection-guard';

export function ClientBoot({ children }: { children: React.ReactNode }) {
  return children;
}
