import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useTheme, ThemeColors } from '../context/ThemeContext';

export default function LoadingScreen() {
  const spinValue = useRef(new Animated.Value(0)).current;
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);

  useEffect(() => {
    startAnimation();
  }, []);

  const startAnimation = () => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressTranslate = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 0], 
  });

  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? "light" : "dark"} />
      
      <View style={styles.animationContainer}>
        <View style={styles.orbitCircle} />
        <Animated.View style={[styles.planeContainer, { transform: [{ rotate: spin }] }]}>
           <Ionicons name="paper-plane" size={24} color={colors.primary} style={styles.planeIcon} />
        </Animated.View>
      </View>

      <Text style={styles.title}>AstraWings</Text>
      <Text style={styles.subtitle}>PREPARANDO VUELO</Text>
      
      <View style={styles.progressBar}>
        <Animated.View 
            style={[
                styles.progressFill, 
                { transform: [{ translateX: progressTranslate }] }
            ]} 
        />
      </View>
    </View>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  animationContainer: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  orbitCircle: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: colors.border,
  },
  planeContainer: {
    width: 100,
    height: 100,
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  planeIcon: {
    position: 'absolute',
    top: 0,
    transform: [{ rotate: '45deg' }]
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1.5,
    marginBottom: 30,
  },
  progressBar: {
      height: 4,
      width: 100,
      backgroundColor: colors.border,
      borderRadius: 2,
      overflow: 'hidden',
  },
  progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      width: '100%',
  }
});