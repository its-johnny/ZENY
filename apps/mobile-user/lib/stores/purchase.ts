/**
 * Purchase Store — Manages the ticket purchase flow state.
 * Ephemeral state (no persistence) — resets between purchases.
 *
 * Validates: Requirements 4.1, 4.3, 4.7
 *
 * Flow:
 * 1. User selects ticket quantities via setQuantity()
 * 2. initiatePurchase(eventId) creates the order on the backend (reserves stock 15 min)
 * 3. Stripe Payment Sheet is presented externally (using currentOrder.clientSecret)
 * 4. confirmPayment() is called after Payment Sheet succeeds → triggers pollStatus()
 * 5. pollStatus() polls order status every 2s, max 30 attempts (60s timeout)
 * 6. reset() clears all state for a new purchase
 */
import { create } from 'zustand';
import { gql } from '@apollo/client';
import { apolloClient } from '@/lib/apollo/client';

// ─── Inline GraphQL Operations ────────────────────────────────────────────────

const PURCHASE_TICKETS_MUTATION = gql`
  mutation PurchaseTickets($input: PurchaseTicketsInput!) {
    purchaseTickets(input: $input) {
      id
      eventId
      totalAmount
      currency
      status
      clientSecret
      expiresAt
      tickets {
        id
        status
        qrCodeHash
        ticketType {
          id
          name
          price
          currency
        }
        event {
          id
          title
          startDate
          venue {
            id
            name
            address
          }
        }
      }
    }
  }
`;

