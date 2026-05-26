import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import { Badge, GlassSurface, Input, ScannerStatus, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { useScanner, type Connectivity, type ScanResult } from '@/lib/scanner/store';

// Ignore re-reads of the *same* QR within this window. VisionCamera fires
// onCodeScanned for every frame a code is visible, so without a cooldown a
// single ticket held in front of the camera would be scanned many times.
const SCAN_COOLDOWN_MS = 2500;

function resultCopy(result: ScanResult): { title: string; description: string; type: 'success' | 'error' | 'warning' | 'info' } {
  if (result.kind === 'valid') {
    return {
      title: result.offline ? 'VALIDO OFFLINE' : 'VALIDO',
      description: `${result.tierName} · ${result.holderName}`,
      type: 'success',
    };
  }
  if (result.kind === 'already_used') {
    return { title: 'YA USADO', description: result.scannedAt, type: 'warning' };
  }
  if (result.kind === 'not_in_cache') {
    return { title: 'NO ESTA EN CACHE', description: 'Ticket desconocido para este evento.', type: 'error' };
  }
  if (result.kind === 'invalid') {
    return { title: 'INVALIDO', description: result.reason, type: 'error' };
  }
  return { title: 'LISTO', description: 'Escanea o pega un QR demo.', type: 'info' };
}

export default function ScanScreen() {
  const scanner = useScanner();
  const [manualPayload, setManualPayload] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const scanLockRef = useRef(false);
  const lastScannedValueRef = useRef<string | null>(null);
  const lastScannedAtRef = useRef(0);
  const device = useCameraDevice('back');
  const copy = resultCopy(scanner.lastResult);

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
      await scanner.scan(payload);
      setManualPayload('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo validar el QR.';
      Alert.alert('Scanner error', message);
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
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text variant="xxl" weight="bold" accessibilityRole="header">Scanner</Text>
          <Badge label={scanner.connectivity.toUpperCase()} type={scanner.connectivity === 'online' ? 'success' : 'warning'} />
        </View>

        <GlassSurface style={styles.status}>
          <ScannerStatus
            isOnline={scanner.connectivity !== 'offline'}
            pendingSyncCount={scanner.pendingCount}
            lastSyncTime={scanner.meta?.activatedAt}
          />
          <Text variant="sm" color="textSecondary">{scanner.meta?.eventName ?? 'Sin evento activo'}</Text>
        </GlassSurface>

        <GlassSurface style={styles.cameraWrap} accessible accessibilityLabel="Camara para escanear tickets">
          {cameraReady && device ? (
            <Camera style={styles.camera} device={device} isActive={!busy} codeScanner={codeScanner} />
          ) : (
            <View style={styles.cameraFallback}>
              <Text variant="lg" weight="bold">
                {permissionDenied ? 'Permiso de camara denegado' : 'Camara no disponible'}
              </Text>
              <Text variant="sm" color="textSecondary" style={styles.centerText}>
                {permissionDenied
                  ? 'Activa el acceso a la camara en Ajustes del dispositivo para escanear QR. Tambien puedes pegar el payload manualmente.'
                  : 'Usa el campo manual para pegar el payload del QR.'}
              </Text>
              {permissionDenied ? (
                <A11yButton label="Abrir ajustes" onPress={() => void Linking.openSettings()} variant="glass">
                  Abrir ajustes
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
          <Text variant="md" weight="bold">Validacion manual</Text>
          <Input placeholder='{"ticketId":"...","eventId":"...","totp":"123456"}' value={manualPayload} onChangeText={setManualPayload} />
          <A11yButton label="Validar QR manual" onPress={() => void performScan(manualPayload)} disabled={!manualPayload.trim() || busy}>
            {busy ? 'Validando...' : 'Validar QR manual'}
          </A11yButton>
        </GlassSurface>

        <View style={styles.actions}>
          <A11yButton label="Sincronizar pendientes" onPress={() => void scanner.syncPending()} variant="glass">Sincronizar</A11yButton>
          <A11yButton label="Desactivar scanner" onPress={() => void scanner.deactivate().then(() => router.replace('/scanner/activate'))} variant="danger">Desactivar</A11yButton>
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
