import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AlertCircle,
  ChevronDown,
  ClipboardList,
  HeartPulse,
  Pill,
} from 'lucide-react-native';
import {
  InputRowCard,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'MedicalInfo'>;

const PRESET_CONDITIONS = [
  'Hypertension',
  'Diabetes',
  'Asthma',
  'Heart Disease',
  'None',
];

export const MedicalInfoScreen: React.FC<Props> = ({ navigation }) => {
  const { medicalProfile, setMedicalProfile } = useAppContext();

  const [conditionsText, setConditionsText] = useState(
    medicalProfile.conditions.join(', '),
  );
  const [allergiesText, setAllergiesText] = useState(
    medicalProfile.allergies.join(', '),
  );
  const [medicationsText, setMedicationsText] = useState(
    medicalProfile.medications.join(', '),
  );
  const [historyText, setHistoryText] = useState(
    medicalProfile.medicalHistory || '',
  );
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const splitList = (raw: string) =>
    raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

  const toggleCondition = (item: string) => {
    if (item === 'None') {
      setConditionsText('None');
      return;
    }
    const existing = splitList(conditionsText).filter(c => c !== 'None');
    const next = existing.includes(item)
      ? existing.filter(c => c !== item)
      : [...existing, item];
    setConditionsText(next.join(', '));
  };

  const handleNext = async () => {
    setSaving(true);
    const payload = {
      conditions: splitList(conditionsText),
      currentIllnesses: [],
      allergies: splitList(allergiesText),
      medications: splitList(medicationsText),
      medicalHistory: historyText.trim(),
    };
    setMedicalProfile(payload);

    try {
      await carebandApi.updateMedicalProfile(payload);
    } catch {
      // Offline / demo mode fallback
    } finally {
      setSaving(false);
      navigation.navigate('EmergencySetup');
    }
  };

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="Medical Information"
        subtitle="Your health background"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.form}>
        <InputRowCard
          icon={<HeartPulse size={19} color={colors.primary} />}
          label="Health Condition(s)"
          value={conditionsText}
          onChangeText={setConditionsText}
          placeholder="Hypertension"
          rightElement={
            <TouchableOpacity onPress={() => setPickerVisible(true)}>
              <ChevronDown size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          }
        />

        <InputRowCard
          icon={<AlertCircle size={19} color={colors.primary} />}
          label="Allergies"
          value={allergiesText}
          onChangeText={setAllergiesText}
          placeholder="Dust, Pollen"
        />

        <InputRowCard
          icon={<Pill size={19} color={colors.primary} />}
          label="Current Medications"
          value={medicationsText}
          onChangeText={setMedicationsText}
          placeholder="Amlodipine"
        />

        <InputRowCard
          icon={<ClipboardList size={19} color={colors.primary} />}
          label="Medical History"
          value={historyText}
          onChangeText={setHistoryText}
          placeholder="No major surgery"
          multiline
        />
      </View>

      <View style={styles.footer}>
        <PrimaryButton title="Next" onPress={handleNext} loading={saving} />
      </View>

      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Health Conditions</Text>
            <View style={styles.chipGrid}>
              {PRESET_CONDITIONS.map(item => {
                const selected = splitList(conditionsText).includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => toggleCondition(item)}>
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <PrimaryButton
              title="Done"
              onPress={() => setPickerVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.xs,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: spacing.xl,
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
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipSelected: {
    backgroundColor: colors.secondaryBackground,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primaryDark,
  },
});
