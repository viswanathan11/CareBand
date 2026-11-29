import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BatteryCharging } from 'lucide-react-native';
import { cardShadow, colors, radii, spacing, typography } from '../theme';

interface BatteryBarCardProps {
  batteryLevel: number | null;
}

export const BatteryBarCard: React.FC<BatteryBarCardProps> = ({ batteryLevel }) => {
  const level = Math.max(0, Math.min(100, batteryLevel ?? 0));
  const barColor = level <= 20 ? colors.warning : colors.primary;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View style={styles.iconBox}>
            <BatteryCharging size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.title}>Band Battery</Text>
            <Text style={styles.percent}>
              {batteryLevel !== null ? `${level}%` : '--%'}
            </Text>
          </View>
        </View>

        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${level}%`, backgroundColor: barColor },
            ]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  title: {
    ...typography.caption,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textMain,
  },
  percent: {
    ...typography.sectionHeading,
    fontSize: 16,
    fontWeight: '700',
  },
  track: {
    flex: 1,
    height: 10,
    backgroundColor: colors.secondaryBackground,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
