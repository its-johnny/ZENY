/**
 * Phoenix Channel client for the scanner.
 *
 * Subscribes to `scanner:EVENT_ID` and exposes typed handlers for the
 * server → client events documented in SCANNER_BEHAVIOUR.md §8.
 */
import Constants from 'expo-constants';
import { Socket, type Channel } from 'phoenix';

const WS_BASE =
  process.env.EXPO_PUBLIC_WS_URL ??
  (Constants.expoConfig?.extra?.wsUrl as string | undefined) ??
  'ws://localhost:4000';

export interface ScannerChannelEvents {
  ticketInvalidated?: (payload: { hash: string }) => void;
  ticketAdded?: (entry: {
    hash: string;
    totpSecret?: string;
    tierName: string;
    holderName: string;
    isTransferred?: boolean;
  }) => void;
  capacityUpdate?: (payload: { scanned: number; remaining: number }) => void;
  doorMessage?: (payload: { message: string; timestamp: string }) => void;
  tokenRevoked?: (payload: { scanner_token_id: string }) => void;
}

export interface ScannerChannelHandle {
  disconnect: () => void;
}

export function connectScannerChannel(
  channelToken: string,
  eventId: string,
  handlers: ScannerChannelEvents,
): ScannerChannelHandle {
  const socket = new Socket(`${WS_BASE}/scanner/websocket`, {
    params: { token: channelToken },
  });

  socket.connect();

  const channel: Channel = socket.channel(`scanner:${eventId}`, { token: channelToken });

  channel
    .join()
    .receive('ok', () => {
      // Joined successfully.
    })
    .receive('error', () => {
      // Token mismatch / revoked / event mismatch — caller should clear state.
      handlers.tokenRevoked?.({ scanner_token_id: 'unknown' });
    });

  if (handlers.ticketInvalidated) {
    channel.on('ticket:invalidated', handlers.ticketInvalidated);
  }
  if (handlers.ticketAdded) {
    channel.on('ticket:added', handlers.ticketAdded);
  }
  if (handlers.capacityUpdate) {
    channel.on('capacity:update', handlers.capacityUpdate);
  }
  if (handlers.doorMessage) {
    channel.on('door:message', handlers.doorMessage);
  }
  if (handlers.tokenRevoked) {
    channel.on('token:revoked', handlers.tokenRevoked);
  }

  return {
    disconnect: () => {
      channel.leave();
      socket.disconnect();
    },
  };
}
