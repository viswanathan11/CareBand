import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Activity,
  ChevronLeft,
  Droplet,
  Heart,
  Thermometer,
} from 'lucide-react-native';
import {
  BatteryBarCard,
  LocationMapCard,
  ScreenContainer,
  VitalCard,
} from '../../components';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { useAppContext } from '../../store/AppContext';

export const MonitorDashboardScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    monitoredCode,
    monitoredPatientName,
    monitoredVitals,
    monitoredBattery,
    monitoredLocation,
    isSocketLive,
    stopMonitoringSession,
  } = useAppContext();

  const handleBack = () => {
    stopMonitoringSession();
    navigation.goBack();
  };

  const bpValue = monitoredVitals.bloodPressure
    ? `${monitoredVitals.bloodPressure.systolic} / ${monitoredVitals.bloodPressure.diastolic}`
    : '-- / --';

  return (
    <ScreenContainer scrollable edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ChevronLeft size={24} color={colors.textMain} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {monitoredPatientName || 'Monitored Patient'}
          </Text>
          <Text style={styles.headerSub}>Band Code: {monitoredCode}</Text>
        </View>

        <View
          style={[
            styles.livePill,
            !isSocketLive && styles.offlinePill,
          ]}>
          <View
            style={[
              styles.liveDot,
              !isSocketLive && styles.offlineDot,
            ]}
          />
          <Text
            style={[
              styles.liveText,
              !isSocketLive && styles.offlineText,
            ]}>
            {isSocketLive ? 'Live' : 'Sync'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <VitalCard
          title="Heart Rate"
          value={
            monitoredVitals.heartRate !== null
              ? String(monitoredVitals.heartRate)
              : '--'
          }
          unit="bpm"
          icon={<Heart size={16} color={colors.emergency} fill={colors.emergency} />}
        />
        <VitalCard
          title="SpO₂"
          value={
            monitoredVitals.spo2 !== null ? String(monitoredVitals.spo2) : '--'
          }
          unit="%"
          icon={<Droplet size={16} color={colors.info} fill={colors.info} />}
        />
      </View>

      <View style={[styles.gridRow, styles.gridSecondRow]}>
        <VitalCard
          title="Temperature"
          value={
            monitoredVitals.temperature !== null
              ? String(monitoredVitals.temperature)
              : '--'
          }
          unit="°C"
          icon={<Thermometer size={16} color={colors.warning} />}
        />
        <VitalCard
          title="Blood Pressure"
          value={bpValue}
          unit="mmHg"
          icon={<Activity size={16} color={colors.purple} />}
          badgeText="Prototype - Demo"
        />
      </View>

      <BatteryBarCard batteryLevel={monitoredBattery} />

      <LocationMapCard
        location={monitoredLocation}
        updatedLabel="Updated just now"
        height={200}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md + 2,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 1,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 5,
  },
  offlinePill: {
    backgroundColor: colors.warningTint,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.success,
  },
  offlineDot: {
    backgroundColor: colors.warning,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  offlineText: {
    color: '#B45309',
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridSecondRow: {
    marginTop: spacing.md,
  },
});
