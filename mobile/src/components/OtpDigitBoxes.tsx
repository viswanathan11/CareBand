import React, { ComponentRef, useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { cardShadow, colors, radii, spacing } from '../theme';

interface OtpDigitBoxesProps {
  value: string;
  onChange: (nextValue: string) => void;
  length?: number;
}

export const OtpDigitBoxes: React.FC<OtpDigitBoxesProps> = ({
  value,
  onChange,
  length = 5,
}) => {
  const inputRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const handleDigitChange = (text: string, idx: number) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, length);
      onChange(sliced);
      const nextIdx = Math.min(sliced.length, length - 1);
      inputRefs.current[nextIdx]?.focus();
      return;
    }

    const nextChars = digits.slice();
    nextChars[idx] = cleaned;
    onChange(nextChars.join(''));

    if (cleaned && idx < length - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, idx: number) => {
    if (key === 'Backspace' && !digits[idx] && idx > 0) {
      const nextChars = digits.slice();
      nextChars[idx - 1] = '';
      onChange(nextChars.join(''));
      inputRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <View style={styles.row}>
      {digits.map((digit, idx) => (
        <TextInput
          key={idx}
          ref={ref => {
            inputRefs.current[idx] = ref;
          }}
          value={digit}
          onChangeText={text => handleDigitChange(text, idx)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, idx)}
          keyboardType="number-pad"
          maxLength={idx === 0 ? length : 1}
          style={[styles.box, digit ? styles.filledBox : null]}
          textAlign="center"
          selectTextOnFocus
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm + 2,
    marginVertical: spacing.lg,
  },
  box: {
    width: 50,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMain,
    ...cardShadow,
  },
  filledBox: {
    borderColor: colors.primary,
  },
});
