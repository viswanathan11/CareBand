import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format } from 'date-fns';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import {
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { useAppContext } from '../../store/AppContext';
import { carebandApi } from '../../services/api/carebandApi';

export const MonitorAlertsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    monitoredAlerts,
    setActiveAlert,
    triggerEmergencyAlert,
  } = useAppContext();

  useEffect(() => {
    carebandApi.getAlertHistory().catch(() => {
      // Offline / demo mode fallback
    });
  }, []);

  const handleOpenDemoAlert = async () => {
    const alert = await triggerEmergencyAlert({
      triggerMetric: 'Heart Rate',
      triggerValue: '124 bpm (High)',
    });
    navigation.navigate('EmergencyAlert', { alertId: alert.id });
  };

  return (
    <ScreenContainer scrollable edges={['top']}>
      <ScreenHeader
        title="Emergency Alerts"
        subtitle="Real-time alerts and SMS delivery status"
      />

      {monitoredAlerts.length === 0 ? (
        <View style={styles.emptyCard}>
          <AlertTriangle size={28} color={colors.warning} />
          <Text style={styles.emptyTitle}>No Active Alerts</Text>
          <Text style={styles.emptyDesc}>
            All vital readings are within normal ranges. You can test the alert
            screen below.
          </Text>
          <PrimaryButton
            title="Preview Emergency Alert"
            variant="danger"
            onPress={handleOpenDemoAlert}
            style={styles.previewBtn}
          />
        </View>
      ) : (
        monitoredAlerts.map(alert => (
          <TouchableOpacity
            key={alert.id}
            style={styles.alertCard}
            onPress={() => {
              setActiveAlert(alert);
              navigation.navigate('EmergencyAlert', { alertId: alert.id });
            }}>
            <View style={styles.iconWrap}>
              <AlertTriangle size={20} color={colors.emergency} />
            </View>
            <View style={styles.body}>
              <Text style={styles.title}>
                {alert.triggerMetric || 'Emergency Alert'}:{' '}
                {alert.triggerValue || alert.severity}
              </Text>
              <Text style={styles.sub}>
                {format(new Date(alert.triggeredAt), 'dd MMM, hh:mm a')} •{' '}
                {alert.status}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        ))
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: spacing.md,
  },
  emptyDesc: {
    fontSize: 13.5,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  previewBtn: {
    marginTop: spacing.lg,
    width: '100%',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.emergencyTint,
    borderRadius: spacing.cardRadius,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#F5B5B5',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  body: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.emergency,
  },
  sub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
