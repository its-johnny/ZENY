/**
 * Scanner camera screen.
 *
 * ⚠️  REQUIRES EAS DEV CLIENT BUILD — this screen uses react-native-vision-camera
 * which includes native modules not available in Expo Go. Run:
 *   npx eas build --profile development --platform [ios|android]
 *
 * Implements SCANNER_BEHAVIOUR.md §4 and §5 — opens the camera viewfinder,
 * decodes QR codes, validates online or offline depending on connectivity,
 * and shows the high-contrast result overlay (VALID / ALREADY_USED /
 * INVALID / OFFLINE_VALID / NOT_IN_CACHE).
 *
 * Uses react-native-vision-camera with the built-in codeScanner prop for
 * barcode detection. This provides better low-light performance than
 * expo-camera and supports auto-torch for dark venues.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useScanner, type ScanResult } from '@/lib/scanner/store';
import { hapticCodeDetected, hapticScanResult, hapticButtonPress, hapticCriticalAction } from '@/lib/haptics/feedback';

const RESULT_DISMISS_MS = 2000;
const RESCAN_DEBOUNCE_MS = 1500;

export default function ScanScreen() {
  const { t } = useTranslation();
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const [torch, setTorch] = useState<'off' | 'on'>('off');
  const [isActive, setIsActive] = useState(true);

  const meta = useScanner((s) => s.meta);
  const cache = useScanner((s) => s.cache);
  const lastResult = useScanner((s) => s.lastResult);
  const connectivity = useScanner((s) => s.connectivity);
  const pendingCount = useScanner((s) => s.pendingCount);
  const scannedCount = useScanner((s) => s.scannedCount);
  const scan = useScanner((s) => s.scan);
  const setConnectivity = useScanner((s) => s.setConnectivity);
  const clearLastResult = useScanner((s) => s.clearLastResult);
  const deactivate = useScanner((s) => s.deactivate);
  const refreshSyncCount = useScanner((s) => s.refreshSyncCount);
  const syncPending = useScanner((s) => s.syncPending);

  const lastScannedRef = useRef<{ value: string; at: number }>({ value: '', at: 0 });

  // Request permissions on mount
  useEffect(() => {
    if (!hasPermission) {
      void requestPermission();
    }
  }, [hasPermission, requestPermission]);

  // Connectivity tracking
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        setConnectivity('online');
      } else {
        setConnectivity('offline');
      }
    });
    void refreshSyncCount();
    return () => unsubscribe();
  }, [refreshSyncCount, setConnectivity]);

  // Pause camera when showing result overlay
  useEffect(() => {
    setIsActive(lastResult.kind === 'idle');
  }, [lastResult.kind]);

  // Auto-dismiss successful scan overlays so the staff can keep moving.
  useEffect(() => {
    if (lastResult.kind === 'valid') {
      const id = setTimeout(clearLastResult, RESULT_DISMISS_MS);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [lastResult, clearLastResult]);

  // If the channel revoked the token, deactivate booted us back to /activate.
  useEffect(() => {
    if (!meta) {
      router.replace('/(scanner)/activate');
    }
  }, [meta]);

  const handleScan = useCallback(async (data: string) => {
    void hapticCodeDetected();
    const result = await scan(data);
    void hapticScanResult(result);
    // Announce result for screen reader users
    const announcement = getAccessibilityAnnouncement(result, t);
    if (announcement) {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [scan, t]);

  // Built-in code scanner — no frame processor or worklets needed
  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      if (codes.length === 0) return;
      const data = codes[0].value;
      if (!data) return;

      const now = Date.now();
      const last = lastScannedRef.current;
      if (last.value === data && now - last.at < RESCAN_DEBOUNCE_MS) return;
      lastScannedRef.current = { value: data, at: now };
      void handleScan(data);
    },
  });

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionText}>{t('scanner.cameraPermission')}</Text>
        <Pressable style={styles.button} onPress={requestPermission} accessibilityRole="button" accessibilityLabel={t('scanner.grantPermission')}>
          <Text style={styles.buttonText}>{t('scanner.grantPermission')}</Text>
        </Pressable>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#fff" size="large" />
        <Text style={styles.permissionText}>{t('scanner.noCamera', { defaultValue: 'No camera device found' })}</Text>
      </View>
    );
  }

  if (!meta || !cache) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  }

  const remaining = Math.max(0, cache.entries.length - scannedCount);

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isActive}
        codeScanner={codeScanner}
        torch={torch}
        enableZoomGesture
      />

      {/* ─── Header ─── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.tokenLabel}>
            {meta.tokenLabel} {connectivityDot(connectivity)}
          </Text>
          <Text style={styles.eventLabel} numberOfLines={1}>
            {meta.eventName}
          </Text>
          <Text style={styles.statsLabel}>
            {t('scanner.scannedRemaining', { scanned: scannedCount, remaining })}
            {pendingCount > 0 ? ` · ${t('scanner.pendingSync', { count: pendingCount })}` : ''}
          </Text>
        </View>
        <Pressable
          style={[styles.iconBtn, torch === 'on' && styles.iconBtnActive]}
          onPress={() => { void hapticButtonPress(); setTorch((prev) => (prev === 'off' ? 'on' : 'off')); }}
          accessibilityRole="button"
          accessibilityLabel={t('scanner.torchToggle')}
          accessibilityState={{ checked: torch === 'on' }}
        >
          <Ionicons
            name={torch === 'on' ? 'flashlight' : 'flashlight-outline'}
            size={22}
            color="#fff"
          />
        </Pressable>
      </View>

      {/* ─── Viewfinder reticle ─── */}
      <View pointerEvents="none" style={styles.reticleWrap}>
        <View style={styles.reticle} />
        <Text style={styles.reticleHint}>{t('scanner.aimHint')}</Text>
      </View>

      {/* ─── Footer ─── */}
      <View style={styles.footer}>
        {pendingCount > 0 && connectivity === 'online' && (
          <Pressable
            style={styles.syncBtn}
            onPress={() => { void hapticButtonPress(); syncPending(); }}
            accessibilityRole="button"
            accessibilityLabel={t('scanner.syncNow', { count: pendingCount })}
          >
            <Text style={styles.syncBtnText}>
              {t('scanner.syncNow', { count: pendingCount })}
            </Text>
          </Pressable>
        )}
        <Pressable
          style={styles.exitBtn}
          onPress={() => { void hapticCriticalAction(); deactivate(); }}
          accessibilityRole="button"
          accessibilityLabel={t('scanner.exit')}
        >
          <Text style={styles.exitBtnText}>{t('scanner.exit')}</Text>
        </Pressable>
      </View>

      {/* ─── Result overlay ─── */}
      <ResultOverlay result={lastResult} onDismiss={clearLastResult} />
    </View>
  );
}


