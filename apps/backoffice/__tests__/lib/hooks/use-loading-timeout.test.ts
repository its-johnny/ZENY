import { renderHook, act } from '@testing-library/react';
import { useLoadingTimeout } from '@/lib/hooks/use-loading-timeout';

describe('useLoadingTimeout', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns false when not loading', () => {
    const { result } = renderHook(() => useLoadingTimeout(false));
    expect(result.current).toBe(false);
  });

  it('returns false when loading has not exceeded the timeout', () => {
    const { result } = renderHook(() => useLoadingTimeout(true));

    act(() => {
      jest.advanceTimersByTime(29000);
    });

    expect(result.current).toBe(false);
  });

  it('returns true when loading exceeds the default 30s timeout', () => {
    const { result } = renderHook(() => useLoadingTimeout(true));

    act(() => {
      jest.advanceTimersByTime(30000);
    });

    expect(result.current).toBe(true);
  });

  it('uses a custom timeout value', () => {
    const { result } = renderHook(() => useLoadingTimeout(true, 5000));

    act(() => {
      jest.advanceTimersByTime(4999);
    });

    expect(result.current).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(result.current).toBe(true);
  });

  it('resets timedOut to false when loading becomes false', () => {
    const { result, rerender } = renderHook(
      ({ loading }) => useLoadingTimeout(loading),
      { initialProps: { loading: true } },
    );

    act(() => {
      jest.advanceTimersByTime(30000);
    });

    expect(result.current).toBe(true);

    rerender({ loading: false });

    expect(result.current).toBe(false);
  });

  it('resets the timer when loading toggles off and on', () => {
    const { result, rerender } = renderHook(
      ({ loading }) => useLoadingTimeout(loading, 10000),
      { initialProps: { loading: true } },
    );

    act(() => {
      jest.advanceTimersByTime(8000);
    });

    expect(result.current).toBe(false);

    // Stop loading
    rerender({ loading: false });
    expect(result.current).toBe(false);

    // Start loading again
    rerender({ loading: true });

    act(() => {
      jest.advanceTimersByTime(9000);
    });

    expect(result.current).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current).toBe(true);
  });
});
