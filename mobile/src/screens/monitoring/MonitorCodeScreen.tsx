import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  MonitorPersonIllustration,
  OtpDigitBoxes,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'MonitorCode'>;

export const MonitorCodeScreen: React.FC<Props> = ({ navigation }) => {
  const { startMonitoringSession } = useAppContext();
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const handleMonitorNow = async () => {
    if (code.length !== 5) {
      Alert.alert(
        'Invalid Code',
        'Please enter the complete 5-digit CareBand code.',
      );
      return;
    }

    setVerifying(true);
    try {
      const session = await carebandApi.verifyMonitoringCode(code);
      await startMonitoringSession({
        code,
        patientUserId: session.patientUserId || session.patientId,
        patientName: session.patientName,
      });
      navigation.navigate('MonitorTabs');
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        'Could not verify this 5-digit CareBand code. Check the code and try again.';
      Alert.alert('Verification Failed', msg);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader title="Monitor Someone" onBack={() => navigation.goBack()} />

      <View style={styles.centerBlock}>
        <MonitorPersonIllustration size={114} />

        <Text style={styles.instruction}>
          Enter the 5-digit band code of the person you want to monitor.
        </Text>

        <OtpDigitBoxes value={code} onChange={setCode} length={5} />
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          title="Monitor Now"
          onPress={handleMonitorNow}
          loading={verifying}
          disabled={code.length < 5}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  centerBlock: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  instruction: {
    fontSize: 14.5,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xl,
  },
});
