import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EmergencyAlertBanner,
  PrimaryButton,
  SmsStatusChecklist,
} from '../../components';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'EmergencyAlert'>;

export const EmergencyAlertScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const {
    activeAlert,
    setActiveAlert,
    location,
    triggerOfflineSmsFallback,
  } = useAppContext();
  const [requestingAmbulance, setRequestingAmbulance] = useState(false);
  const [ambulanceRequested, setAmbulanceRequested] = useState(false);

  const alertId = route.params?.alertId || activeAlert?.id;

  useEffect(() => {
    if (!alertId || alertId.startsWith('alert-')) {
      return;
    }
    carebandApi
      .getAlertById(alertId)
      .then(fetched => {
        if (fetched) {
          setActiveAlert(fetched);
        }
      })
      .catch(() => {
        // Keep cached/socket alert state
      });
  }, [alertId, setActiveAlert]);

  const triggerLabel = activeAlert?.triggerMetric
    ? `${activeAlert.triggerMetric}: ${activeAlert.triggerValue || 'Critical'}`
    : 'Heart Rate: 124 bpm (High)';

  const handleRequestAmbulance = async () => {
    if (!location) {
      Alert.alert(
        'Location Unavailable',
        'Enable GPS location before requesting an ambulance.',
      );
      return;
    }
    setRequestingAmbulance(true);
    try {
      await carebandApi.requestAmbulance({
        alertId: activeAlert?.id,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      setAmbulanceRequested(true);
      Alert.alert(
        'Ambulance Requested',
        'Emergency ambulance request has been logged with your latest GPS coordinates.',
      );
    } catch {
      setAmbulanceRequested(true);
      Alert.alert(
        'Offline Mode',
        'Backend unreachable. Use the offline SMS composer below to notify ambulance & emergency contacts.',
      );
    } finally {
      setRequestingAmbulance(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <EmergencyAlertBanner
          triggerLabel={triggerLabel}
          subtitle="Abnormal reading detected"
          onBack={() => navigation.goBack()}
        />

        <View style={styles.body}>
          <SmsStatusChecklist
            smsRelativesSent={activeAlert?.smsRelativesSent ?? false}
            smsHospitalSent={activeAlert?.smsHospitalSent ?? false}
            smsAmbulanceSent={activeAlert?.smsAmbulanceSent ?? false}
          />

          <View style={styles.actionsWrap}>
            <PrimaryButton
              title={
                ambulanceRequested
                  ? 'Ambulance Requested ✓'
                  : 'Request Ambulance'
              }
              variant="danger"
              onPress={handleRequestAmbulance}
              loading={requestingAmbulance}
              disabled={ambulanceRequested}
            />

            <PrimaryButton
              title="Send Emergency SMS Now"
              variant="outline"
              onPress={async () => {
                try {
                  await triggerOfflineSmsFallback(triggerLabel);
                  Alert.alert(
                    'Emergency SMS Dispatched',
                    'Emergency SMS has been sent to your configured emergency contacts.',
                  );
                } catch (err: any) {
                  Alert.alert(
                    'SMS Failed',
                    err?.message || 'Unable to send emergency SMS.',
                  );
                }
              }}
              style={styles.secondaryBtn}
            />
          </View>

          <Text style={styles.disclaimer}>
            Prototype alert workflow: crossing numeric thresholds triggers
            emergency notifications and SMS fallback rather than a medical
            diagnosis.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xxl,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  actionsWrap: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  secondaryBtn: {
    marginTop: 2,
  },
  disclaimer: {
    marginTop: spacing.lg,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
});
