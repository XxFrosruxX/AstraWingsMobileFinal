import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

interface ScreenWrapperProps {
  children: React.ReactNode;
  backgroundColor?: string;
  statusBarColor?: 'light-content' | 'dark-content';
}

export default function ScreenWrapper({ 
  children, 
  backgroundColor = '#FFFFFF', 
  statusBarColor = 'dark-content' 
}: ScreenWrapperProps) {
  
  const insets = useSafeAreaInsets();
  const { maxContentWidth, width } = useResponsiveLayout();

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <StatusBar 
        barStyle={statusBarColor} 
        backgroundColor={backgroundColor} 
        translucent={true} 
      />
      {/* 
        Si el ancho de la pantalla es mayor que el maxContentWidth (ej. Tablet),
        el contenido se centra automáticamente limitando su tamaño.
      */}
      <View style={[
        styles.content, 
        { 
          width: width > maxContentWidth ? maxContentWidth : '100%',
          alignSelf: 'center'
        }
      ]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  }
});