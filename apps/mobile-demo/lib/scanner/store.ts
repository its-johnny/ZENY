/**
 * Scanner mode state machine (zustand).
 *
 * Coordinates: activation, decrypted cache, last scan result, connectivity,
 * sync queue counter, and Phoenix Channel-driven cache patches.
 */
import { create } from 'zustand';
import * as Crypto from 'expo-crypto';
import { verifyTOTP } from '@zeny/totp';
import {
  computeTicketHash,
  decryptCache,
  type DecryptedCache,
  type ScannerMeta,
  type TicketHashEntry,
  clearActivation,
  getEncryptedCache,
  getRawToken,
  getScannerMeta,
  saveActivation,
} from './cache';
import {
  activateScanner,
  refreshCache,
  syncScans,
  verifyScan,
  ScannerApiError,
  type SyncEntry,
} from './api';
import {
  enqueueScan,
  findUsed,
  getUnsyncedScans,
  markSynced,
  recordUsed,
  unsyncedCount,
  clearAll,
  type PendingScan,
} from './local-log';
import { connectScannerChannel, type ScannerChannelHandle } from './channel';
import { getMasterKey } from './master-key';
import { parseZenyQrPayload } from './parse-qr-payload';

export type ScanResult =
  | { kind: 'idle' }
  | { kind: 'invalid'; reason: string }
  | { kind: 'not_in_cache' }
  | { kind: 'valid'; tierName: string; holderName: string; offline: boolean }
  | { kind: 'already_used'; tierName?: string; holderName?: string; scannedAt: string };

export type Connectivity = 'online' | 'degraded' | 'offline';

interface ScannerState {
  meta: ScannerMeta | null;
  cache: DecryptedCache | null;
  lastResult: ScanResult;
  connectivity: Connectivity;
  pendingCount: number;
  initialising: boolean;
  channel: ScannerChannelHandle | null;
  scannedCount: number;

  hydrate: () => Promise<void>;
  activate: (rawToken: string) => Promise<void>;
  deactivate: () => Promise<void>;
  scan: (qrPayload: string) => Promise<ScanResult>;
  setConnectivity: (state: Connectivity) => void;
  refreshSyncCount: () => Promise<void>;
  syncPending: () => Promise<{ synced: number; conflicts: number }>;
  refreshCacheNow: () => Promise<void>;
  clearLastResult: () => void;
}

function uuid(): string {
  return Crypto.randomUUID();
}

/**
 * Stable device identifier persisted in SecureStore.
 * Generated once on first activation and reused across all offline scans.
 * Cached in memory after first read so subsequent calls don't hit SecureStore.
 */
const DEVICE_ID_KEY = 'zeny_scanner_device_id';
let _cachedDeviceId: string | null = null;

async function getDeviceId(): Promise<string> {
  if (_cachedDeviceId) return _cachedDeviceId;
  let stored: string | null = null;
  try {
    const SecureStore = await import('expo-secure-store');
    stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (!stored) {
      stored = uuid();
      await SecureStore.setItemAsync(DEVICE_ID_KEY, stored);
    }
  } catch {
    // SecureStore unavailable — fall back to session-scoped id
    stored = stored ?? uuid();
  }
  _cachedDeviceId = stored;
  return stored;
}

interface QrPayload {
  ticketId: string;
  eventId: string;
  totp: string;
}

function tryParseQr(payload: string): QrPayload | null {
  const parsed = parseZenyQrPayload(payload);
  return parsed.ok ? parsed.payload : null;
}

function rejectReasonForQr(payload: string): string {
  const parsed = parseZenyQrPayload(payload);
  if (parsed.ok) return 'malformed_qr';
  return parsed.reason;
}

