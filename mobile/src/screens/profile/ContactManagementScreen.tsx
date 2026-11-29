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
import { MinusCircle, Plus, User } from 'lucide-react-native';
import {
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ContactManagement'>;

export const ContactManagementScreen: React.FC<Props> = ({ navigation }) => {
  const { emergencyContacts, setEmergencyContacts } = useAppContext();
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) {
      return;
    }
    const tempId = `rel-${Date.now()}`;
    const newItem = {
      id: tempId,
      type: 'RELATIVE' as const,
      name: name.trim(),
      relationship: name.trim(),
      phone: phone.trim(),
    };
    setEmergencyContacts(prev => [...prev, newItem]);
    setName('');
    setPhone('');
    setModalVisible(false);

    try {
      const saved = await carebandApi.addContact({
        type: 'RELATIVE',
        name: newItem.name,
        relationship: newItem.relationship,
        phone: newItem.phone,
      });
      setEmergencyContacts(prev =>
        prev.map(c => (c.id === tempId ? saved : c)),
      );
    } catch {
      // Offline / demo fallback
    }
  };

  const handleRemove = async (id: string) => {
    setEmergencyContacts(prev => prev.filter(c => c.id !== id));
    try {
      await carebandApi.deleteContact(id);
    } catch {
      // Offline / demo fallback
    }
  };

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="Emergency Contacts"
        subtitle="People notified during emergency alerts"
        onBack={() => navigation.goBack()}
      />

      {emergencyContacts.map(contact => (
        <View key={contact.id} style={styles.card}>
          <View style={styles.iconBox}>
            <User size={18} color={colors.primary} />
          </View>
          <View style={styles.info}>
            <Text style={styles.name}>{contact.name}</Text>
            <Text style={styles.phone}>{contact.phone}</Text>
          </View>
          <TouchableOpacity onPress={() => handleRemove(contact.id)}>
            <MinusCircle size={22} color={colors.emergency} />
          </TouchableOpacity>
        </View>
      ))}

      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => setModalVisible(true)}>
        <Plus size={18} color={colors.primary} />
        <Text style={styles.addText}>Add Emergency Contact</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Contact</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Name / Relationship"
              placeholderTextColor={colors.textSecondary}
            />
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone Number"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textSecondary}
            />
            <PrimaryButton title="Save Contact" onPress={handleAdd} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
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
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  phone: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 6,
  },
  addText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.primary,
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
  input: {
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
