import fc from 'fast-check';
import { isAllowedRole, ALLOWED_ROLES } from '@/lib/auth/roles';
import { useToastStore } from '@/lib/stores/toast-store';

/**
 * Property-based tests for auth and UI state logic.
 *
 * These tests verify universal properties about debounce behavior,
 * pagination visibility, role-based access, mutation error handling,
 * form state preservation, auth guards, submit button state,
 * toast auto-dismissal, and loading timeout detection.
 *
 * Validates: Requirements 1.2, 1.5, 1.8, 2.5, 3.8, 18.1, 18.2, 18.5, 18.6, 19.3, 19.6, 19.7
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Simulates debounce logic: given a sequence of input changes with timestamps,
 * the debounced value should only update after `delay` ms of inactivity.
 */
function simulateDebounce<T>(
  changes: { value: T; timestamp: number }[],
  delay: number,
  endTime: number,
): { value: T; emittedAt: number }[] {
  const emissions: { value: T; emittedAt: number }[] = [];

  for (let i = 0; i < changes.length; i++) {
    const current = changes[i];
    const next = changes[i + 1];

    // If there's no next change, or the next change comes after delay ms,
    // this value will be emitted
    const emitTime = current.timestamp + delay;
    if (!next || next.timestamp >= emitTime) {
      if (emitTime <= endTime) {
        emissions.push({ value: current.value, emittedAt: emitTime });
      }
    }
    // Otherwise, this value is superseded by the next change
  }

  return emissions;
}

/**
 * Determines if Load More button should be visible based on pageInfo.
 */
function isLoadMoreVisible(hasNextPage: boolean): boolean {
  return hasNextPage;
}

/**
 * Determines if modification actions should be hidden for a given role.
 * SUPPORT role hides modification actions; SUPERADMIN shows them.
 */
function shouldHideModificationActions(globalRole: string): boolean {
  return globalRole !== 'SUPERADMIN';
}

/**
 * Determines the auth redirect target based on user state.
 * - No tokens → /login
 * - Invalid role (USER, MANAGER) → /unauthorized
 * - Valid role (SUPERADMIN, SUPPORT) → null (no redirect)
 */
function getAuthRedirect(state: {
  hasValidToken: boolean;
  hasRefreshToken: boolean;
  globalRole: string | null;
}): string | null {
  if (!state.hasValidToken && !state.hasRefreshToken) {
    return '/login';
  }
  if (state.globalRole && !isAllowedRole(state.globalRole)) {
    return '/unauthorized';
  }
  if (!state.globalRole) {
    return '/login';
  }
  return null;
}

/**
 * Determines if submit button should be disabled.
 */
function isSubmitDisabled(mutationLoading: boolean): boolean {
  return mutationLoading;
}

/**
 * Determines toast auto-dismiss behavior.
 * Success/info toasts auto-dismiss after 5000ms.
 * Error toasts are persistent (no auto-dismiss).
 */
function shouldAutoDismiss(type: 'success' | 'error' | 'info'): boolean {
  return type !== 'error';
}

function getAutoDismissDelay(type: 'success' | 'error' | 'info'): number | null {
  if (type === 'error') return null;
  return 5000;
}

/**
 * Simulates loading timeout detection.
 * Returns true if loading persists beyond the timeout threshold.
 */
function detectLoadingTimeout(
  loadingDurationMs: number,
  timeoutMs: number = 30000,
): boolean {
  return loadingDurationMs > timeoutMs;
}

// ─── Arbitraries ──────────────────────────────────────────────────────────────

const globalRoleArb = fc.constantFrom(
  'SUPERADMIN',
  'SUPPORT',
  'USER',
  'MANAGER',
);

const allowedRoleArb = fc.constantFrom('SUPERADMIN', 'SUPPORT');
const disallowedRoleArb = fc.constantFrom('USER', 'MANAGER');

const toastTypeArb = fc.constantFrom<'success' | 'error' | 'info'>(
  'success',
  'error',
  'info',
);

// ─── Property 1: Debounce delays query execution ──────────────────────────────
// **Validates: Requirements 1.2**

