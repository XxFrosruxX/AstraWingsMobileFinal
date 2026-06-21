import { useResponsiveLayout } from './useResponsiveLayout';
import { isIOS, isAndroid, isWeb, platformSelect, getPlatformShadow } from '../utils/platformAdapter';

export function usePlatformStyle() {
  const responsive = useResponsiveLayout();

  return {
    ...responsive,
    isIOS,
    isAndroid,
    isWeb,
    platformSelect,
    getPlatformShadow,
  };
}
