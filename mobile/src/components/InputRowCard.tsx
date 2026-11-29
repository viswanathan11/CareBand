import React from 'react';
import {
  KeyboardTypeOptions,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { cardShadow, colors, radii, spacing, typography } from '../theme';

interface InputRowCardProps {
  icon: React.ReactNode;
  label: string;
  value?: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
  showChevron?: boolean;
  rightSlot?: React.ReactNode;
  rightElement?: React.ReactNode;
  keyboardType?: KeyboardTypeOptions;
  editable?: boolean;
  multiline?: boolean;
}

export const InputRowCard: React.FC<InputRowCardProps> = ({
  icon,
  label,
  value,
  placeholder,
  onChangeText,
  onPress,
  showChevron = false,
  rightSlot,
  rightElement,
  keyboardType = 'default',
  editable = true,
  multiline = false,
}) => {
  const isButton = Boolean(onPress) && !onChangeText;
  const trailing = rightElement ?? rightSlot;

  const content = (
    <View style={styles.card}>
      <View style={styles.iconContainer}>{icon}</View>
      <View style={styles.textArea}>
        <Text style={styles.label}>{label}</Text>
        {onChangeText ? (
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, multiline && styles.multilineInput]}
            keyboardType={keyboardType}
            editable={editable}
            multiline={multiline}
          />
        ) : (
          <Text
            style={[styles.valueText, !value && styles.placeholderText]}
            numberOfLines={2}>
            {value || placeholder || ''}
          </Text>
        )}
      </View>
      {trailing ? <View style={styles.rightSlot}>{trailing}</View> : null}
      {showChevron ? (
        <ChevronRight size={20} color={colors.textSecondary} />
      ) : null}
    </View>
  );

  if (isButton) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  textArea: {
    flex: 1,
  },
  label: {
    ...typography.caption,
    fontSize: 12,
    marginBottom: 2,
  },
  input: {
    ...typography.bodyMedium,
    fontSize: 15,
    color: colors.textMain,
    padding: 0,
    margin: 0,
    minHeight: 22,
  },
  multilineInput: {
    minHeight: 38,
    textAlignVertical: 'top',
  },
  valueText: {
    ...typography.bodyMedium,
    fontSize: 15,
    color: colors.textMain,
  },
  placeholderText: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  rightSlot: {
    marginLeft: spacing.sm,
  },
});
