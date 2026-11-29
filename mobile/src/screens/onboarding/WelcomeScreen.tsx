import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronRight, Users, Watch } from 'lucide-react-native';
import { ScreenContainer } from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

export const WelcomeScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <ScreenContainer>
      <View style={styles.headerBlock}>
        <Text style={styles.heading}>Welcome!</Text>
        <Text style={styles.subheading}>
          Choose how you want to use CareBand
        </Text>
      </View>

      <View style={styles.cardsWrap}>
        <TouchableOpacity
          style={styles.optionCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Permissions')}>
          <View style={styles.iconBadge}>
            <Watch size={26} color={colors.primary} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Connect to Device</Text>
            <Text style={styles.cardDesc}>
              Set up your health band and monitor your vitals
            </Text>
          </View>
          <ChevronRight size={22} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.optionCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MonitorCode')}>
          <View style={styles.iconBadge}>
            <Users size={26} color={colors.primary} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Monitor Someone</Text>
            <Text style={styles.cardDesc}>
              Enter a 5-digit code to view their health and location
            </Text>
          </View>
          <ChevronRight size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerBlock: {
    alignItems: 'center',
    marginTop: spacing.xxl + 12,
    marginBottom: spacing.xxl,
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.textMain,
  },
  subheading: {
    fontSize: 14.5,
    color: colors.textSecondary,
    marginTop: spacing.xs + 2,
    textAlign: 'center',
  },
  cardsWrap: {
    gap: spacing.lg,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg + 2,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md + 2,
  },
  cardBody: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13.5,
    color: colors.textSecondary,
    lineHeight: 19,
  },
});
