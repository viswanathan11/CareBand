import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  check,
  openSettings,
  PERMISSIONS,
  request,
  RESULTS,
} from 'react-native-permissions';
import {
  Activity,
  AlertTriangle,
  Droplet,
  Heart,
  Hospital,
  RefreshCw,
  Thermometer,
  UserCircle2,
  Users,
  Watch,
  X,
} from 'lucide-react-native';
import {
  BandCodeBanner,
  BatteryBarCard,
  LocationMapCard,
  ScreenContainer,
  VitalCard,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { BleNotice, useAppContext } from '../../store/AppContext';
import {
  getBleAdapterMode,
  setBleAdapterMode,
} from '../../services/bluetooth/bleAdapter';
import { carebandApi } from '../../services/api/carebandApi';
import { locationService } from '../../services/location/locationService';

export const OwnerDashboardScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    bandCode,
    connectedDevice,
    setConnectedDevice,
    startBleStream,
    startMonitoringSession,
    latestVitals,
    batteryLevel,
    location,
    setLocation,
    permissionPrefs,
    setPermissionPref,
    triggerEmergencyAlert,
    bleNotice,
    clearBleNotice,
    lastBlePacketAt,
    bleConnectedAt,
  } = useAppContext();
  const [reconnecting, setReconnecting] = useState(false);
  const [monitorInputCode, setMonitorInputCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [locationIssue, setLocationIssue] = useState<
    'permission_denied' | 'gps_disabled' | null
  >(null);
  const [bannerNotice, setBannerNotice] = useState<BleNotice | null>(null);
  const shownDisconnectedNoticeRef = useRef(false);
  const shownStaleNoticeRef = useRef(false);
  const shownEmptySensorsNoticeRef = useRef(false);

  const showBanner = useCallback(
    (message: string, severity: 'warning' | 'error' = 'warning') => {
      setBannerNotice({ id: Date.now(), message, severity });
    },
    [],
  );

  useEffect(() => {
    if (!bannerNotice) {
      return;
    }
    const timer = setTimeout(() => {
      setBannerNotice(null);
    }, 10000);
    return () => clearTimeout(timer);
  }, [bannerNotice]);

  useEffect(() => {
    if (bleNotice) {
      showBanner(bleNotice.message, bleNotice.severity);
      clearBleNotice();
    }
  }, [bleNotice, clearBleNotice, showBanner]);

  useEffect(() => {
    const isConnected = connectedDevice?.status === 'CONNECTED';
    if (!isConnected) {
      shownStaleNoticeRef.current = false;
      shownEmptySensorsNoticeRef.current = false;
      if (!shownDisconnectedNoticeRef.current) {
        shownDisconnectedNoticeRef.current = true;
        showBanner(
          'VitalLink device is not connected. Open Settings → Rescan to connect.',
          'warning',
        );
      }
      return;
    }

    shownDisconnectedNoticeRef.current = false;

    if (getBleAdapterMode() !== 'HARDWARE') {
      return;
    }

    const now = Date.now();
    if (lastBlePacketAt !== null && now - lastBlePacketAt <= 5000) {
      shownStaleNoticeRef.current = false;
      if (
        latestVitals.heartRate !== null ||
        latestVitals.spo2 !== null ||
        latestVitals.temperature !== null
      ) {
        shownEmptySensorsNoticeRef.current = false;
      }
    }

    const checkStream = () => {
      const currentNow = Date.now();
      const refTime = lastBlePacketAt ?? bleConnectedAt ?? currentNow;
      if (currentNow - refTime > 5000) {
        if (!shownStaleNoticeRef.current) {
          shownStaleNoticeRef.current = true;
          showBanner(
            'No data received from VitalLink. Check band power or Bluetooth range.',
            'error',
          );
        }
        return;
      }

      const hasAnyReading =
        latestVitals.heartRate !== null ||
        latestVitals.spo2 !== null ||
        latestVitals.temperature !== null;
      if (
        lastBlePacketAt !== null &&
        !hasAnyReading &&
        currentNow - (bleConnectedAt ?? lastBlePacketAt) > 5000 &&
        !shownEmptySensorsNoticeRef.current
      ) {
        shownEmptySensorsNoticeRef.current = true;
        showBanner(
          'VitalLink connected — waiting for sensor readings (check wiring or place finger on pulse sensor).',
          'warning',
        );
      }
    };

    const timer = setInterval(checkStream, 2000);
    return () => clearInterval(timer);
  }, [
    bleConnectedAt,
    connectedDevice?.status,
    lastBlePacketAt,
    latestVitals.heartRate,
    latestVitals.spo2,
    latestVitals.temperature,
    showBanner,
  ]);

  const startLocationTracking = useCallback(() => {
    setLocationIssue(null);
    locationService
      .getCurrentPosition()
      .then(point => setLocation(point))
      .catch(err => {
        if (err?.code === 1) {
          setLocationIssue('permission_denied');
        } else {
          setLocationIssue('gps_disabled');
        }
      });

    return locationService.watchLocation(
      point => {
        setLocationIssue(null);
        setLocation(point);
      },
      err => {
        setLocationIssue(err.code === 1 ? 'permission_denied' : 'gps_disabled');
      },
    );
  }, [setLocation]);

  useEffect(() => {
    let stopWatch: (() => void) | undefined;
    let active = true;

    const initLocation = async () => {
      stopWatch?.();
      stopWatch = undefined;

      if (!permissionPrefs.location) {
        setLocationIssue('permission_denied');
        return;
      }

      if (Platform.OS === 'android') {
        const status = await check(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
        if (!active) {
          return;
        }
        if (status !== RESULTS.GRANTED) {
          setLocationIssue('permission_denied');
          return;
        }
      }
      stopWatch = startLocationTracking();
    };

    initLocation();
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        initLocation();
      }
    });

    return () => {
      active = false;
      sub.remove();
      stopWatch?.();
    };
  }, [permissionPrefs.location, startLocationTracking]);

  useEffect(() => {
    if (locationIssue !== 'gps_disabled') {
      return;
    }
    const timer = setInterval(() => {
      locationService
        .getCurrentPosition()
        .then(point => {
          setLocationIssue(null);
          setLocation(point);
        })
        .catch(() => {
          // Still disabled; keep polling until GPS is turned on
        });
    }, 3000);
    return () => clearInterval(timer);
  }, [locationIssue, setLocation]);

  const handleRequestLocation = async () => {
    if (Platform.OS !== 'android') {
      setPermissionPref('location', true);
      startLocationTracking();
      return;
    }

    const current = await check(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
    if (current === RESULTS.GRANTED) {
      if (!permissionPrefs.location) {
        setPermissionPref('location', true);
        return;
      }
      if (locationIssue === 'gps_disabled') {
        Alert.alert(
          'Enable Location (GPS)',
          'Your device GPS is turned off. Open Settings to enable Location?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () =>
                Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(
                  () => openSettings(),
                ),
            },
          ],
        );
      } else {
        startLocationTracking();
      }
      return;
    }

    const res = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
    if (res === RESULTS.GRANTED) {
      setPermissionPref('location', true);
      startLocationTracking();
    } else if (res === RESULTS.BLOCKED) {
      Alert.alert(
        'Location Permission Required',
        'Location permission is disabled for CareBand. Open App Settings to allow it?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => openSettings() },
        ],
      );
    } else {
      setLocationIssue('permission_denied');
    }
  };

  const handleLongPressDemoAlert = async () => {
    const alert = await triggerEmergencyAlert({
      triggerMetric: 'Heart Rate',
      triggerValue: '124 bpm (High)',
    });
    navigation.navigate('EmergencyAlert', { alertId: alert.id });
  };

  const isWatchConnected = connectedDevice?.status === 'CONNECTED';

  const handleReconnectWatch = async () => {
    if (!connectedDevice?.deviceIdentifier) {
      navigation.navigate('BluetoothScan');
      return;
    }
    setReconnecting(true);
    try {
      const isDemoDevice =
        connectedDevice.deviceIdentifier.includes('CareBand_4F2A') ||
        connectedDevice.deviceName?.includes('(Demo)');
      setBleAdapterMode(isDemoDevice ? 'MOCK' : 'HARDWARE');
      await startBleStream(connectedDevice.deviceIdentifier);
      setConnectedDevice({ ...connectedDevice, status: 'CONNECTED' });
      try {
        await carebandApi.updateDeviceStatus({ status: 'CONNECTED' });
      } catch {
        // Offline fallback
      }
    } catch {
      Alert.alert(
        'Reconnect Failed',
        'Could not reconnect to your watch. Would you like to scan for nearby devices?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Scan Devices',
            onPress: () => navigation.navigate('BluetoothScan'),
          },
        ],
      );
    } finally {
      setReconnecting(false);
    }
  };

  const handleMonitorFromDashboard = async () => {
    const cleaned = monitorInputCode.replace(/[^0-9]/g, '');
    if (cleaned.length !== 5) {
      Alert.alert(
        'Invalid Code',
        'Please enter the complete 5-digit CareBand code to monitor someone.',
      );
      return;
    }
    setVerifyingCode(true);
    try {
      const session = await carebandApi.verifyMonitoringCode(cleaned);
      await startMonitoringSession({
        code: cleaned,
        patientUserId: session.patientUserId || session.patientId,
        patientName: session.patientName,
      });
      setMonitorInputCode('');
      navigation.navigate('MonitorTabs');
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        'Could not verify this 5-digit CareBand code. Check the code and try again.';
      Alert.alert('Verification Failed', msg);
    } finally {
      setVerifyingCode(false);
    }
  };

  const bpValue = latestVitals.bloodPressure
    ? `${latestVitals.bloodPressure.systolic} / ${latestVitals.bloodPressure.diastolic}`
    : '-- / --';

  return (
    <ScreenContainer scrollable edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.sidePlaceholder} />
        <TouchableOpacity
          onLongPress={handleLongPressDemoAlert}
          activeOpacity={0.9}>
          <Text style={styles.headerTitle}>My Health Dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => navigation.navigate('Profile')}
          accessibilityLabel="Open profile">
          <UserCircle2 size={26} color={colors.primaryDark} />
        </TouchableOpacity>
      </View>

      {bannerNotice ? (
        <View
          style={[
            styles.noticeBanner,
            bannerNotice.severity === 'error'
              ? styles.noticeBannerError
              : styles.noticeBannerWarning,
          ]}>
          <AlertTriangle
            size={17}
            color={
              bannerNotice.severity === 'error'
                ? colors.emergency
                : colors.warning
            }
          />
          <Text style={styles.noticeText}>{bannerNotice.message}</Text>
          <TouchableOpacity
            onPress={() => setBannerNotice(null)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Dismiss notification">
            <X size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.watchStatusCard}>
        <View style={styles.watchStatusLeft}>
          <View
            style={[
              styles.watchIconWrap,
              !isWatchConnected && styles.watchIconWrapOff,
            ]}>
            <Watch
              size={18}
              color={isWatchConnected ? colors.primary : colors.emergency}
            />
          </View>
          <View>
            <View style={styles.watchStatusRow}>
              <View
                style={[
                  styles.statusDot,
                  isWatchConnected
                    ? styles.statusDotConnected
                    : styles.statusDotDisconnected,
                ]}
              />
              <Text
                style={[
                  styles.watchStatusLabel,
                  !isWatchConnected && styles.watchStatusLabelOff,
                ]}>
                {isWatchConnected ? 'Watch Connected' : 'Watch Disconnected'}
              </Text>
            </View>
            <Text style={styles.watchNameText}>
              {connectedDevice?.deviceName || 'No watch paired'}
            </Text>
          </View>
        </View>

        {!isWatchConnected ? (
          <TouchableOpacity
            style={styles.reconnectBtn}
            onPress={handleReconnectWatch}
            disabled={reconnecting}
            activeOpacity={0.85}>
            {reconnecting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <RefreshCw size={14} color={colors.white} />
                <Text style={styles.reconnectBtnText}>Reconnect</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      <BandCodeBanner code={bandCode} />

      <View style={styles.gridRow}>
        <VitalCard
          title="Heart Rate"
          value={
            latestVitals.heartRate !== null
              ? String(latestVitals.heartRate)
              : '--'
          }
          unit="bpm"
          icon={<Heart size={16} color={colors.emergency} fill={colors.emergency} />}
          isAlert={
            latestVitals.heartRate !== null &&
            (latestVitals.heartRate > 130 || latestVitals.heartRate < 45)
          }
        />
        <VitalCard
          title="SpO₂"
          value={latestVitals.spo2 !== null ? String(latestVitals.spo2) : '--'}
          unit="%"
          icon={<Droplet size={16} color={colors.info} fill={colors.info} />}
          isAlert={latestVitals.spo2 !== null && latestVitals.spo2 < 90}
        />
      </View>

      <View style={[styles.gridRow, styles.gridSecondRow]}>
        <VitalCard
          title="Temperature"
          value={
            latestVitals.temperature !== null
              ? String(latestVitals.temperature)
              : '--'
          }
          unit="°C"
          icon={<Thermometer size={16} color={colors.warning} />}
          isAlert={
            latestVitals.temperature !== null && latestVitals.temperature > 39.5
          }
        />
        <VitalCard
          title="Blood Pressure"
          value={bpValue}
          unit="mmHg"
          icon={<Activity size={16} color={colors.purple} />}
          badgeText="Prototype - Demo"
        />
      </View>

      <BatteryBarCard batteryLevel={batteryLevel} />

      <LocationMapCard
        location={location}
        updatedLabel="Updated just now"
        unavailableMessage={
          locationIssue === 'gps_disabled'
            ? 'Turn on device GPS to view live location.'
            : 'Allow location permission to view live location.'
        }
        onRequestLocation={handleRequestLocation}
      />

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionPill}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('HospitalManagement')}>
          <Hospital size={19} color={colors.primaryDark} />
          <Text style={styles.actionText}>Hospital</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionPill}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ContactManagement')}>
          <Users size={19} color={colors.primaryDark} />
          <Text style={styles.actionText}>Contacts</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.monitorCard}>
        <Text style={styles.monitorTitle}>Monitor Someone</Text>
        <Text style={styles.monitorSub}>
          Enter a 5-digit CareBand code to view their live vitals and location
        </Text>
        <View style={styles.monitorInputRow}>
          <TextInput
            style={styles.monitorInput}
            value={monitorInputCode}
            onChangeText={t => setMonitorInputCode(t.replace(/[^0-9]/g, '').slice(0, 5))}
            placeholder="5-digit code"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
            maxLength={5}
          />
          <TouchableOpacity
            style={[
              styles.monitorBtn,
              verifyingCode && styles.monitorBtnDisabled,
            ]}
            onPress={handleMonitorFromDashboard}
            disabled={verifyingCode}
            activeOpacity={0.85}>
            {verifyingCode ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.monitorBtnText}>Monitor</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  sidePlaceholder: {
    width: 34,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.textMain,
  },
  profileBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridSecondRow: {
    marginTop: spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    paddingVertical: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...cardShadow,
  },
  actionText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textMain,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: spacing.cardRadius,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  noticeBannerWarning: {
    backgroundColor: colors.warningTint,
    borderColor: colors.warning,
  },
  noticeBannerError: {
    backgroundColor: colors.emergencyTint,
    borderColor: colors.emergency,
  },
  noticeText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textMain,
    lineHeight: 17,
  },
  watchStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  watchStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  watchIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchIconWrapOff: {
    backgroundColor: colors.emergencyTint,
  },
  watchStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotConnected: {
    backgroundColor: colors.success,
  },
  statusDotDisconnected: {
    backgroundColor: colors.emergency,
  },
  watchStatusLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.textMain,
  },
  watchStatusLabelOff: {
    color: colors.emergency,
  },
  watchNameText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  reconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 4,
    borderRadius: 10,
  },
  reconnectBtnText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
  monitorCard: {
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    ...cardShadow,
  },
  monitorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  monitorSub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: spacing.sm + 4,
  },
  monitorInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  monitorInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 3,
    color: colors.textMain,
  },
  monitorBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monitorBtnDisabled: {
    opacity: 0.7,
  },
  monitorBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
