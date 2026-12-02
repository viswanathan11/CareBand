import React, { useEffect } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bluetooth,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import {
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { useAppContext } from '../../store/AppContext';
import { carebandApi } from '../../services/api/carebandApi';
import { signOutGoogle } from '../../services/auth/googleAuth';

export const SettingsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    connectedDevice,
    bandCode,
    setBandCode,
    monitoringSessions,
    setMonitoringSessions,
    triggerEmergencyAlert,
    signOut,
  } = useAppContext();

  useEffect(() => {
    carebandApi
      .getActiveMonitoringSessions()
      .then(res => {
        if (res?.monitoredBy) {
          setMonitoringSessions(res.monitoredBy);
        }
      })
      .catch(() => {
        // Offline / demo mode fallback
      });
  }, [setMonitoringSessions]);

  const handleSimulateEmergency = async () => {
    try {
      await carebandApi.simulateVitals({ heartRate: 124 });
    } catch {
      // Offline / demo fallback
    }
    const alert = await triggerEmergencyAlert({
      triggerMetric: 'Heart Rate',
      triggerValue: '124 bpm (High)',
    });
    navigation.navigate('EmergencyAlert', { alertId: alert.id });
  };

  const handleRegenerateCode = async () => {
    try {
      const res = await carebandApi.generateMonitoringCode();
      if (res?.code) {
        setBandCode(res.code);
      }
    } catch {
      const randomCode = String(Math.floor(10000 + Math.random() * 90000));
      setBandCode(randomCode);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setMonitoringSessions(prev => prev.filter(s => s.id !== sessionId));
    try {
      await carebandApi.revokeMonitoringSession(sessionId);
    } catch {
      // Ignore offline error
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of CareBand?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOutGoogle();
          signOut();
          navigation.reset({
            index: 0,
            routes: [{ name: 'GoogleLogin' }],
          });
        },
      },
    ]);
  };

  return (
    <ScreenContainer scrollable edges={['top']}>
      <ScreenHeader title="Settings" subtitle="Device, monitoring & safety" />

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <View style={styles.iconBox}>
              <Bluetooth size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.cardTitle}>
                {connectedDevice?.deviceName || 'No watch paired'}
              </Text>
              <Text style={styles.cardSub}>
                Status: {connectedDevice?.status || 'DISCONNECTED'}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('BluetoothScan')}>
            <Text style={styles.linkText}>Rescan</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.cardTitle}>Monitoring Code: {bandCode}</Text>
            <Text style={styles.cardSub}>
              Share with family to view your live vitals
            </Text>
          </View>
          <TouchableOpacity
            style={styles.regenBtn}
            onPress={handleRegenerateCode}>
            <RefreshCw size={16} color={colors.primary} />
            <Text style={styles.linkText}>New</Text>
          </TouchableOpacity>
        </View>

        {monitoringSessions.length > 0 ? (
          <View style={styles.sessionList}>
            {monitoringSessions.map(s => (
              <View key={s.id} style={styles.sessionRow}>
                <Text style={styles.sessionName}>
                  {s.monitorName || s.monitorEmail || 'Caregiver'}
                </Text>
                <TouchableOpacity onPress={() => handleRevokeSession(s.id)}>
                  <Trash2 size={17} color={colors.emergency} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <View style={styles.rowLeft}>
          <View style={[styles.iconBox, { backgroundColor: colors.emergencyTint }]}>
            <ShieldAlert size={18} color={colors.emergency} />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.cardTitle}>Demo &amp; Emergency Testing</Text>
            <Text style={styles.cardSub}>
              Simulate an abnormal heart rate (124 bpm) to test Screen 11
            </Text>
          </View>
        </View>
        <PrimaryButton
          title="Simulate Emergency Alert"
          variant="danger"
          onPress={handleSimulateEmergency}
          style={styles.simBtn}
        />
      </View>

      <TouchableOpacity style={styles.logoutRow} onPress={handleSignOut}>
        <LogOut size={18} color={colors.emergency} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexOne: {
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  cardSub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  linkText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.primary,
  },
  regenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sessionList: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  sessionName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
  simBtn: {
    marginTop: spacing.md,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.emergency,
  },
});