const ORDER_STATUS_QUERY = gql`
  query OrderStatus($orderId: ID!) {
    order(id: $orderId) {
      id
      eventId
      totalAmount
      currency
      status
      clientSecret
      tickets {
        id
        status
        qrCodeHash
        ticketType {
          id
          name
          price
          currency
        }
        event {
          id
          title
          startDate
          venue {
            id
            name
            address
          }
        }
      }
      insertedAt
    }
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrderItem {
  ticketTypeId: string;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
}

export interface TicketDisplay {
  id: string;
  status: string;
  qrCodeHash: string | null;
  ticketType?: {
    id: string;
    name: string;
    price: number;
    currency: string;
  };
  event?: {
    id: string;
    title: string;
    startDate: string;
    venue?: {
      id: string;
      name: string;
      address: string;
    };
  };
}

export type PurchaseOrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  // Backend uses lowercase statuses in some contexts
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface PurchaseOrder {
  id: string;
  eventId: string;
  status: PurchaseOrderStatus;
  totalAmount: number;
  currency: string;
  clientSecret: string | null;
  items: OrderItem[];
  tickets?: TicketDisplay[];
  createdAt: string;
}

export interface PurchaseStore {
  currentOrder: PurchaseOrder | null;
  selectedItems: Record<string, number>; // ticketTypeId → quantity
  isProcessing: boolean;
  error: string | null;

  setQuantity: (ticketTypeId: string, qty: number) => void;
  initiatePurchase: (eventId: string) => Promise<PurchaseOrder>;
  confirmPayment: () => Promise<void>;
  pollStatus: () => Promise<void>;
  reset: () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const POLL_MAX_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 2000;

// ─── GraphQL Response Types ───────────────────────────────────────────────────

interface PurchaseTicketsResponse {
  purchaseTickets: {
    id: string;
    eventId: string;
    totalAmount: number;
    currency: string;
    status: PurchaseOrderStatus;
    clientSecret: string | null;
    expiresAt: string | null;
    insertedAt?: string;
    tickets?: TicketDisplay[];
  };
}

interface OrderStatusResponse {
  order: {
    id: string;
    eventId: string;
    totalAmount: number;
    currency: string;
    status: PurchaseOrderStatus;
    clientSecret: string | null;
    tickets?: TicketDisplay[];
    insertedAt?: string;
  } | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Checks if the order status represents a terminal state (no more polling needed).
 */
function isTerminalStatus(status: PurchaseOrderStatus): boolean {
  const terminal: PurchaseOrderStatus[] = [
    'COMPLETED',
    'FAILED',
    'CANCELLED',
    'paid',
    'failed',
    'cancelled',
    'expired',
  ];
  return terminal.includes(status);
}

/**
 * Checks if the order status represents a successful completion.
 */
function isSuccessStatus(status: PurchaseOrderStatus): boolean {
  return status === 'COMPLETED' || status === 'paid';
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const usePurchaseStore = create<PurchaseStore>((set, get) => ({
  // ─── Initial State ──────────────────────────────────────────────────────────
  currentOrder: null,
  selectedItems: {},
  isProcessing: false,
  error: null,

  // ─── setQuantity() ──────────────────────────────────────────────────────────
  // Sets the quantity for a specific ticket type. Removes the entry if qty is 0.
  setQuantity: (ticketTypeId: string, qty: number) => {
    set((state) => {
      const next = { ...state.selectedItems };
      if (qty <= 0) {
        delete next[ticketTypeId];
      } else {
        next[ticketTypeId] = qty;
      }
      return { selectedItems: next, error: null };
    });
  },

  // ─── initiatePurchase() ─────────────────────────────────────────────────────
  // Creates the order on the backend. Reserves stock atomically for 15 minutes.
  // Returns the PurchaseOrder with clientSecret for Stripe Payment Sheet.
  initiatePurchase: async (eventId: string): Promise<PurchaseOrder> => {
    const { selectedItems } = get();

    const items = Object.entries(selectedItems)
      .filter(([, qty]) => qty > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));

    if (items.length === 0) {
      const err = 'No items selected';
      set({ error: err });
      throw new Error(err);
    }

    set({ isProcessing: true, error: null });

    try {
      const { data } = await apolloClient.mutate<PurchaseTicketsResponse>({
        mutation: PURCHASE_TICKETS_MUTATION,
        variables: { input: { eventId, items } },
      });

      const raw = data?.purchaseTickets;
      if (!raw) {
        throw new Error('No order returned from server');
      }

      const order: PurchaseOrder = {
        id: raw.id,
        eventId: raw.eventId ?? eventId,
        status: raw.status,
        totalAmount: raw.totalAmount,
        currency: raw.currency,
        clientSecret: raw.clientSecret ?? null,
        items: items.map((i) => ({
          ticketTypeId: i.ticketTypeId,
          ticketTypeName: '',
          quantity: i.quantity,
          unitPrice: 0,
        })),
        tickets: raw.tickets ?? undefined,
        createdAt: raw.insertedAt ?? new Date().toISOString(),
      };

      set({ currentOrder: order, isProcessing: false });
      return order;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Purchase failed';
      set({ isProcessing: false, error: message });
      throw err;
    }
  },

  // ─── confirmPayment() ───────────────────────────────────────────────────────
  // Called after Stripe Payment Sheet succeeds. Triggers polling for order status.
  confirmPayment: async () => {
    const { currentOrder } = get();
    if (!currentOrder) {
      set({ error: 'No active order to confirm' });
      return;
    }

    set({ isProcessing: true, error: null });

    try {
      await get().pollStatus();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment confirmation failed';
      set({ error: message, isProcessing: false });
    }
  },

  // ─── pollStatus() ──────────────────────────────────────────────────────────
  // Polls the order status every 2s, max 30 attempts (60s total).
  // Resolves when order reaches a terminal state (COMPLETED/FAILED/CANCELLED).
  // Throws on timeout (Requirement 4.7).
  pollStatus: async () => {
    const { currentOrder } = get();
    if (!currentOrder) {
      throw new Error('No active order to poll');
    }

    set({ isProcessing: true, error: null });

    for (let attempt = 0; attempt < POLL_MAX_ATTEMPTS; attempt++) {
      try {
        const { data } = await apolloClient.query<OrderStatusResponse>({
          query: ORDER_STATUS_QUERY,
          variables: { orderId: currentOrder.id },
          fetchPolicy: 'network-only',
        });

        const orderData = data?.order;
        if (orderData) {
          const updatedOrder: PurchaseOrder = {
            ...currentOrder,
            status: orderData.status,
            totalAmount: orderData.totalAmount ?? currentOrder.totalAmount,
            currency: orderData.currency ?? currentOrder.currency,
            tickets: orderData.tickets ?? currentOrder.tickets,
          };

          set({ currentOrder: updatedOrder });

          if (isTerminalStatus(orderData.status)) {
            const isSuccess = isSuccessStatus(orderData.status);
            set({
              isProcessing: false,
              error: isSuccess ? null : `Order ${orderData.status}`,
            });
            return;
          }
        }
      } catch {
        // Network errors during polling are non-fatal; continue polling
      }

      // Wait before next attempt (skip wait on last attempt)
      if (attempt < POLL_MAX_ATTEMPTS - 1) {
        await sleep(POLL_INTERVAL_MS);
      }
    }

    // Timeout reached — Requirement 4.7
    set({
      isProcessing: false,
      error: 'Timeout waiting for payment confirmation. Please check "My Tickets".',
    });
    throw new Error('Polling timeout: order status not resolved within 60 seconds');
  },

  // ─── reset() ───────────────────────────────────────────────────────────────
  // Clears all purchase state for a new purchase flow.
  reset: () => {
    set({
      currentOrder: null,
      selectedItems: {},
      isProcessing: false,
      error: null,
    });
  },
}));
