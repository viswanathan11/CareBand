import React, { useState } from 'react';
import {
  Clipboard,
  Platform,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Copy } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../theme';

interface BandCodeBannerProps {
  code: string;
  onCopy?: (code: string) => void;
}

export const BandCodeBanner: React.FC<BandCodeBannerProps> = ({
  code,
  onCopy,
}) => {
  const [copied, setCopied] = useState(false);
  const safeCode =
    typeof code === 'string' && code.trim().length > 0 ? code.trim() : '-----';

  const handleCopy = () => {
    if (safeCode === '-----') {
      return;
    }
    Clipboard.setString(safeCode);
    if (Platform.OS === 'android') {
      ToastAndroid.show(`Band code ${safeCode} copied`, ToastAndroid.SHORT);
    }
    setCopied(true);
    onCopy?.(safeCode);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handleCopy}
      style={styles.banner}>
      <Text style={styles.label}>Your Band Code</Text>
      <View style={styles.rightRow}>
        <Text style={styles.code}>{safeCode}</Text>
        <View style={styles.copyIcon}>
          {copied ? (
            <Check size={17} color={colors.success} />
          ) : (
            <Copy size={17} color={colors.primaryDark} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.secondaryBackground,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  label: {
    ...typography.bodyMedium,
    color: colors.primaryDark,
    fontSize: 14.5,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  code: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
    letterSpacing: 1.5,
    marginRight: spacing.sm,
  },
  copyIcon: {
    padding: 4,
  },
});
