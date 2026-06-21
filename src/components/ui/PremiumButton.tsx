import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressPhysics } from '../../hooks/useEmilAnimations';
import { LinearGradient } from 'expo-linear-gradient';

interface PremiumButtonProps {
  onPress: () => void;
  title: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'primary' | 'secondary' | 'outline';
  colors?: { primary: string, background: string, border: string, text: string };
  children?: React.ReactNode;
  scaleDownTo?: number;
}

export function PremiumButton({ 
  onPress, 
  title, 
  style, 
  textStyle, 
  variant = 'primary',
  colors = { primary: '#3B82F6', background: '#FFFFFF', border: '#E2E8F0', text: '#000000' },
  children,
  scaleDownTo = 0.97
}: PremiumButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressPhysics(scaleDownTo);

  const getContainerStyles = (): ViewStyle => {
    if (variant === 'primary') {
      return {
        backgroundColor: colors.primary,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
        borderWidth: 0,
      };
    }
    if (variant === 'secondary') {
      return {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
      };
    }
    return {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.primary,
    };
  };

  const getTextColor = () => {
    if (variant === 'primary') return '#FFFFFF';
    if (variant === 'secondary') return colors.text;
    return colors.primary;
  };

  return (
    <Pressable 
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={[styles.base, getContainerStyles(), style, animatedStyle]}>
        {children ? (
          children
        ) : (
          <Text style={[styles.text, { color: getTextColor() }, textStyle]}>
            {title}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  text: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  }
});
