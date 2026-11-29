import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { format } from 'date-fns';
import { Activity, Droplet, Heart, Thermometer } from 'lucide-react-native';
import { ScreenContainer, ScreenHeader } from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { useAppContext } from '../../store/AppContext';
import { VitalReadingRecord } from '../../types/models';

export const HistoryScreen: React.FC = () => {
  const { vitalsHistory } = useAppContext();

  const renderIcon = (type: VitalReadingRecord['type']) => {
    switch (type) {
      case 'HEART_RATE':
        return <Heart size={18} color={colors.emergency} />;
      case 'SPO2':
        return <Droplet size={18} color={colors.info} />;
      case 'TEMPERATURE':
        return <Thermometer size={18} color={colors.warning} />;
      default:
        return <Activity size={18} color={colors.purple} />;
    }
  };

  const formatLabel = (type: VitalReadingRecord['type']) => {
    switch (type) {
      case 'HEART_RATE':
        return 'Heart Rate';
      case 'SPO2':
        return 'SpO₂';
      case 'TEMPERATURE':
        return 'Temperature';
      default:
        return 'Blood Pressure';
    }
  };

  const formatReading = (item: VitalReadingRecord) => {
    if (item.type === 'BLOOD_PRESSURE') {
      return `${item.systolic ?? 120}/${item.diastolic ?? 80} ${item.unit}`;
    }
    return `${item.value ?? '--'} ${item.unit}`;
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader title="Health History" subtitle="Recent vital readings" />

      <FlatList
        data={vitalsHistory}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.rowCard}>
            <View style={styles.iconBox}>{renderIcon(item.type)}</View>
            <View style={styles.info}>
              <Text style={styles.title}>{formatLabel(item.type)}</Text>
              <Text style={styles.time}>
                {format(new Date(item.recordedAt), 'dd MMM, hh:mm a')} •{' '}
                {item.source === 'SIMULATED' ? 'Prototype - Demo' : 'CareBand'}
              </Text>
            </View>
            <Text style={styles.value}>{formatReading(item)}</Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No vital readings recorded yet.</Text>
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: spacing.xxl,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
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
  info: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  time: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  value: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.textMain,
  },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing.xxl,
  },
});
