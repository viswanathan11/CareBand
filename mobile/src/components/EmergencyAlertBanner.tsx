import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, HeartPulse, Siren } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../theme';

interface EmergencyAlertBannerProps {
  triggerText?: string;
  triggerLabel?: string;
  subtitle?: string;
  onBack?: () => void;
}

export const EmergencyAlertBanner: React.FC<EmergencyAlertBannerProps> = ({
  triggerText,
  triggerLabel,
  subtitle = 'Abnormal reading detected',
  onBack,
}) => {
  const displayTrigger =
    triggerLabel || triggerText || 'Heart Rate: 124 bpm (High)';

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <ChevronLeft size={24} color={colors.textMain} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backBtn} />
        )}
        <View style={styles.sirenBadge}>
          <Siren size={34} color={colors.emergency} />
        </View>
        <View style={styles.backBtn} />
      </View>

      <Text style={styles.title}>Emergency Alert</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={styles.triggerCard}>
        <View style={styles.heartIcon}>
          <HeartPulse size={22} color={colors.emergency} />
        </View>
        <Text style={styles.triggerText}>{displayTrigger}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.emergencyTint,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radii.xl + 4,
    borderBottomRightRadius: radii.xl + 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  sirenBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(220, 69, 69, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.emergency,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textMain,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  triggerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: '#F3B4B4',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  heartIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.emergencyTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  triggerText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.emergency,
    flex: 1,
  },
});
