import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  Bluetooth,
  MapPin,
  MessageSquare,
} from 'lucide-react-native';
import {
  checkMultiple,
  checkNotifications,
  openSettings,
  PERMISSIONS,
  request,
  requestMultiple,
  requestNotifications,
  RESULTS,
} from 'react-native-permissions';
import { PrimaryButton, ScreenContainer, ScreenHeader } from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Permissions'>;

export const PermissionScreen: React.FC<Props> = ({ navigation }) => {
  const { permissionPrefs, setPermissionPref } = useAppContext();
  const [osGranted, setOsGranted] = useState({
    bluetooth: false,
    location: false,
    notifications: false,
    sms: false,
  });
  const [requesting, setRequesting] = useState(false);

  const bluetoothEnabled = permissionPrefs.bluetooth && osGranted.bluetooth;
  const locationEnabled = permissionPrefs.location && osGranted.location;
  const notificationsEnabled =
    permissionPrefs.notifications && osGranted.notifications;
  const smsEnabled = permissionPrefs.sms && osGranted.sms;

  const syncPermissions = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setOsGranted({
        bluetooth: true,
        location: true,
        notifications: true,
        sms: true,
      });
      return;
    }
    try {
      const isAndroid12Plus = Number(Platform.Version) >= 31;
      const statuses = await checkMultiple(
        isAndroid12Plus
          ? [
              PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
              PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
              PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
              PERMISSIONS.ANDROID.SEND_SMS,
            ]
          : [
              PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
              PERMISSIONS.ANDROID.SEND_SMS,
            ],
      );
      const btGranted = isAndroid12Plus
        ? statuses[PERMISSIONS.ANDROID.BLUETOOTH_SCAN] === RESULTS.GRANTED &&
          statuses[PERMISSIONS.ANDROID.BLUETOOTH_CONNECT] === RESULTS.GRANTED
        : statuses[PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION] ===
          RESULTS.GRANTED;
      const locGranted =
        statuses[PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION] === RESULTS.GRANTED;
      const smsGranted =
        statuses[PERMISSIONS.ANDROID.SEND_SMS] === RESULTS.GRANTED;

      const notif = await checkNotifications();
      const notifGranted = notif.status === RESULTS.GRANTED;

      setOsGranted({
        bluetooth: btGranted,
        location: locGranted,
        notifications: notifGranted,
        sms: smsGranted,
      });
    } catch {
      // Keep current state if check fails
    }
  }, []);

  useEffect(() => {
    syncPermissions();
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        syncPermissions();
      }
    });
    return () => sub.remove();
  }, [syncPermissions]);

  const promptOpenSettings = (label: string) => {
    Alert.alert(
      `Enable ${label}`,
      `${label} permission was permanently denied. Open Settings to enable it?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => openSettings() },
      ],
    );
  };

  const handleToggleBluetooth = async (nextVal: boolean) => {
    if (!nextVal) {
      setPermissionPref('bluetooth', false);
      return;
    }
    if (Platform.OS !== 'android') {
      setPermissionPref('bluetooth', true);
      return;
    }
    if (Number(Platform.Version) >= 31) {
      const res = await requestMultiple([
        PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
        PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
      ]);
      const scanStatus = res[PERMISSIONS.ANDROID.BLUETOOTH_SCAN];
      const connStatus = res[PERMISSIONS.ANDROID.BLUETOOTH_CONNECT];
      if (scanStatus === RESULTS.GRANTED && connStatus === RESULTS.GRANTED) {
        setPermissionPref('bluetooth', true);
      } else if (
        scanStatus === RESULTS.BLOCKED ||
        connStatus === RESULTS.BLOCKED
      ) {
        promptOpenSettings('Bluetooth');
      }
    } else {
      const status = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
      if (status === RESULTS.GRANTED) {
        setPermissionPref('bluetooth', true);
      } else if (status === RESULTS.BLOCKED) {
        promptOpenSettings('Location (required for Bluetooth)');
      }
    }
    await syncPermissions();
  };

  const handleToggleLocation = async (nextVal: boolean) => {
    if (!nextVal) {
      setPermissionPref('location', false);
      return;
    }
    if (Platform.OS !== 'android') {
      setPermissionPref('location', true);
      return;
    }
    const status = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
    if (status === RESULTS.GRANTED) {
      setPermissionPref('location', true);
    } else if (status === RESULTS.BLOCKED) {
      promptOpenSettings('Location');
    }
    await syncPermissions();
  };

  const handleToggleNotifications = async (nextVal: boolean) => {
    if (!nextVal) {
      setPermissionPref('notifications', false);
      return;
    }
    if (Platform.OS !== 'android') {
      setPermissionPref('notifications', true);
      return;
    }
    const res = await requestNotifications(['alert', 'sound', 'badge']);
    if (res.status === RESULTS.GRANTED) {
      setPermissionPref('notifications', true);
    } else if (res.status === RESULTS.BLOCKED) {
      promptOpenSettings('Notifications');
    }
    await syncPermissions();
  };

  const handleToggleSms = async (nextVal: boolean) => {
    if (!nextVal) {
      setPermissionPref('sms', false);
      return;
    }
    if (Platform.OS !== 'android') {
      setPermissionPref('sms', true);
      return;
    }
    const status = await request(PERMISSIONS.ANDROID.SEND_SMS);
    if (status === RESULTS.GRANTED) {
      setPermissionPref('sms', true);
    } else if (status === RESULTS.BLOCKED) {
      promptOpenSettings('SMS');
    }
    await syncPermissions();
  };

  const handleAllowContinue = async () => {
    setRequesting(true);
    try {
      await syncPermissions();
      navigation.navigate('BluetoothScan');
    } finally {
      setRequesting(false);
    }
  };

  const rows = [
    {
      key: 'bluetooth',
      title: 'Bluetooth',
      desc: 'Connect to your health band',
      value: bluetoothEnabled,
      onChange: handleToggleBluetooth,
      icon: <Bluetooth size={19} color={colors.info} />,
      iconBg: colors.infoTint,
    },
    {
      key: 'location',
      title: 'Location (GPS)',
      desc: 'Share live location for emergencies',
      value: locationEnabled,
      onChange: handleToggleLocation,
      icon: <MapPin size={19} color={colors.primary} />,
      iconBg: colors.secondaryBackground,
    },
    {
      key: 'notifications',
      title: 'Notifications',
      desc: 'Get health alerts and updates',
      value: notificationsEnabled,
      onChange: handleToggleNotifications,
      icon: <Bell size={19} color={colors.warning} />,
      iconBg: colors.warningTint,
    },
    {
      key: 'sms',
      title: 'SMS (Direct SIM)',
      desc: 'Send real emergency SMS to relatives & hospital',
      value: smsEnabled,
      onChange: handleToggleSms,
      icon: <MessageSquare size={19} color={colors.primary} />,
      iconBg: colors.secondaryBackground,
    },
  ];

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Allow Required Permissions"
        subtitle="Toggle each permission to grant it in Android."
        onBack={() => navigation.goBack()}
      />

      <View style={styles.card}>
        {rows.map((item, idx) => (
          <View
            key={item.key}
            style={[styles.row, idx === rows.length - 1 && styles.lastRow]}>
            <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
              {item.icon}
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowDesc}>{item.desc}</Text>
            </View>
            <Switch
              value={item.value}
              onValueChange={item.onChange}
              trackColor={{ false: '#D4DDD9', true: '#9FE0CD' }}
              thumbColor={item.value ? colors.primary : '#F4F3F4'}
            />
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          title="Continue"
          onPress={handleAllowContinue}
          loading={requesting}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowText: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  rowDesc: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  readyBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    backgroundColor: colors.secondaryBackground,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: 999,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xl,
  },
});
