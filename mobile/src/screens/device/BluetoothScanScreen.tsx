import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bluetooth, BluetoothOff, Watch } from 'lucide-react-native';
import {
  check,
  checkMultiple,
  openSettings,
  PERMISSIONS,
  request,
  requestMultiple,
  RESULTS,
} from 'react-native-permissions';
import { ScreenContainer, ScreenHeader } from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import {
  bleAdapter,
  checkBluetoothPoweredOn,
  DiscoveredBleDevice,
  onBluetoothStateChange,
  setBleAdapterMode,
} from '../../services/bluetooth/bleAdapter';
import { carebandApi } from '../../services/api/carebandApi';
import { tokenStorage } from '../../services/api/tokenStorage';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'BluetoothScan'>;

export const BluetoothScanScreen: React.FC<Props> = ({ navigation }) => {
  const { user, setConnectedDevice, startBleStream, setPermissionPref } =
    useAppContext();
  const [devices, setDevices] = useState<DiscoveredBleDevice[]>([]);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [bleStatus, setBleStatus] = useState<
    'scanning' | 'permission_denied' | 'bluetooth_off'
  >('scanning');
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const stopScanRef = useRef<(() => void) | null>(null);

  const hasAndroidBlePermissions = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }
    if (Number(Platform.Version) >= 31) {
      const statuses = await checkMultiple([
        PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
        PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
      ]);
      return (
        statuses[PERMISSIONS.ANDROID.BLUETOOTH_SCAN] === RESULTS.GRANTED &&
        statuses[PERMISSIONS.ANDROID.BLUETOOTH_CONNECT] === RESULTS.GRANTED
      );
    }
    const locStatus = await check(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
    return locStatus === RESULTS.GRANTED;
  }, []);

  const startRealScan = useCallback(async () => {
    stopScanRef.current?.();
    stopScanRef.current = null;
    setDevices([]);

    const granted = await hasAndroidBlePermissions();
    if (!granted) {
      setBleStatus('permission_denied');
      return;
    }
    setPermissionPref('bluetooth', true);

    const poweredOn = await checkBluetoothPoweredOn();
    if (!poweredOn) {
      setBleStatus('bluetooth_off');
      return;
    }

    setBleStatus('scanning');
    setBleAdapterMode('HARDWARE');
    stopScanRef.current = bleAdapter.scanForDevices(
      device => {
        setDevices(prev => {
          const idx = prev.findIndex(d => d.id === device.id);
          const next =
            idx >= 0
              ? prev.map((d, i) => (i === idx ? device : d))
              : [...prev, device];
          return next.sort((a, b) => {
            if (Boolean(a.isCareBand) !== Boolean(b.isCareBand)) {
              return a.isCareBand ? -1 : 1;
            }
            return b.rssi - a.rssi;
          });
        });
      },
      err => {
        console.warn('[BLE Scan]', err.message);
      },
    );
  }, [hasAndroidBlePermissions, setPermissionPref]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();

    startRealScan();
    const unsubBtState = onBluetoothStateChange(poweredOn => {
      if (!poweredOn) {
        stopScanRef.current?.();
        stopScanRef.current = null;
        setBleStatus('bluetooth_off');
      } else {
        startRealScan();
      }
    });
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        startRealScan();
      }
    });

    return () => {
      loop.stop();
      unsubBtState();
      sub.remove();
      stopScanRef.current?.();
      stopScanRef.current = null;
    };
  }, [pulseAnim, startRealScan]);

  const handleEnableBluetoothOrPermission = async () => {
    if (bleStatus === 'permission_denied' && Platform.OS === 'android') {
      if (Number(Platform.Version) >= 31) {
        const res = await requestMultiple([
          PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
          PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
        ]);
        const scanStatus = res[PERMISSIONS.ANDROID.BLUETOOTH_SCAN];
        const connStatus = res[PERMISSIONS.ANDROID.BLUETOOTH_CONNECT];
        if (scanStatus === RESULTS.GRANTED && connStatus === RESULTS.GRANTED) {
          setPermissionPref('bluetooth', true);
          await startRealScan();
        } else if (
          scanStatus === RESULTS.BLOCKED ||
          connStatus === RESULTS.BLOCKED
        ) {
          await openSettings();
        }
      } else {
        const status = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
        if (status === RESULTS.GRANTED) {
          setPermissionPref('bluetooth', true);
          await startRealScan();
        } else if (status === RESULTS.BLOCKED) {
          await openSettings();
        }
      }
      return;
    }
    setPermissionPref('bluetooth', true);
    await openSettings();
  };

  const handleSelectDevice = async (
    device: DiscoveredBleDevice,
    useDemo = false,
  ) => {
    setConnectingId(device.id);
    try {
      stopScanRef.current?.();
      stopScanRef.current = null;
      setBleAdapterMode(useDemo ? 'MOCK' : 'HARDWARE');
      await startBleStream(device.id);
      try {
        const registered = await carebandApi.registerDevice({
          deviceIdentifier: device.name || device.id,
          deviceName: device.name || 'VitalLink',
          batteryLevel: useDemo ? 87 : undefined,
        });
        setConnectedDevice(registered);
      } catch {
        setConnectedDevice({
          deviceIdentifier: device.name || device.id,
          deviceName: device.name || 'VitalLink',
          batteryLevel: useDemo ? 87 : null,
          status: 'CONNECTED',
        });
      }
      if (user?.id) {
        await tokenStorage.setWatchOwnerSetupDone(user.id);
      }
      navigation.navigate('PersonalInfo');
    } catch (err: any) {
      Alert.alert(
        'Bluetooth Connection Failed',
        err?.message ||
          `Could not connect to ${device.name}. Keep the band powered on and nearby, then try again.`,
      );
      if (!useDemo) {
        startRealScan();
      }
    } finally {
      setConnectingId(null);
    }
  };

  const handleDemoConnect = async () => {
    await handleSelectDevice(
      {
        id: 'CareBand_4F2A',
        name: 'CareBand_4F2A (Demo)',
        rssi: -52,
      },
      true,
    );
  };

  const outerScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.35],
  });
  const outerOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0.05],
  });

  const subtitle =
    bleStatus === 'permission_denied'
      ? 'Bluetooth permission is required to scan.'
      : bleStatus === 'bluetooth_off'
      ? 'Bluetooth is turned off on your phone.'
      : devices.length > 0
      ? `Found ${devices.length} nearby Bluetooth device${devices.length === 1 ? '' : 's'}`
      : 'Scanning for real nearby BLE devices...';

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Connect to Device"
        subtitle={subtitle}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.radarArea}>
        {bleStatus === 'scanning' ? (
          <>
            <Animated.View
              style={[
                styles.pulseRingOuter,
                { transform: [{ scale: outerScale }], opacity: outerOpacity },
              ]}
            />
            <View style={styles.pulseRingMiddle} />
          </>
        ) : null}
        <View style={styles.centerCircle}>
          {bleStatus === 'scanning' ? (
            <Bluetooth size={34} color={colors.white} strokeWidth={2.3} />
          ) : (
            <BluetoothOff size={34} color={colors.white} strokeWidth={2.3} />
          )}
        </View>
      </View>

      <View style={styles.bottomArea}>
        {bleStatus !== 'scanning' ? (
          <TouchableOpacity
            style={styles.deviceCard}
            onPress={handleEnableBluetoothOrPermission}
            activeOpacity={0.85}>
            <View style={styles.deviceIconBox}>
              <BluetoothOff size={22} color={colors.emergency} />
            </View>
            <View style={styles.deviceInfo}>
              <Text style={styles.deviceName}>
                {bleStatus === 'permission_denied'
                  ? 'Allow Bluetooth Permission'
                  : 'Turn On Bluetooth'}
              </Text>
              <Text style={styles.deviceSub}>
                Tap to enable real BLE device scanning
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <ScrollView style={{ maxHeight: 210 }}>
            {devices.map(device => {
              const isConnecting = connectingId === device.id;
              return (
                <TouchableOpacity
                  key={device.id}
                  style={styles.deviceCard}
                  onPress={() => handleSelectDevice(device, false)}
                  disabled={Boolean(connectingId)}
                  activeOpacity={0.85}>
                  <View style={styles.deviceIconBox}>
                    <Watch size={22} color={colors.primary} />
                  </View>
                  <View style={styles.deviceInfo}>
                    <Text style={styles.deviceName}>{device.name}</Text>
                    <Text style={styles.deviceSub}>
                      {device.isCareBand ? 'VitalLink Band' : 'BLE Device'} · RSSI{' '}
                      {device.rssi} dBm
                    </Text>
                  </View>
                  {isConnecting ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <View style={styles.signalBars}>
                      <View style={[styles.bar, styles.bar1]} />
                      <View style={[styles.bar, styles.bar2]} />
                      <View style={[styles.bar, styles.bar3]} />
                      <View style={[styles.bar, styles.bar4]} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <TouchableOpacity
          style={styles.demoLink}
          onPress={handleDemoConnect}
          disabled={Boolean(connectingId)}>
          <Text style={styles.demoLinkText}>
            Connect Demo Wearable (CareBand_4F2A)
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  radarArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRingOuter: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#BCE6D8',
  },
  pulseRingMiddle: {
    position: 'absolute',
    width: 152,
    height: 152,
    borderRadius: 76,
    backgroundColor: '#D6F0E7',
  },
  centerCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  bottomArea: {
    paddingBottom: spacing.xl,
  },
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.md + 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  deviceIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.textMain,
  },
  deviceSub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  signalBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    height: 18,
  },
  bar: {
    width: 3.5,
    borderRadius: 2,
    backgroundColor: colors.success,
  },
  bar1: { height: 6 },
  bar2: { height: 10 },
  bar3: { height: 14 },
  bar4: { height: 18 },
  demoLink: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  demoLinkText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.primary,
  },
});
