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
import { useSecureScreen } from '@/lib/security/use-secure-screen';
import { Screen, Text, GlassSurface, Badge, Button, TOKENS } from '@zeny/mobile-ui';

const RESULT_DISMISS_MS = 2000;
const RESCAN_DEBOUNCE_MS = 1500;

export default function ScanScreen() {
  const { t } = useTranslation();
  useSecureScreen('zeny-manager-scanner');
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
      <Screen style={styles.center}>
        <Text variant="md" color="white" style={styles.permissionText}>
          {t('scanner.cameraPermission')}
        </Text>
        <Button variant="neon" onPress={requestPermission} style={styles.permissionBtn}>
          {t('scanner.grantPermission')}
        </Button>
      </Screen>
    );
  }

  if (!device) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={TOKENS.colors.cyan} size="large" />
        <Text variant="md" color="textMuted" style={[styles.permissionText, { marginTop: 16 }]}>
          {t('scanner.noCamera', { defaultValue: 'No camera device found' })}
        </Text>
      </Screen>
    );
  }

  if (!meta || !cache) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={TOKENS.colors.violet} size="large" />
      </Screen>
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
      <GlassSurface style={styles.header}>
        <View style={styles.headerInfo}>
          <View style={styles.statusRow}>
            <Text variant="lg" weight="bold" color="white" style={styles.tokenLabel}>
              {meta.tokenLabel}
            </Text>
            {connectivityBadge(connectivity, t)}
          </View>
          <Text variant="xs" color="textSecondary" style={styles.eventLabel} numberOfLines={1}>
            {meta.eventName}
          </Text>
          <Text variant="xs" color="cyan" weight="semibold" style={styles.statsLabel}>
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
            color={torch === 'on' ? TOKENS.colors.violet : TOKENS.colors.white}
          />
        </Pressable>
      </GlassSurface>

      {/* ─── Viewfinder reticle ─── */}
      <View pointerEvents="none" style={styles.reticleWrap}>
        <View style={styles.reticleBracketWrap}>
          <View style={[styles.bracket, styles.topLeftBracket]} />
          <View style={[styles.bracket, styles.topRightBracket]} />
          <View style={[styles.bracket, styles.bottomLeftBracket]} />
          <View style={[styles.bracket, styles.bracketRight, styles.bottomRightBracket]} />
        </View>
        <Text variant="sm" color="white" weight="semibold" style={styles.reticleHint}>
          {t('scanner.aimHint')}
        </Text>
      </View>

      {/* ─── Footer ─── */}
      <View style={styles.footer}>
        {pendingCount > 0 && connectivity === 'online' && (
          <Button
            variant="neon"
            onPress={() => { void hapticButtonPress(); syncPending(); }}
            style={styles.syncBtn}
          >
            <View style={styles.syncBtnContent}>
              <Ionicons name="sync-outline" size={18} color={TOKENS.colors.white} />
              <Text variant="sm" weight="bold" color="white">
                {t('scanner.syncNow', { count: pendingCount }).toUpperCase()}
              </Text>
            </View>
          </Button>
        )}
        <Button
          variant="glass"
          onPress={() => { void hapticCriticalAction(); deactivate(); }}
          style={styles.exitBtn}
        >
          <Text variant="sm" weight="bold" color="white">
            {t('scanner.exit').toUpperCase()}
          </Text>
        </Button>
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

  let bg = 'rgba(16, 185, 129, 0.96)'; // Default solid glowing neon green
  let glowColor = '#10B981';
  let icon: keyof typeof Ionicons.glyphMap = 'checkmark-circle';
  let title = t('scanner.resultValid');
  let subtitle: string | null = null;
  let banner: string | null = null;

  if (result.kind === 'valid') {
    title = t('scanner.resultValid');
    subtitle = `${result.holderName} · ${result.tierName}`;
    if (result.offline) {
      bg = 'rgba(16, 185, 129, 0.96)';
      banner = t('scanner.offlineSyncPending');
    }
  } else if (result.kind === 'already_used') {
    bg = 'rgba(245, 158, 11, 0.96)'; // Amber alert
    glowColor = '#F59E0B';
    icon = 'warning-outline';
    title = t('scanner.resultAlreadyUsed');
    subtitle = result.scannedAt
      ? t('scanner.checkedInAt', { time: new Date(result.scannedAt).toLocaleTimeString() })
      : null;
  } else if (result.kind === 'not_in_cache') {
    bg = 'rgba(245, 158, 11, 0.96)';
    glowColor = '#F59E0B';
    icon = 'help-circle-outline';
    title = t('scanner.resultNotInCache');
    subtitle = t('scanner.notInCacheHint');
  } else if (result.kind === 'invalid') {
    bg = 'rgba(239, 68, 68, 0.96)'; // Red warning
    glowColor = '#EF4444';
    icon = 'close-circle-outline';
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
      <View style={[styles.overlayContent, { shadowColor: glowColor }, TOKENS.shadows.glow]}>
        <Ionicons name={icon} size={100} color={TOKENS.colors.white} />
        <Text variant="xxl" weight="bold" color="white" style={styles.overlayTitle}>
          {title.toUpperCase()}
        </Text>
        {subtitle && (
          <Text variant="md" weight="medium" color="white" style={styles.overlaySubtitle}>
            {subtitle}
          </Text>
        )}
        {banner && (
          <View style={styles.banner}>
            <Text variant="xs" weight="bold" color="white" style={styles.bannerText}>
              {banner.toUpperCase()}
            </Text>
          </View>
        )}
        {result.kind !== 'valid' && (
          <Text variant="xs" color="textMuted" style={styles.dismissHint}>
            {t('scanner.tapToDismiss').toUpperCase()}
          </Text>
        )}
      </View>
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

function connectivityBadge(
  state: 'online' | 'degraded' | 'offline',
  t: (key: string) => string,
) {
  if (state === 'online') return <Badge label={t('scanner.connectivity.online')} type="success" />;
  if (state === 'degraded') return <Badge label={t('scanner.connectivity.degraded')} type="warning" />;
  return <Badge label={t('scanner.connectivity.offline')} type="error" />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    backgroundColor: TOKENS.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: TOKENS.spacing.lg,
  },
  permissionText: { textAlign: 'center', marginBottom: TOKENS.spacing.md },
  permissionBtn: { width: '100%' },
  header: {
    position: 'absolute',
    top: 50,
    left: TOKENS.spacing.md,
    right: TOKENS.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: TOKENS.spacing.md,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerInfo: {
    flex: 1,
    marginRight: TOKENS.spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    marginBottom: 4,
  },
  tokenLabel: {},
  eventLabel: {
    marginBottom: 2,
  },
  statsLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.full,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  iconBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderColor: TOKENS.colors.violet,
  },
  reticleWrap: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  reticleBracketWrap: {
    width: 240,
    height: 240,
    position: 'relative',
  },
  bracket: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: TOKENS.colors.cyan,
  },
  bracketRight: {
    borderRightWidth: 3,
  },
  topLeftBracket: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  topRightBracket: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  bottomLeftBracket: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  bottomRightBracket: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  reticleHint: {
    marginTop: TOKENS.spacing.md,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    letterSpacing: 0.5,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: TOKENS.spacing.md,
    right: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
  },
  syncBtn: {
    width: '100%',
  },
  syncBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exitBtn: {
    width: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: TOKENS.spacing.lg,
  },
  overlayContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: TOKENS.spacing.xl,
    borderRadius: TOKENS.radii.xl,
    backgroundColor: 'rgba(10, 10, 15, 0.4)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  overlayTitle: {
    marginTop: TOKENS.spacing.md,
    textAlign: 'center',
    letterSpacing: 1.5,
  },
  overlaySubtitle: {
    marginTop: TOKENS.spacing.sm,
    textAlign: 'center',
  },
  banner: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.full,
    marginTop: TOKENS.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bannerText: { letterSpacing: 0.5 },
  dismissHint: { marginTop: TOKENS.spacing.lg, letterSpacing: 0.5, opacity: 0.8 },
});
