import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HAPTICS_KEY = 'haptics_enabled';

// Enable by default
export const isHapticsEnabled = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(HAPTICS_KEY);
    return value !== 'false'; // defaults to true
  } catch (error) {
    return true;
  }
};

export const setHapticsEnabled = async (enabled: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(HAPTICS_KEY, enabled.toString());
  } catch (error) {
    console.error('Error saving haptics preference', error);
  }
};

export const triggerHaptic = async (type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'light') => {
  const enabled = await isHapticsEnabled();
  if (!enabled) return;

  switch (type) {
    case 'light':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'medium':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'heavy':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
    case 'success':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'warning':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
    case 'error':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
  }
};
