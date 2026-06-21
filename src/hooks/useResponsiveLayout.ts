import { useWindowDimensions, Platform } from 'react-native';

export type DeviceType = 'mobile' | 'foldable' | 'tablet';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  
  const isLandscape = width > height;

  // Breakpoints
  let deviceType: DeviceType = 'mobile';
  let numColumns = 1;
  let maxContentWidth = width;

  if (width < 600) {
    deviceType = 'mobile';
    numColumns = 1;
    maxContentWidth = width;
  } else if (width >= 600 && width < 840) {
    deviceType = 'foldable';
    numColumns = 2;
    maxContentWidth = 600; // Constrain width on foldables to avoid weird stretching
  } else {
    deviceType = 'tablet';
    numColumns = isLandscape ? 3 : 2;
    maxContentWidth = 800; // Limit maximum width on tablets
  }

  return {
    width,
    height,
    isLandscape,
    deviceType,
    isMobile: deviceType === 'mobile',
    isFoldable: deviceType === 'foldable',
    isTablet: deviceType === 'tablet',
    numColumns,
    maxContentWidth,
    isIOS: Platform.OS === 'ios',
    isAndroid: Platform.OS === 'android',
    // Utilidades para márgenes dinámicos
    contentHorizontalPadding: width > maxContentWidth ? (width - maxContentWidth) / 2 : 0,
  };
}
