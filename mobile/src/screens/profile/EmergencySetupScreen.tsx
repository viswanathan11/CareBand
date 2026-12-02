import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Ambulance,
  Hospital,
  MinusCircle,
  Plus,
  User,
} from 'lucide-react-native';
import {
  InputRowCard,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { tokenStorage } from '../../services/api/tokenStorage';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'EmergencySetup'>;

export const EmergencySetupScreen: React.FC<Props> = ({ navigation }) => {
  const {
    user,
    personalProfile,
    setPersonalProfile,
    emergencyContacts,
    setEmergencyContacts,
    setBandCode,
  } = useAppContext();

  const [hospitalModal, setHospitalModal] = useState(false);
  const [ambulanceModal, setAmbulanceModal] = useState(false);
  const [relativeModal, setRelativeModal] = useState(false);

  const [hospitalName, setHospitalName] = useState(
    personalProfile.preferredHospitalName || '',
  );
  const [hospitalPhone, setHospitalPhone] = useState(
    personalProfile.preferredHospitalPhone || '',
  );
  const [ambulanceName, setAmbulanceName] = useState(
    personalProfile.ambulanceServiceName || '',
  );
  const [ambulancePhone, setAmbulancePhone] = useState(
    personalProfile.ambulancePhone || '',
  );

  const [relName, setRelName] = useState('');
  const [relPhone, setRelPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const handleRemoveRelative = async (id: string) => {
    setEmergencyContacts(prev => prev.filter(c => c.id !== id));
    try {
      await carebandApi.deleteContact(id);
    } catch {
      // Offline / demo mode fallback
    }
  };

  const handleAddRelative = () => {
    if (!relName.trim() || !relPhone.trim()) {
      return;
    }
    setEmergencyContacts(prev => [
      ...prev,
      {
        id: `rel-${Date.now()}`,
        type: 'RELATIVE',
        name: relName.trim(),
        relationship: relName.trim(),
        phone: relPhone.trim(),
      },
    ]);
    setRelName('');
    setRelPhone('');
    setRelativeModal(false);
  };

  const handleFinishSetup = async () => {
    setSaving(true);
    setPersonalProfile(prev => ({
      ...prev,
      preferredHospitalName: hospitalName.trim(),
      preferredHospitalPhone: hospitalPhone.trim(),
      ambulanceServiceName: ambulanceName.trim(),
      ambulancePhone: ambulancePhone.trim(),
    }));

    try {
      await carebandApi.updateProfile({
        preferredHospitalName: hospitalName.trim(),
        preferredHospitalPhone: hospitalPhone.trim(),
        ambulanceServiceName: ambulanceName.trim(),
        ambulancePhone: ambulancePhone.trim(),
      });

      for (const contact of emergencyContacts) {
        if (contact.id.startsWith('rel-')) {
          await carebandApi.addContact({
            type: contact.type,
            name: contact.name,
            relationship: contact.relationship || contact.name,
            phone: contact.phone,
            isPrimary: contact.isPrimary,
          });
        }
      }

      const codeRes = await carebandApi.generateMonitoringCode();
      if (codeRes?.code) {
        setBandCode(codeRes.code);
      }
    } catch {
      // Keep generated demo 5-digit code (43721) when offline
    } finally {
      if (user?.id) {
        await tokenStorage.setWatchOwnerSetupDone(user.id);
      }
      setSaving(false);
      navigation.reset({
        index: 0,
        routes: [{ name: 'OwnerTabs' }],
      });
    }
  };

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="Emergency Setup"
        subtitle="Configure your emergency contacts"
        onBack={() => navigation.goBack()}
      />

      <InputRowCard
        icon={<Hospital size={19} color={colors.primary} />}
        label="Preferred Hospital"
        value={hospitalName}
        showChevron
        onPress={() => setHospitalModal(true)}
      />

      <InputRowCard
        icon={<Ambulance size={19} color={colors.primary} />}
        label="Ambulance Contact"
        value={ambulancePhone}
        showChevron
        onPress={() => setAmbulanceModal(true)}
      />

      <Text style={styles.sectionHeading}>Emergency Relatives</Text>

      {emergencyContacts
        .filter(c => c.type === 'RELATIVE')
        .map(contact => (
          <View key={contact.id} style={styles.relativeCard}>
            <View style={styles.relIconBox}>
              <User size={18} color={colors.primary} />
            </View>
            <View style={styles.relInfo}>
              <Text style={styles.relName}>{contact.name}</Text>
              <Text style={styles.relPhone}>{contact.phone}</Text>
            </View>
            <TouchableOpacity
              onPress={() => handleRemoveRelative(contact.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MinusCircle size={22} color={colors.emergency} />
            </TouchableOpacity>
          </View>
        ))}

      <TouchableOpacity
        style={styles.addRow}
        onPress={() => setRelativeModal(true)}>
        <Plus size={18} color={colors.primary} />
        <Text style={styles.addText}>Add Another Contact</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <PrimaryButton
          title="Finish Setup"
          onPress={handleFinishSetup}
          loading={saving}
        />
      </View>

      {/* Preferred Hospital Modal */}
      <Modal
        visible={hospitalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setHospitalModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Preferred Hospital</Text>
            <TextInput
              style={styles.modalInput}
              value={hospitalName}
              onChangeText={setHospitalName}
              placeholder="Hospital Name"
              placeholderTextColor={colors.textSecondary}
            />
            <TextInput
              style={styles.modalInput}
              value={hospitalPhone}
              onChangeText={setHospitalPhone}
              placeholder="Hospital Phone"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textSecondary}
            />
            <PrimaryButton
              title="Save Hospital"
              onPress={() => setHospitalModal(false)}
            />
          </View>
        </View>
      </Modal>

      {/* Ambulance Contact Modal */}
      <Modal
        visible={ambulanceModal}
        transparent
        animationType="fade"
        onRequestClose={() => setAmbulanceModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ambulance Contact</Text>
            <TextInput
              style={styles.modalInput}
              value={ambulanceName}
              onChangeText={setAmbulanceName}
              placeholder="Ambulance Service Name"
              placeholderTextColor={colors.textSecondary}
            />
            <TextInput
              style={styles.modalInput}
              value={ambulancePhone}
              onChangeText={setAmbulancePhone}
              placeholder="Ambulance Phone"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textSecondary}
            />
            <PrimaryButton
              title="Save Ambulance"
              onPress={() => setAmbulanceModal(false)}
            />
          </View>
        </View>
      </Modal>

      {/* Add Relative Modal */}
      <Modal
        visible={relativeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRelativeModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Emergency Relative</Text>
            <TextInput
              style={styles.modalInput}
              value={relName}
              onChangeText={setRelName}
              placeholder="Relationship / Name (e.g., Mother)"
              placeholderTextColor={colors.textSecondary}
            />
            <TextInput
              style={styles.modalInput}
              value={relPhone}
              onChangeText={setRelPhone}
              placeholder="Phone Number (+91 ...)"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textSecondary}
            />
            <PrimaryButton title="Add Contact" onPress={handleAddRelative} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  sectionHeading: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: spacing.xs,
    marginBottom: spacing.sm + 2,
  },
  relativeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: spacing.cardRadius,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  relIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  relInfo: {
    flex: 1,
  },
  relName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  relPhone: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    gap: 6,
  },
  addText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.primary,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: spacing.lg,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 43, 40, 0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: spacing.lg,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: spacing.md,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: 15,
    color: colors.textMain,
    marginBottom: spacing.md,
    backgroundColor: colors.background,
  },
});
