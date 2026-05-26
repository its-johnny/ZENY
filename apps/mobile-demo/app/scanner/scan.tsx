import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import { Badge, GlassSurface, Input, ScannerStatus, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { ScannerViewfinder } from '@/components/scanner-viewfinder';
import { useScanner, type Connectivity, type ScanResult } from '@/lib/scanner/store';
import { useSecureScreen } from '@/lib/security/use-secure-screen';
import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

// Ignore re-reads of the *same* QR within this window. VisionCamera fires
// onCodeScanned for every frame a code is visible, so without a cooldown a
// single ticket held in front of the camera would be scanned many times.
const SCAN_COOLDOWN_MS = 2500;

function resultCopy(
  result: ScanResult,
  t: (key: string, options?: Record<string, unknown>) => string,
): { title: string; description: string; type: 'success' | 'error' | 'warning' | 'info' } {
  if (result.kind === 'valid') {
    return {
      title: result.offline ? t('scanner.resultValidOffline') : t('scanner.resultValid'),
      description: t('scanner.resultHolder', { tier: result.tierName, holder: result.holderName }),
      type: 'success',
    };
  }
  if (result.kind === 'already_used') {
    return { title: t('scanner.resultAlreadyUsed'), description: result.scannedAt, type: 'warning' };
  }
  if (result.kind === 'not_in_cache') {
    return { title: t('scanner.resultNotInCache'), description: t('scanner.notInCacheHint'), type: 'error' };
  }
  if (result.kind === 'invalid') {
    const isForeign = result.reason === 'foreign_qr';
    return {
      title: isForeign ? t('scanner.resultForeignQr') : t('scanner.resultInvalid'),
      description: t(`scanner.invalidReason.${result.reason}`, { defaultValue: result.reason }),
      type: isForeign ? 'warning' : 'error',
    };
  }
  return { title: t('scanner.ready'), description: t('scanner.readyHint'), type: 'info' };
}

export default function ScanScreen() {
  const { t } = useTranslation();
  useSecureScreen('zeny-demo-scanner');
  const scanner = useScanner();
  const [manualPayload, setManualPayload] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const scanLockRef = useRef(false);
  const lastScannedValueRef = useRef<string | null>(null);
  const lastScannedAtRef = useRef(0);
  const device = useCameraDevice('back');
  const safeScrollPadding = useSafeScrollPadding();
  const copy = resultCopy(scanner.lastResult, t);

  useEffect(() => {
    void scanner.hydrate();
    void Camera.requestCameraPermission().then((permission) => {
      const granted = permission === 'granted';
      setHasPermission(granted);
      setPermissionDenied(!granted);
    });
    return NetInfo.addEventListener((state) => {
      const next: Connectivity = state.isConnected && state.isInternetReachable !== false ? 'online' : 'offline';
      scanner.setConnectivity(next);
    });
  }, []);

  useEffect(() => {
    if (!scanner.meta && !scanner.initialising) router.replace('/scanner/activate');
  }, [scanner.meta, scanner.initialising]);

  useEffect(() => {
    if (scanner.lastResult.kind !== 'idle') {
      const announcement = `${copy.title}. ${copy.description}`;
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [scanner.lastResult]);

  const performScan = async (payload: string) => {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setBusy(true);
    try {
      const result = await scanner.scan(payload);
      setManualPayload('');

      if (result.kind === 'valid') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (result.kind === 'already_used') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } else if (result.kind === 'invalid' && result.reason === 'foreign_qr') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } else if (result.kind !== 'idle') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error instanceof Error ? error.message : t('scanner.validationFailed');
      Alert.alert(t('scanner.errorTitle'), message);
    } finally {
      scanLockRef.current = false;
      setBusy(false);
    }
  };

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      const value = codes[0]?.value;
      if (!value) return;

      const now = Date.now();
      const isSameCodeWithinCooldown =
        value === lastScannedValueRef.current && now - lastScannedAtRef.current < SCAN_COOLDOWN_MS;
      if (isSameCodeWithinCooldown) return;

      lastScannedValueRef.current = value;
      lastScannedAtRef.current = now;
      void performScan(value);
    },
  });

  const cameraReady = useMemo(() => hasPermission && device, [hasPermission, device]);

  return (
    <AppShell withOrbs={false}>
      <ScrollView contentContainerStyle={[styles.content, safeScrollPadding]}>
        <View style={styles.header}>
          <Text variant="xxl" weight="bold" accessibilityRole="header">{t('scanner.title')}</Text>
          <Badge label={scanner.connectivity.toUpperCase()} type={scanner.connectivity === 'online' ? 'success' : 'warning'} />
        </View>

        <GlassSurface style={styles.status}>
          <ScannerStatus
            isOnline={scanner.connectivity !== 'offline'}
            pendingSyncCount={scanner.pendingCount}
            lastSyncTime={scanner.meta?.activatedAt}
          />
          <Text variant="sm" color="textSecondary">{scanner.meta?.eventName ?? t('scanner.noActiveEvent')}</Text>
        </GlassSurface>

        <GlassSurface style={styles.cameraWrap} accessible accessibilityLabel={t('scanner.cameraA11y')}>
          {cameraReady && device ? (
            <ScannerViewfinder scanning={!busy} hint={t('scanner.viewfinderHint')}>
              <Camera style={styles.camera} device={device} isActive={!busy} codeScanner={codeScanner} />
            </ScannerViewfinder>
          ) : (
            <View style={styles.cameraFallback}>
              <Text variant="lg" weight="bold">
                {permissionDenied ? t('scanner.cameraDenied') : t('scanner.cameraUnavailable')}
              </Text>
              <Text variant="sm" color="textSecondary" style={styles.centerText}>
                {permissionDenied
                  ? t('scanner.cameraDeniedHint')
                  : t('scanner.manualFallbackHint')}
              </Text>
              {permissionDenied ? (
                <A11yButton label={t('scanner.openSettings')} onPress={() => void Linking.openSettings()} variant="glass">
                  {t('scanner.openSettings')}
                </A11yButton>
              ) : null}
            </View>
          )}
        </GlassSurface>

        <GlassSurface style={styles.result} accessibilityLiveRegion="polite">
          <Badge label={copy.title} type={copy.type} />
          <Text variant="sm" color="textSecondary">{copy.description}</Text>
        </GlassSurface>

        <GlassSurface style={styles.manual}>
          <Text variant="md" weight="bold">{t('scanner.manualValidation')}</Text>
          <Input placeholder='{"ticketId":"...","eventId":"...","totp":"123456"}' value={manualPayload} onChangeText={setManualPayload} />
          <A11yButton label={t('scanner.validateManual')} onPress={() => void performScan(manualPayload)} disabled={!manualPayload.trim() || busy}>
            {busy ? t('scanner.validating') : t('scanner.validateManual')}
          </A11yButton>
        </GlassSurface>

        <View style={styles.actions}>
          <A11yButton label={t('scanner.syncPending')} onPress={() => void scanner.syncPending()} variant="glass">{t('scanner.sync')}</A11yButton>
          <A11yButton label={t('scanner.deactivate')} onPress={() => void scanner.deactivate().then(() => router.replace('/scanner/activate'))} variant="danger">{t('scanner.deactivateShort')}</A11yButton>
        </View>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: TOKENS.spacing.md, paddingBottom: TOKENS.spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: TOKENS.spacing.md },
  status: { padding: TOKENS.spacing.md, gap: TOKENS.spacing.sm },
  cameraWrap: { height: 340, overflow: 'hidden', padding: 0 },
  camera: { flex: 1 },
  cameraFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: TOKENS.spacing.lg, gap: TOKENS.spacing.sm },
  centerText: { textAlign: 'center' },
  result: { padding: TOKENS.spacing.md, gap: TOKENS.spacing.sm, alignItems: 'center' },
  manual: { padding: TOKENS.spacing.md, gap: TOKENS.spacing.md },
  actions: { gap: TOKENS.spacing.sm },
});
