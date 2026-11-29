import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Ambulance,
  Check,
  Clock,
  Hospital,
  Users,
} from 'lucide-react-native';
import { cardShadow, colors, spacing } from '../theme';

interface SmsStatusChecklistProps {
  smsRelativesSent: boolean;
  smsHospitalSent: boolean;
  smsAmbulanceSent: boolean;
}

export const SmsStatusChecklist: React.FC<SmsStatusChecklistProps> = ({
  smsRelativesSent,
  smsHospitalSent,
  smsAmbulanceSent,
}) => {
  const rows = [
    {
      key: 'relatives',
      label: 'SMS to Relatives',
      sent: smsRelativesSent,
      icon: <Users size={18} color={colors.primary} />,
    },
    {
      key: 'hospital',
      label: 'SMS to Hospital',
      sent: smsHospitalSent,
      icon: <Hospital size={18} color={colors.primary} />,
    },
    {
      key: 'ambulance',
      label: 'SMS to Ambulance',
      sent: smsAmbulanceSent,
      icon: <Ambulance size={18} color={colors.primary} />,
    },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Alert Actions</Text>
      {rows.map((row, idx) => (
        <View
          key={row.key}
          style={[styles.row, idx === rows.length - 1 && styles.lastRow]}>
          <View style={styles.left}>
            <View style={styles.iconBox}>{row.icon}</View>
            <Text style={styles.rowLabel}>{row.label}</Text>
          </View>

          <View style={styles.statusWrap}>
            {row.sent ? (
              <>
                <Check size={15} color={colors.success} strokeWidth={2.5} />
                <Text style={styles.sentText}>Sent</Text>
              </>
            ) : (
              <>
                <Clock size={14} color={colors.warning} />
                <Text style={styles.pendingText}>Pending</Text>
              </>
            )}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  left: {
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
    marginRight: spacing.md,
  },
  rowLabel: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.textMain,
  },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sentText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.success,
  },
  pendingText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.warning,
  },
});