function ResultOverlay({
  result,
  onDismiss,
}: {
  result: ScanResult;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  if (result.kind === 'idle') return null;

  let bg = '#10b981';
  let icon: keyof typeof Ionicons.glyphMap = 'checkmark-circle';
  let title = t('scanner.resultValid');
  let subtitle: string | null = null;
  let banner: string | null = null;

  if (result.kind === 'valid') {
    title = t('scanner.resultValid');
    subtitle = `${result.holderName} · ${result.tierName}`;
    if (result.offline) {
      bg = '#10b981';
      banner = t('scanner.offlineSyncPending');
    }
  } else if (result.kind === 'already_used') {
    bg = '#f59e0b';
    icon = 'close-circle';
    title = t('scanner.resultAlreadyUsed');
    subtitle = result.scannedAt
      ? t('scanner.checkedInAt', { time: new Date(result.scannedAt).toLocaleTimeString() })
      : null;
  } else if (result.kind === 'not_in_cache') {
    bg = '#f59e0b';
    icon = 'help-circle';
    title = t('scanner.resultNotInCache');
    subtitle = t('scanner.notInCacheHint');
  } else if (result.kind === 'invalid') {
    bg = '#ef4444';
    icon = 'close-circle';
    title = t('scanner.resultInvalid');
    subtitle = t(`scanner.invalidReason.${result.reason}`, { defaultValue: '' }) || null;
  }

  return (
    <Pressable
      onPress={onDismiss}
      style={[styles.overlay, { backgroundColor: bg }]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <Ionicons name={icon} size={120} color="#fff" />
      <Text style={styles.overlayTitle}>{title}</Text>
      {subtitle && <Text style={styles.overlaySubtitle}>{subtitle}</Text>}
      {banner && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{banner}</Text>
        </View>
      )}
      {result.kind !== 'valid' && (
        <Text style={styles.dismissHint}>{t('scanner.tapToDismiss')}</Text>
      )}
    </Pressable>
  );
}

function getAccessibilityAnnouncement(
  result: ScanResult,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string | null {
  switch (result.kind) {
    case 'valid':
      return t('scanner.resultValid') + (result.offline ? ` (${t('scanner.offlineSyncPending')})` : '');
    case 'already_used':
      return t('scanner.resultAlreadyUsed');
    case 'not_in_cache':
      return t('scanner.resultNotInCache');
    case 'invalid':
      return t('scanner.resultInvalid');
    default:
      return null;
  }
}

function connectivityDot(state: 'online' | 'degraded' | 'offline'): string {
  if (state === 'online') return '🟢';
  if (state === 'degraded') return '🟡';
  return '🔴';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionText: { color: '#fff', fontSize: 16, textAlign: 'center', marginBottom: 16 },
  header: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.55)',
    padding: 12,
    borderRadius: 12,
  },
  tokenLabel: { color: '#fff', fontSize: 18, fontWeight: '800' },
  eventLabel: { color: '#cbd5e1', fontSize: 13, marginTop: 2 },
  statsLabel: { color: '#94a3b8', fontSize: 12, marginTop: 6 },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  iconBtnActive: {
    backgroundColor: 'rgba(250,204,21,0.4)',
  },
  reticleWrap: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  reticle: {
    width: 240,
    height: 240,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  reticleHint: {
    color: '#fff',
    fontSize: 14,
    marginTop: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 32,
    left: 16,
    right: 16,
    gap: 10,
  },
  syncBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  exitBtn: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 12,
    paddingVertical: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  button: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    minHeight: 44,
    marginTop: 12,
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  overlayTitle: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 24,
    textAlign: 'center',
  },
  overlaySubtitle: {
    color: '#fff',
    fontSize: 18,
    marginTop: 12,
    textAlign: 'center',
    opacity: 0.9,
  },
  banner: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 16,
  },
  bannerText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dismissHint: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 24 },
});
