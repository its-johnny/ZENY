import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastContainer } from '@/components/admin/toast-container';
import { useToastStore } from '@/lib/stores/toast-store';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addToast(toast: { type: 'success' | 'error' | 'info'; message: string; duration?: number }) {
  act(() => {
    useToastStore.getState().addToast(toast);
  });
}

function clearToasts() {
  act(() => {
    const { toasts, removeToast } = useToastStore.getState();
    toasts.forEach((t) => removeToast(t.id));
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ToastContainer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    clearToasts();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders nothing when there are no toasts', () => {
    const { container } = render(<ToastContainer />);
    expect(container.firstChild).toBeNull();
  });

  it('renders a success toast with the correct message', () => {
    render(<ToastContainer />);
    addToast({ type: 'success', message: 'Operation successful' });
    expect(screen.getByText('Operation successful')).toBeInTheDocument();
  });

  it('renders an error toast with the correct message', () => {
    render(<ToastContainer />);
    addToast({ type: 'error', message: 'Something went wrong' });
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders an info toast with the correct message', () => {
    render(<ToastContainer />);
    addToast({ type: 'info', message: 'FYI: update available' });
    expect(screen.getByText('FYI: update available')).toBeInTheDocument();
  });

  it('auto-dismisses success toasts after 5 seconds', () => {
    render(<ToastContainer />);
    addToast({ type: 'success', message: 'Will disappear' });

    expect(screen.getByText('Will disappear')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(screen.queryByText('Will disappear')).not.toBeInTheDocument();
  });

  it('auto-dismisses info toasts after 5 seconds', () => {
    render(<ToastContainer />);
    addToast({ type: 'info', message: 'Info toast' });

    expect(screen.getByText('Info toast')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(screen.queryByText('Info toast')).not.toBeInTheDocument();
  });

  it('does NOT auto-dismiss error toasts', () => {
    render(<ToastContainer />);
    addToast({ type: 'error', message: 'Persistent error' });

    act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(screen.getByText('Persistent error')).toBeInTheDocument();
  });

  it('dismisses a toast when the dismiss button is clicked', async () => {
    jest.useRealTimers();
    const user = userEvent.setup();
    render(<ToastContainer />);
    addToast({ type: 'error', message: 'Dismiss me' });

    const dismissButton = screen.getByRole('button', { name: /dismiss notification/i });
    await user.click(dismissButton);

    expect(screen.queryByText('Dismiss me')).not.toBeInTheDocument();
  });

  it('renders multiple toasts simultaneously', () => {
    render(<ToastContainer />);
    addToast({ type: 'success', message: 'First toast' });
    addToast({ type: 'error', message: 'Second toast' });

    expect(screen.getByText('First toast')).toBeInTheDocument();
    expect(screen.getByText('Second toast')).toBeInTheDocument();
  });

  it('uses role="alert" for accessibility', () => {
    render(<ToastContainer />);
    addToast({ type: 'success', message: 'Accessible toast' });

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('respects custom duration for non-error toasts', () => {
    render(<ToastContainer />);
    addToast({ type: 'success', message: 'Custom duration', duration: 2000 });

    expect(screen.getByText('Custom duration')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(screen.queryByText('Custom duration')).not.toBeInTheDocument();
  });
});
