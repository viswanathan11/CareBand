import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export const CareBandLogo: React.FC<{ size?: number }> = ({ size = 64 }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <Path
      d="M32 56C32 56 8 41.5 8 22.5C8 14.4 14.2 8 21.8 8C26.4 8 30.4 10.3 32 13.8C33.6 10.3 37.6 8 42.2 8C49.8 8 56 14.4 56 22.5C56 41.5 32 56 32 56Z"
      fill={colors.primary}
    />
    <Path
      d="M15 31H23L27 21L33 41L38 28L41 31H49"
      stroke="#FFFFFF"
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SmartBandIllustration: React.FC<{ size?: number }> = ({
  size = 150,
}) => (
  <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
    <Circle cx="80" cy="80" r="68" fill={colors.secondaryBackground} />
    <Path
      d="M64 24C64 19.6 67.6 16 72 16H88C92.4 16 96 19.6 96 24V46H64V24Z"
      fill="#26B38E"
    />
    <Path
      d="M64 114H96V136C96 140.4 92.4 144 88 144H72C67.6 144 64 140.4 64 136V114Z"
      fill="#26B38E"
    />
    <Rect
      x="52"
      y="40"
      width="56"
      height="80"
      rx="16"
      fill={colors.primaryDark}
      stroke={colors.primary}
      strokeWidth={4}
    />
    <Rect x="60" y="50" width="40" height="60" rx="10" fill="#102926" />
    <Path
      d="M65 80H72L76 69L82 91L86 77L89 80H95"
      stroke="#36E2B3"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MonitorPersonIllustration: React.FC<{ size?: number }> = ({
  size = 104,
}) => (
  <Svg width={size} height={size} viewBox="0 0 110 110" fill="none">
    <Circle cx="55" cy="55" r="50" fill={colors.secondaryBackground} />
    <Circle cx="46" cy="37" r="13" fill={colors.primary} />
    <Path
      d="M23 79C23 64.6 33.3 54 46 54C58.7 54 69 64.6 69 79"
      fill={colors.primary}
    />
    <Circle cx="76" cy="64" r="15" fill="#FFFFFF" stroke={colors.primary} strokeWidth={2.5} />
    <Path
      d="M65 64H70L73 57L77 71L80 62L82 64H87"
      stroke={colors.primary}
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