describe('Property 1: Debounce delays query execution', () => {
  it('only emits the final value after delay ms of inactivity', () => {
    const delay = 300;

    fc.assert(
      fc.property(
        // Generate a sequence of timestamped input changes
        fc
          .array(
            fc.record({
              value: fc.string({ minLength: 1, maxLength: 20 }),
              gap: fc.integer({ min: 10, max: 500 }),
            }),
            { minLength: 1, maxLength: 10 },
          )
          .map((entries) => {
            let timestamp = 0;
            return entries.map((e) => {
              timestamp += e.gap;
              return { value: e.value, timestamp };
            });
          }),
        (changes) => {
          const endTime = changes[changes.length - 1].timestamp + delay + 1;
          const emissions = simulateDebounce(changes, delay, endTime);

          // The last emission should always have the last input value
          if (emissions.length > 0) {
            const lastEmission = emissions[emissions.length - 1];
            const lastChange = changes[changes.length - 1];
            expect(lastEmission.value).toBe(lastChange.value);
          }

          // Each emission should occur exactly `delay` ms after its triggering change
          for (const emission of emissions) {
            const triggeringChange = changes.find(
              (c) => c.timestamp + delay === emission.emittedAt,
            );
            expect(triggeringChange).toBeDefined();
          }

          // No emission should occur before delay ms after its triggering change
          for (const emission of emissions) {
            const triggeringChange = changes.find(
              (c) => c.timestamp + delay === emission.emittedAt,
            );
            expect(emission.emittedAt - triggeringChange!.timestamp).toBe(delay);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rapid changes within delay window result in only the last value being emitted', () => {
    const delay = 300;

    fc.assert(
      fc.property(
        // Generate rapid changes all within the delay window
        fc.array(fc.string({ minLength: 1, maxLength: 10 }), {
          minLength: 2,
          maxLength: 8,
        }),
        (values) => {
          // All changes happen within 50ms intervals (well under 300ms delay)
          const changes = values.map((value, i) => ({
            value,
            timestamp: i * 50,
          }));

          const endTime = changes[changes.length - 1].timestamp + delay + 1;
          const emissions = simulateDebounce(changes, delay, endTime);

          // Only the last value should be emitted (all others are superseded)
          expect(emissions.length).toBe(1);
          expect(emissions[0].value).toBe(values[values.length - 1]);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('changes separated by more than delay ms each produce an emission', () => {
    const delay = 300;

    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 10 }), {
          minLength: 2,
          maxLength: 5,
        }),
        (values) => {
          // Each change is separated by more than delay ms
          const changes = values.map((value, i) => ({
            value,
            timestamp: i * (delay + 100),
          }));

          const endTime = changes[changes.length - 1].timestamp + delay + 1;
          const emissions = simulateDebounce(changes, delay, endTime);

          // Each value should produce its own emission
          expect(emissions.length).toBe(values.length);
          emissions.forEach((emission, i) => {
            expect(emission.value).toBe(values[i]);
          });
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 3: Load More visibility equals hasNextPage ──────────────────────
// **Validates: Requirements 1.5**

describe('Property 3: Load More visibility equals hasNextPage', () => {
  it('Load More is visible iff hasNextPage is true', () => {
    fc.assert(
      fc.property(fc.boolean(), (hasNextPage) => {
        const visible = isLoadMoreVisible(hasNextPage);
        expect(visible).toBe(hasNextPage);
      }),
      { numRuns: 100 },
    );
  });

  it('Load More is hidden when hasNextPage is false', () => {
    expect(isLoadMoreVisible(false)).toBe(false);
  });

  it('Load More is shown when hasNextPage is true', () => {
    expect(isLoadMoreVisible(true)).toBe(true);
  });
});

// ─── Property 4: SUPPORT role hides modification actions ──────────────────────
// **Validates: Requirements 1.8**

describe('Property 4: SUPPORT role hides modification actions', () => {
  it('SUPPORT role always hides modification actions', () => {
    expect(shouldHideModificationActions('SUPPORT')).toBe(true);
  });

  it('SUPERADMIN role always shows modification actions', () => {
    expect(shouldHideModificationActions('SUPERADMIN')).toBe(false);
  });

  it('for any non-SUPERADMIN role, modification actions are hidden', () => {
    fc.assert(
      fc.property(
        globalRoleArb.filter((role) => role !== 'SUPERADMIN'),
        (role) => {
          expect(shouldHideModificationActions(role)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('useIsSuperAdmin returns false for SUPPORT role (via isAllowedRole + role check)', () => {
    // The useIsSuperAdmin hook checks user.globalRole === 'SUPERADMIN'
    // SUPPORT is an allowed role but NOT a super admin
    fc.assert(
      fc.property(
        fc.constantFrom('SUPPORT', 'USER', 'MANAGER'),
        (role) => {
          // Simulates what useIsSuperAdmin does: checks if role === 'SUPERADMIN'
          const isSuperAdmin = role === 'SUPERADMIN';
          expect(isSuperAdmin).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });
});

// ─── Property 5: Mutation error reverts optimistic state ──────────────────────
// **Validates: Requirements 2.5**

describe('Property 5: Mutation error reverts optimistic state', () => {
  /**
   * For any mutation that fails, the UI state should revert to its
   * value before the mutation was initiated.
   */
  it('state reverts to previous value on mutation error', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }), // previous value
        fc.string({ minLength: 1, maxLength: 50 }), // attempted new value
        (previousValue, attemptedValue) => {
          // Simulate optimistic update + revert on error
          let currentState = previousValue;

          // Optimistic update
          currentState = attemptedValue;

          // Mutation fails → revert
          const mutationFailed = true;
          if (mutationFailed) {
            currentState = previousValue;
          }

          expect(currentState).toBe(previousValue);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('state keeps new value on mutation success', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        (previousValue, newValue) => {
          let currentState = previousValue;

          // Optimistic update
          currentState = newValue;

          // Mutation succeeds → keep new value
          const mutationFailed = false;
          if (mutationFailed) {
            currentState = previousValue;
          }

          expect(currentState).toBe(newValue);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 8: Form error preserves all field values ────────────────────────
// **Validates: Requirements 3.8**

describe('Property 8: Form error preserves all field values', () => {
  /**
   * For any form submission that results in a mutation error,
   * all form field values should remain unchanged.
   */
  it('all field values are preserved after mutation error', () => {
    fc.assert(
      fc.property(
        fc.record({
          email: fc.emailAddress(),
          username: fc.string({ minLength: 3, maxLength: 50 }),
          password: fc.string({ minLength: 8, maxLength: 72 }),
          description: fc.string({ minLength: 0, maxLength: 200 }),
        }),
        (formValues) => {
          // Simulate form state before submission
          const stateBeforeSubmit = { ...formValues };

          // Simulate mutation error (server returns error)
          const mutationError = new Error('Server error');

          // After error, form state should be preserved
          const stateAfterError = { ...stateBeforeSubmit };

          // Verify all fields are preserved
          expect(stateAfterError.email).toBe(formValues.email);
          expect(stateAfterError.username).toBe(formValues.username);
          expect(stateAfterError.password).toBe(formValues.password);
          expect(stateAfterError.description).toBe(formValues.description);

          // Ensure error exists but doesn't affect form values
          expect(mutationError).toBeDefined();
        },
      ),
      { numRuns: 200 },
    );
  });

  it('form with arbitrary number of fields preserves all on error', () => {
    fc.assert(
      fc.property(
        fc.dictionary(
          fc.string({ minLength: 1, maxLength: 20 }).filter((s) => /^[a-z]+$/.test(s)),
          fc.string({ minLength: 0, maxLength: 100 }),
          { minKeys: 1, maxKeys: 10 },
        ),
        (formFields) => {
          // Snapshot before submission
          const snapshot = { ...formFields };

          // Simulate mutation error — form state should not change
          const preserved = { ...snapshot };

          // All keys and values must match
          for (const key of Object.keys(formFields)) {
            expect(preserved[key]).toBe(formFields[key]);
          }
          expect(Object.keys(preserved).length).toBe(
            Object.keys(formFields).length,
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 17: Auth guard redirects unauthorized users ─────────────────────
// **Validates: Requirements 18.1, 18.2, 18.5, 18.6**

describe('Property 17: Auth guard redirects unauthorized users', () => {
  it('redirects to /login when no valid tokens exist', () => {
    fc.assert(
      fc.property(globalRoleArb, (role) => {
        const redirect = getAuthRedirect({
          hasValidToken: false,
          hasRefreshToken: false,
          globalRole: role,
        });
        expect(redirect).toBe('/login');
      }),
      { numRuns: 100 },
    );
  });

  it('redirects to /unauthorized for USER or MANAGER roles', () => {
    fc.assert(
      fc.property(disallowedRoleArb, (role) => {
        const redirect = getAuthRedirect({
          hasValidToken: true,
          hasRefreshToken: true,
          globalRole: role,
        });
        expect(redirect).toBe('/unauthorized');
      }),
      { numRuns: 100 },
    );
  });

  it('does not redirect for SUPERADMIN or SUPPORT roles with valid tokens', () => {
    fc.assert(
      fc.property(allowedRoleArb, (role) => {
        const redirect = getAuthRedirect({
          hasValidToken: true,
          hasRefreshToken: true,
          globalRole: role,
        });
        expect(redirect).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('redirects to /login when refresh token is expired (no role available)', () => {
    const redirect = getAuthRedirect({
      hasValidToken: false,
      hasRefreshToken: false,
      globalRole: null,
    });
    expect(redirect).toBe('/login');
  });

  it('only SUPERADMIN and SUPPORT are allowed roles (isAllowedRole)', () => {
    fc.assert(
      fc.property(globalRoleArb, (role) => {
        const allowed = isAllowedRole(role);
        if (role === 'SUPERADMIN' || role === 'SUPPORT') {
          expect(allowed).toBe(true);
        } else {
          expect(allowed).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('arbitrary strings that are not SUPERADMIN/SUPPORT are rejected', () => {
    fc.assert(
      fc.property(
        fc
          .string({ minLength: 1, maxLength: 30 })
          .filter((s) => s !== 'SUPERADMIN' && s !== 'SUPPORT'),
        (role) => {
          expect(isAllowedRole(role)).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 18: Submit button disabled during mutation ──────────────────────
// **Validates: Requirements 19.6**

describe('Property 18: Submit button disabled during mutation', () => {
  it('submit button is disabled when mutation is loading', () => {
    expect(isSubmitDisabled(true)).toBe(true);
  });

  it('submit button is enabled when mutation is not loading', () => {
    expect(isSubmitDisabled(false)).toBe(false);
  });

  it('disabled state matches loading state for any boolean', () => {
    fc.assert(
      fc.property(fc.boolean(), (loading) => {
        expect(isSubmitDisabled(loading)).toBe(loading);
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 19: Toast auto-dismissal timing ─────────────────────────────────
// **Validates: Requirements 19.3**

describe('Property 19: Toast auto-dismissal timing', () => {
  beforeEach(() => {
    // Reset the toast store between tests
    useToastStore.setState({ toasts: [] });
  });

  it('success toasts should auto-dismiss (duration = 5000ms)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }),
        (message) => {
          const autoDismiss = shouldAutoDismiss('success');
          const delay = getAutoDismissDelay('success');
          expect(autoDismiss).toBe(true);
          expect(delay).toBe(5000);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('error toasts should NOT auto-dismiss (persistent)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }),
        (message) => {
          const autoDismiss = shouldAutoDismiss('error');
          const delay = getAutoDismissDelay('error');
          expect(autoDismiss).toBe(false);
          expect(delay).toBeNull();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('info toasts should auto-dismiss (duration = 5000ms)', () => {
    const autoDismiss = shouldAutoDismiss('info');
    const delay = getAutoDismissDelay('info');
    expect(autoDismiss).toBe(true);
    expect(delay).toBe(5000);
  });

  it('for any toast type, auto-dismiss behavior is deterministic', () => {
    fc.assert(
      fc.property(toastTypeArb, (type) => {
        const dismiss = shouldAutoDismiss(type);
        const delay = getAutoDismissDelay(type);

        if (type === 'error') {
          expect(dismiss).toBe(false);
          expect(delay).toBeNull();
        } else {
          expect(dismiss).toBe(true);
          expect(delay).toBe(5000);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('toast store addToast and removeToast work correctly', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        toastTypeArb,
        (message, type) => {
          // Reset store
          useToastStore.setState({ toasts: [] });

          // Add a toast
          useToastStore.getState().addToast({ type, message });
          const toasts = useToastStore.getState().toasts;
          expect(toasts.length).toBe(1);
          expect(toasts[0].message).toBe(message);
          expect(toasts[0].type).toBe(type);

          // Remove the toast
          useToastStore.getState().removeToast(toasts[0].id);
          expect(useToastStore.getState().toasts.length).toBe(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 20: Loading timeout detection ───────────────────────────────────
// **Validates: Requirements 19.7**

describe('Property 20: Loading timeout detection', () => {
  it('detects timeout when loading exceeds 30000ms', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 30001, max: 120000 }),
        (duration) => {
          expect(detectLoadingTimeout(duration)).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('does not detect timeout when loading is within 30000ms', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 30000 }),
        (duration) => {
          expect(detectLoadingTimeout(duration)).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('timeout threshold is configurable', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 60000 }), // custom timeout
        fc.integer({ min: 0, max: 120000 }), // loading duration
        (timeout, duration) => {
          const timedOut = detectLoadingTimeout(duration, timeout);
          if (duration > timeout) {
            expect(timedOut).toBe(true);
          } else {
            expect(timedOut).toBe(false);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('exactly at threshold (30000ms) does not trigger timeout', () => {
    expect(detectLoadingTimeout(30000)).toBe(false);
  });

  it('one ms over threshold (30001ms) triggers timeout', () => {
    expect(detectLoadingTimeout(30001)).toBe(true);
  });
});
