import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useColorScheme, LayoutAnimation, Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, ColorblindModeType, ColorblindOverrides } from '../../constants/theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeColors = typeof Colors.light;

interface ThemeContextProps {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  colorblindMode: ColorblindModeType;
  textSizeMultiplier: number;
  setMode: (mode: ThemeMode) => void;
  setColorblindMode: (mode: ColorblindModeType) => void;
  setTextSizeMultiplier: (multiplier: number) => void;
}

const ThemeContext = createContext<ThemeContextProps>({
  mode: 'system',
  isDark: false,
  colors: Colors.light,
  colorblindMode: 'none',
  textSizeMultiplier: 1,
  setMode: () => {},
  setColorblindMode: () => {},
  setTextSizeMultiplier: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const THEME_STORAGE_KEY = '@AstraWings_ThemeMode';
const COLORBLIND_STORAGE_KEY = '@AstraWings_ColorblindMode';
const TEXT_SIZE_STORAGE_KEY = '@AstraWings_TextSize';

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const systemColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [colorblindMode, setColorblindModeState] = useState<ColorblindModeType>('none');
  const [textSizeMultiplier, setTextSizeMultiplierState] = useState<number>(1);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedMode && ['system', 'light', 'dark'].includes(savedMode)) {
          setModeState(savedMode as ThemeMode);
        }
        const savedColorblindMode = await AsyncStorage.getItem(COLORBLIND_STORAGE_KEY);
        if (savedColorblindMode && ['none', 'protanopia', 'tritanopia', 'achromatopsia'].includes(savedColorblindMode)) {
          setColorblindModeState(savedColorblindMode as ColorblindModeType);
        }
        const savedTextSize = await AsyncStorage.getItem(TEXT_SIZE_STORAGE_KEY);
        if (savedTextSize) {
          setTextSizeMultiplierState(parseFloat(savedTextSize));
        }
      } catch (e) {
        console.error('Failed to load theme preference', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadTheme();
  }, []);

  const setMode = async (newMode: ThemeMode) => {
    setModeState(newMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
    } catch (e) {
      console.error('Failed to save theme preference', e);
    }
  };

  const setColorblindMode = async (newMode: ColorblindModeType) => {
    setColorblindModeState(newMode);
    try {
      await AsyncStorage.setItem(COLORBLIND_STORAGE_KEY, newMode);
    } catch (e) {
      console.error('Failed to save colorblind preference', e);
    }
  };

  const setTextSizeMultiplier = async (newMultiplier: number) => {
    // Creamos una animación rápida de 200ms sin efecto rebote (spring overshoot)
    const customLayoutAnim = LayoutAnimation.create(
        200, 
        LayoutAnimation.Types.easeInEaseOut, 
        LayoutAnimation.Properties.scaleXY
    );
    LayoutAnimation.configureNext(customLayoutAnim);
    setTextSizeMultiplierState(newMultiplier);
    
    // Diferimos el guardado asíncrono para liberar el hilo JS durante el render
    setTimeout(async () => {
        try {
          await AsyncStorage.setItem(TEXT_SIZE_STORAGE_KEY, newMultiplier.toString());
        } catch (e) {
          console.error('Failed to save text size preference', e);
        }
    }, 0);
  };

  const isDark = mode === 'system' ? systemColorScheme === 'dark' : mode === 'dark';
  const baseColors = isDark ? Colors.dark : Colors.light;
  
  let colors = { ...baseColors };
  if (colorblindMode !== 'none') {
    const overrides = ColorblindOverrides[colorblindMode][isDark ? 'dark' : 'light'];
    colors = { ...colors, ...overrides };
  }

  useEffect(() => {
    const configureNavigationBar = async () => {
      if (Platform.OS === 'android') {
        try {
          await NavigationBar.setButtonStyleAsync(isDark ? 'light' : 'dark');
        } catch (error) {
          console.log('Error setting navigation bar', error);
        }
      }
    };
    configureNavigationBar();
  }, [isDark]);

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, colorblindMode, textSizeMultiplier, setMode, setColorblindMode, setTextSizeMultiplier }}>
      {children}
    </ThemeContext.Provider>
  );
};
