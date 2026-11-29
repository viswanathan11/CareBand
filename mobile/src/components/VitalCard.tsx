import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { cardShadow, colors, radii, spacing, typography } from '../theme';

interface VitalCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  unit: string;
  badgeText?: string;
  isDemo?: boolean;
  isAlert?: boolean;
  style?: ViewStyle;
}

export const VitalCard: React.FC<VitalCardProps> = ({
  icon,
  title,
  value,
  unit,
  badgeText,
  isDemo = false,
  isAlert = false,
  style,
}) => {
  return (
    <View style={[styles.card, isAlert && styles.alertCard, style]}>
      <View style={styles.headerRow}>
        <View style={styles.iconWrap}>{icon}</View>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.valueRow}>
        <Text style={[styles.value, isAlert && styles.alertValue]}>{value}</Text>
        <Text style={styles.unit}> {unit}</Text>
      </View>

      {isDemo || badgeText ? (
        <View style={styles.demoBadge}>
          <Text style={styles.demoText}>
            {badgeText || 'Prototype - Demo'}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 102,
    justifyContent: 'space-between',
    ...cardShadow,
  },
  alertCard: {
    backgroundColor: colors.emergencyTint,
    borderColor: colors.emergency,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  iconWrap: {
    marginRight: spacing.xs + 2,
  },
  title: {
    ...typography.caption,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMain,
    flex: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  value: {
    ...typography.vitalValue,
    fontSize: 22,
  },
  alertValue: {
    color: colors.emergency,
  },
  unit: {
    ...typography.vitalUnit,
    fontSize: 13,
  },
  demoBadge: {
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    backgroundColor: colors.warningTint,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  demoText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A16207',
  },
});
