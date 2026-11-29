import { TextStyle } from 'react-native';
import { colors } from './colors';

export const typography: Record<string, TextStyle> = {
  screenHeading: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.textMain,
    letterSpacing: -0.3,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMain,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMain,
  },
  body: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.textMain,
    lineHeight: 20,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textMain,
  },
  caption: {
    fontSize: 12.5,
    fontWeight: '400',
    color: colors.textSecondary,
    lineHeight: 17,
  },
  vitalValue: {
    fontSize: 25,
    fontWeight: '700',
    color: colors.textMain,
    letterSpacing: -0.4,
  },
  vitalUnit: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
  },
};
