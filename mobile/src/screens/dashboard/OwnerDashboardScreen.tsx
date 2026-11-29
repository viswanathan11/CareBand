import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  Platform,
  StyleSheet,
  Text,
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
  Droplet,
  Heart,
  Hospital,
  Thermometer,
  UserCircle2,
  Users,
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
import { useAppContext } from '../../store/AppContext';
import { locationService } from '../../services/location/locationService';

export const OwnerDashboardScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    bandCode,
    latestVitals,
    batteryLevel,
    location,
    setLocation,
    permissionPrefs,
    setPermissionPref,
    triggerEmergencyAlert,
  } = useAppContext();
  const [locationIssue, setLocationIssue] = useState<
    'permission_denied' | 'gps_disabled' | null
  >(null);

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
});