export const useScanner = create<ScannerState>()((set, get) => ({
  meta: null,
  cache: null,
  lastResult: { kind: 'idle' },
  connectivity: 'online',
  pendingCount: 0,
  initialising: true,
  channel: null,
  scannedCount: 0,

  hydrate: async () => {
    set({ initialising: true });
    const [meta, encryptedCache, rawToken] = await Promise.all([
      getScannerMeta(),
      getEncryptedCache(),
      getRawToken(),
    ]);

    if (!meta || !encryptedCache || !rawToken) {
      set({ meta: null, cache: null, initialising: false });
      return;
    }

    try {
      const cache = decryptCache(encryptedCache, rawToken, getMasterKey());
      const channel = subscribeChannel(set, get, meta);
      set({
        meta,
        cache,
        channel,
        pendingCount: await unsyncedCount(),
        initialising: false,
      });
    } catch {
      // Cache corrupted or master key changed — clear state.
      await clearActivation();
      set({ meta: null, cache: null, initialising: false });
    }
  },

  activate: async (rawToken: string) => {
    const did = await getDeviceId();
    const response = await activateScanner(rawToken, did);

    const meta: ScannerMeta = {
      eventId: response.eventMeta.eventId,
      eventName: response.eventMeta.eventName,
      tokenLabel: response.eventMeta.tokenLabel,
      entranceZone: response.eventMeta.entranceZone,
      channelToken: response.channelToken,
      activatedAt: new Date().toISOString(),
    };

    await saveActivation(rawToken, response.encryptedCache, meta);
    const cache = decryptCache(response.encryptedCache, rawToken, getMasterKey());

    // Tear down any previous channel subscription before switching event.
    get().channel?.disconnect();
    const channel = subscribeChannel(set, get, meta);

    set({
      meta,
      cache,
      channel,
      pendingCount: await unsyncedCount(),
      lastResult: { kind: 'idle' },
    });
  },

  deactivate: async () => {
    get().channel?.disconnect();
    await clearActivation();
    await clearAll();
    set({
      meta: null,
      cache: null,
      channel: null,
      pendingCount: 0,
      lastResult: { kind: 'idle' },
      scannedCount: 0,
    });
  },

  scan: async (qrPayload: string) => {
    const { meta, cache, connectivity } = get();
    if (!meta || !cache) {
      const result: ScanResult = { kind: 'invalid', reason: 'no_active_scanner' };
      set({ lastResult: result });
      return result;
    }

    const parsed = tryParseQr(qrPayload);
    if (!parsed) {
      const result: ScanResult = { kind: 'invalid', reason: rejectReasonForQr(qrPayload) };
      set({ lastResult: result });
      return result;
    }

    if (parsed.eventId !== meta.eventId) {
      const result: ScanResult = { kind: 'invalid', reason: 'wrong_event' };
      set({ lastResult: result });
      return result;
    }

    if (connectivity === 'online') {
      return await onlineScan(set, get, parsed, qrPayload);
    }

    return await offlineScan(set, get, parsed, cache);
  },

  setConnectivity: (state: Connectivity) => {
    set({ connectivity: state });
    if (state === 'online') {
      // Fire-and-forget; UI shows pending count regardless.
      void get().syncPending();
    }
  },

  refreshSyncCount: async () => {
    set({ pendingCount: await unsyncedCount() });
  },

  syncPending: async () => {
    const { meta } = get();
    if (!meta) return { synced: 0, conflicts: 0 };

    const rawToken = await getRawToken();
    if (!rawToken) return { synced: 0, conflicts: 0 };

    const pending = await getUnsyncedScans();
    if (pending.length === 0) return { synced: 0, conflicts: 0 };

    const payload: SyncEntry[] = pending.map((p) => ({
      id: p.id,
      ticketId: p.ticketId,
      eventId: p.eventId,
      tokenId: p.tokenId,
      deviceId: p.deviceId,
      scannedAt: p.scannedAt,
      result: p.result,
    }));

    try {
      const response = await syncScans(rawToken, payload);
      const allIds = response.results.map((r) => r.id);
      await markSynced(allIds);
      const conflicts = response.results.filter((r) => r.result === 'conflict').length;
      set({ pendingCount: await unsyncedCount() });
      return { synced: allIds.length, conflicts };
    } catch (err) {
      if (err instanceof ScannerApiError && err.status === 401) {
        // Token revoked or expired during the offline window — bail out.
        await get().deactivate();
      }
      return { synced: 0, conflicts: 0 };
    }
  },

  refreshCacheNow: async () => {
    const { meta } = get();
    if (!meta) return;
    const rawToken = await getRawToken();
    if (!rawToken) return;
    try {
      const response = await refreshCache(rawToken);
      const cache = decryptCache(response.encryptedCache, rawToken, getMasterKey());
      set({ cache });
    } catch {
      // Soft-fail: keep the existing cache.
    }
  },

  clearLastResult: () => set({ lastResult: { kind: 'idle' } }),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function onlineScan(
  set: (partial: Partial<ScannerState>) => void,
  get: () => ScannerState,
  payload: QrPayload,
  rawPayload: string,
): Promise<ScanResult> {
  const rawToken = await getRawToken();
  if (!rawToken) {
    const result: ScanResult = { kind: 'invalid', reason: 'no_active_scanner' };
    set({ lastResult: result });
    return result;
  }

  try {
    const response = await verifyScan(rawToken, rawPayload);
    const result = mapVerifyResult(response, get().cache, payload);
    if (result.kind === 'valid') {
      const hash = computeHashIfPossible(payload, get().cache);
      if (hash) {
        await recordUsed({
          hash,
          ticketId: payload.ticketId,
          eventId: payload.eventId,
          scannedAt: new Date().toISOString(),
        });
      }
      set({ scannedCount: get().scannedCount + 1 });
    }
    set({ lastResult: result });
    return result;
  } catch (err) {
    if (err instanceof ScannerApiError && err.status >= 500) {
      // Server hiccup — fall back to offline path so the door keeps moving.
      set({ connectivity: 'degraded' });
      return await offlineScan(set, get, payload, get().cache);
    }
    if (err instanceof ScannerApiError && err.status === 401) {
      await get().deactivate();
      const result: ScanResult = { kind: 'invalid', reason: 'token_revoked' };
      set({ lastResult: result });
      return result;
    }
    // Treat network errors as offline.
    set({ connectivity: 'offline' });
    return await offlineScan(set, get, payload, get().cache);
  }
}

async function offlineScan(
  set: (partial: Partial<ScannerState>) => void,
  get: () => ScannerState,
  payload: QrPayload,
  cache: DecryptedCache | null,
): Promise<ScanResult> {
  if (!cache) {
    const result: ScanResult = { kind: 'invalid', reason: 'no_cache' };
    set({ lastResult: result });
    return result;
  }

  const hash = computeTicketHash(payload.ticketId, payload.eventId, cache.pepper);
  const entry = cache.entries.find((e) => e.hash === hash);

  if (!entry) {
    const result: ScanResult = { kind: 'not_in_cache' };
    set({ lastResult: result });
    return result;
  }

  if (!isOfflineTotpFresh(payload.totp, entry)) {
    const result: ScanResult = { kind: 'invalid', reason: 'stale_totp' };
    set({ lastResult: result });
    return result;
  }

  const used = await findUsed(hash);
  if (used) {
    const result: ScanResult = {
      kind: 'already_used',
      tierName: entry.tierName,
      holderName: entry.holderName,
      scannedAt: used.scannedAt,
    };
    set({ lastResult: result });
    return result;
  }

  const scannedAt = new Date().toISOString();
  await recordUsed({ hash, ticketId: payload.ticketId, eventId: payload.eventId, scannedAt });

  const meta = get().meta;
  const pending: PendingScan = {
    id: uuid(),
    hash,
    ticketId: payload.ticketId,
    eventId: payload.eventId,
    tokenId: meta?.tokenLabel ?? null,
    deviceId: await getDeviceId(),
    scannedAt,
    result: 'valid',
    synced: false,
  };
  await enqueueScan(pending);

  const result: ScanResult = {
    kind: 'valid',
    tierName: entry.tierName,
    holderName: entry.holderName,
    offline: true,
  };
  set({
    lastResult: result,
    scannedCount: get().scannedCount + 1,
    pendingCount: await unsyncedCount(),
  });
  return result;
}

function mapVerifyResult(
  response: { result: 'valid' | 'already_used' | 'invalid' },
  cache: DecryptedCache | null,
  payload: QrPayload,
): ScanResult {
  if (response.result === 'invalid') return { kind: 'invalid', reason: 'rejected' };
  const entry = cache?.entries.find((e) => e.hash === computeHashIfPossible(payload, cache));

  if (response.result === 'valid') {
    return {
      kind: 'valid',
      tierName: entry?.tierName ?? '—',
      holderName: entry?.holderName ?? '—',
      offline: false,
    };
  }
  return {
    kind: 'already_used',
    tierName: entry?.tierName,
    holderName: entry?.holderName,
    scannedAt: new Date().toISOString(),
  };
}

function computeHashIfPossible(
  payload: QrPayload,
  cache: DecryptedCache | null,
): string | null {
  if (!cache) return null;
  return computeTicketHash(payload.ticketId, payload.eventId, cache.pepper);
}

function subscribeChannel(
  set: (partial: Partial<ScannerState>) => void,
  get: () => ScannerState,
  meta: ScannerMeta,
): ScannerChannelHandle {
  return connectScannerChannel(meta.channelToken, meta.eventId, {
    ticketInvalidated: ({ hash }) => {
      const cache = get().cache;
      if (!cache) return;
      const filtered = cache.entries.filter((e: TicketHashEntry) => e.hash !== hash);
      set({ cache: { ...cache, entries: filtered } });
    },
    ticketAdded: (entry) => {
      const cache = get().cache;
      if (!cache) return;
      const exists = cache.entries.some((e: TicketHashEntry) => e.hash === entry.hash);
      if (exists) return;
      set({
        cache: {
          ...cache,
          entries: [
            ...cache.entries,
            {
              hash: entry.hash,
              totpSecret: entry.totpSecret,
              tierName: entry.tierName,
              holderName: entry.holderName,
              isTransferred: entry.isTransferred ?? false,
            },
          ],
        },
      });
    },
    tokenRevoked: () => {
      void get().deactivate();
    },
    joinError: () => {
      // Keep the activation and the offline cache; just mark the realtime link
      // as degraded so the UI can reflect it. Online validation will fall back
      // to offline hash checks until the channel rejoins.
      set({ connectivity: 'degraded' });
    },
  });
}

function isOfflineTotpFresh(code: string, entry: TicketHashEntry): boolean {
  if (!entry.totpSecret) return false;
  return verifyTOTP(code, entry.totpSecret, 1).valid;
}
