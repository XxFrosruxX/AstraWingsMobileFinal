import React from 'react';
import { View, Platform, StyleProp, ViewStyle, ViewProps } from 'react-native';
import { BlurView as ExpoBlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';

interface AndroidSafeBlurViewProps extends ViewProps {
  intensity?: number;
  tint?: 'light' | 'dark' | 'extraLight' | 'regular' | 'prominent' | 'default';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function AndroidSafeBlurView({
  intensity = 50,
  tint = 'default',
  style,
  children,
  ...props
}: AndroidSafeBlurViewProps) {
  const { isDark } = useTheme();

  if (Platform.OS === 'android') {
    // Map intensity (0-100) to opacity (0.1 to 0.95)
    const baseAlpha = tint === 'dark' ? 0.78 : (tint === 'extraLight' ? 0.85 : 0.75);
    const alpha = Math.min(Math.max((intensity / 100) * baseAlpha, 0.1), 0.95);

    // Decide base color based on tint and theme mode
    let backgroundColor = 'transparent';
    if (tint === 'dark') {
      backgroundColor = `rgba(15, 23, 42, ${alpha})`; // Slate-900 translucent
    } else if (tint === 'light') {
      backgroundColor = `rgba(255, 255, 255, ${alpha})`; // White translucent
    } else if (tint === 'extraLight') {
      backgroundColor = `rgba(255, 255, 255, ${alpha})`; // Thicker white translucent
    } else {
      // default tint
      backgroundColor = isDark 
        ? `rgba(15, 23, 42, ${alpha})`
        : `rgba(255, 255, 255, ${alpha})`;
    }

    return (
      <View style={[{ backgroundColor, overflow: 'hidden' }, style]} {...props}>
        {children}
      </View>
    );
  }

  return (
    <ExpoBlurView intensity={intensity} tint={tint} style={style} {...props}>
      {children}
    </ExpoBlurView>
  );
}

export default AndroidSafeBlurView;
