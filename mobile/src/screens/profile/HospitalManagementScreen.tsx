import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ambulance, Hospital, MapPin, Phone } from 'lucide-react-native';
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

type Props = NativeStackScreenProps<RootStackParamList, 'HospitalManagement'>;

export const HospitalManagementScreen: React.FC<Props> = ({ navigation }) => {
  const { personalProfile, setPersonalProfile } = useAppContext();
  const [hospitalName, setHospitalName] = useState(
    personalProfile.preferredHospitalName || '',
  );
  const [hospitalPhone, setHospitalPhone] = useState(
    personalProfile.preferredHospitalPhone || '',
  );
  const [hospitalAddr, setHospitalAddr] = useState(
    personalProfile.preferredHospitalAddr || '',
  );
  const [ambulancePhone, setAmbulancePhone] = useState(
    personalProfile.ambulancePhone || '',
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const updated = {
      ...personalProfile,
      preferredHospitalName: hospitalName.trim(),
      preferredHospitalPhone: hospitalPhone.trim(),
      preferredHospitalAddr: hospitalAddr.trim(),
      ambulancePhone: ambulancePhone.trim(),
    };
    setPersonalProfile(updated);

    try {
      await carebandApi.updateProfile({
        preferredHospitalName: updated.preferredHospitalName,
        preferredHospitalPhone: updated.preferredHospitalPhone,
        preferredHospitalAddr: updated.preferredHospitalAddr,
        ambulancePhone: updated.ambulancePhone,
      });
    } catch {
      // Offline / demo fallback
    } finally {
      setSaving(false);
      Alert.alert('Saved', 'Hospital and ambulance details updated.');
      navigation.goBack();
    }
  };

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="Hospital & Ambulance"
        subtitle="Manage preferred emergency care details"
        onBack={() => navigation.goBack()}
      />

      <InputRowCard
        icon={<Hospital size={19} color={colors.primary} />}
        label="Preferred Hospital"
        value={hospitalName}
        onChangeText={setHospitalName}
      />

      <InputRowCard
        icon={<Phone size={19} color={colors.primary} />}
        label="Hospital Phone"
        value={hospitalPhone}
        onChangeText={setHospitalPhone}
        keyboardType="phone-pad"
      />

      <InputRowCard
        icon={<MapPin size={19} color={colors.primary} />}
        label="Hospital Address"
        value={hospitalAddr}
        onChangeText={setHospitalAddr}
      />

      <InputRowCard
        icon={<Ambulance size={19} color={colors.primary} />}
        label="Ambulance Number"
        value={ambulancePhone}
        onChangeText={setAmbulancePhone}
        keyboardType="phone-pad"
      />

      <View style={styles.footer}>
        <PrimaryButton
          title="Save Changes"
          onPress={handleSave}
          loading={saving}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: spacing.xl,
  },
});
