import { act } from '@testing-library/react';
import { useToastStore } from '@/lib/stores/toast-store';

describe('useToastStore', () => {
  beforeEach(() => {
    // Reset store state between tests
    act(() => {
      const { toasts, removeToast } = useToastStore.getState();
      toasts.forEach((t) => removeToast(t.id));
    });
  });

  it('starts with an empty toasts array', () => {
    const { toasts } = useToastStore.getState();
    expect(toasts).toEqual([]);
  });

  it('adds a toast with a generated id', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'success', message: 'User created' });
    });

    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].type).toBe('success');
    expect(toasts[0].message).toBe('User created');
    expect(toasts[0].id).toMatch(/^toast-/);
  });

  it('adds multiple toasts', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'success', message: 'First' });
      useToastStore.getState().addToast({ type: 'error', message: 'Second' });
      useToastStore.getState().addToast({ type: 'info', message: 'Third' });
    });

    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(3);
    expect(toasts[0].message).toBe('First');
    expect(toasts[1].message).toBe('Second');
    expect(toasts[2].message).toBe('Third');
  });

  it('removes a toast by id', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'success', message: 'To remove' });
    });

    const { toasts } = useToastStore.getState();
    const toastId = toasts[0].id;

    act(() => {
      useToastStore.getState().removeToast(toastId);
    });

    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('removes only the specified toast', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'success', message: 'Keep' });
      useToastStore.getState().addToast({ type: 'error', message: 'Remove' });
    });

    const { toasts } = useToastStore.getState();
    const removeId = toasts[1].id;

    act(() => {
      useToastStore.getState().removeToast(removeId);
    });

    const remaining = useToastStore.getState().toasts;
    expect(remaining).toHaveLength(1);
    expect(remaining[0].message).toBe('Keep');
  });

  it('preserves custom duration when provided', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'info', message: 'Custom', duration: 3000 });
    });

    const { toasts } = useToastStore.getState();
    expect(toasts[0].duration).toBe(3000);
  });

  it('generates unique ids for each toast', () => {
    act(() => {
      useToastStore.getState().addToast({ type: 'success', message: 'A' });
      useToastStore.getState().addToast({ type: 'success', message: 'B' });
    });

    const { toasts } = useToastStore.getState();
    expect(toasts[0].id).not.toBe(toasts[1].id);
  });
});
