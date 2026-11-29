import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  Droplet,
  HeartPulse,
  Phone,
  Pill,
  User,
} from 'lucide-react-native';
import {
  InputRowCard,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, personalProfile, medicalProfile } = useAppContext();

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="My Profile"
        subtitle={user?.email || 'alex.kumar@careband.demo'}
        onBack={() => navigation.goBack()}
      />

      {user?.avatarUrl ? (
        <View style={styles.avatarRow}>
          <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
          <View>
            <Text style={styles.avatarName}>
              {personalProfile.fullName || user.name}
            </Text>
            <Text style={styles.avatarEmail}>{user.email}</Text>
          </View>
        </View>
      ) : null}

      <Text style={styles.section}>Personal Details</Text>
      <InputRowCard
        icon={<User size={18} color={colors.primary} />}
        label="Full Name"
        value={personalProfile.fullName || user?.name || 'Not set'}
        editable={false}
      />
      <InputRowCard
        icon={<Calendar size={18} color={colors.primary} />}
        label="Date of Birth"
        value={personalProfile.dateOfBirth || 'Not set'}
        editable={false}
      />
      <InputRowCard
        icon={<User size={18} color={colors.primary} />}
        label="Gender"
        value={personalProfile.gender || 'Not set'}
        editable={false}
      />
      <InputRowCard
        icon={<Droplet size={18} color={colors.primary} />}
        label="Blood Group"
        value={personalProfile.bloodGroup || 'Not set'}
        editable={false}
      />
      <InputRowCard
        icon={<Phone size={18} color={colors.primary} />}
        label="Phone"
        value={personalProfile.phone || 'Not set'}
        editable={false}
      />

      <Text style={styles.section}>Medical Background</Text>
      <InputRowCard
        icon={<HeartPulse size={18} color={colors.primary} />}
        label="Conditions"
        value={medicalProfile.conditions.join(', ') || 'None'}
        editable={false}
      />
      <InputRowCard
        icon={<Pill size={18} color={colors.primary} />}
        label="Medications"
        value={medicalProfile.medications.join(', ') || 'None'}
        editable={false}
      />

      <View style={styles.footer}>
        <PrimaryButton
          title="Edit Personal & Medical Info"
          variant="outline"
          onPress={() => navigation.navigate('PersonalInfo')}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.secondaryBackground,
  },
  avatarName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
  },
  avatarEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  section: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  footer: {
    marginTop: spacing.lg,
  },
});
