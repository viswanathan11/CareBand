import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { colors, spacing, typography } from '../theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
  centered?: boolean;
  style?: ViewStyle;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightElement,
  centered = true,
  style,
}) => {
  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.topRow}>
        <View style={styles.sideSlot}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Go back">
              <ChevronLeft size={24} color={colors.textMain} strokeWidth={2.2} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={[styles.titleContainer, centered && styles.centered]}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>

        <View style={[styles.sideSlot, styles.rightSlot]}>
          {rightElement}
        </View>
      </View>

      {subtitle ? (
        <Text style={[styles.subtitle, centered && styles.centeredText]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  sideSlot: {
    minWidth: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rightSlot: {
    alignItems: 'flex-end',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  centered: {
    alignItems: 'center',
  },
  title: {
    ...typography.screenHeading,
    fontSize: 20,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 13.5,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  centeredText: {
    textAlign: 'center',
  },
});
