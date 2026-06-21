import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressPhysics, useEntranceAnimation } from '../../hooks/useEmilAnimations';
import BlurView from '../AndroidSafeBlurView';
import { useTheme } from '../../context/ThemeContext';

interface PremiumCardProps {
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
  children: React.ReactNode;
  blurIntensity?: number;
  tint?: 'light' | 'dark' | 'default';
  delayMs?: number;
  direction?: 'up' | 'down' | 'none';
  useBlur?: boolean;
}

export function PremiumCard({ 
  onPress, 
  style, 
  children, 
  blurIntensity = 80, 
  tint = 'dark',
  delayMs = 0,
  direction = 'up',
  useBlur = false // Default to flat minimalist style
}: PremiumCardProps) {
  const { colors } = useTheme();
  const { animatedStyle: pressStyle, onPressIn, onPressOut } = usePressPhysics(0.98); // Tarjetas grandes escalan menos (0.98)
  const entranceStyle = useEntranceAnimation(delayMs, direction);

  const content = (
    <Animated.View style={[styles.cardContainer, style, entranceStyle, onPress ? pressStyle : {}]}>
      {useBlur ? (
        <BlurView intensity={blurIntensity} tint={tint} style={styles.blurContainer}>
          {children}
        </BlurView>
      ) : (
        <View style={[styles.solidContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {children}
        </View>
      )}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} style={{ flex: 1 }}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 24,
    overflow: 'hidden',
    flex: 1, // Crucial para Bento Grids
  },
  blurContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  solidContainer: {
    flex: 1,
    borderWidth: 1,
    overflow: 'hidden',
  }
});
