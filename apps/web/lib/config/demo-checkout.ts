/**
 * DEMO checkout is opt-in via `NEXT_PUBLIC_DEMO_MODE=true`.
 * The API must also run with `DEMO_MODE=true` (enabled by default in dev).
 */
export function isDemoCheckoutEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}
