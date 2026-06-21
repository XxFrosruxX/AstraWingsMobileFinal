import { Platform } from 'react-native';

export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';
export const isWeb = Platform.OS === 'web';

/**
 * Selecciona un valor en función de la plataforma actual.
 */
export function platformSelect<T>(choices: { ios: T; android: T; default?: T }): T {
  if (isIOS) return choices.ios;
  if (isAndroid) return choices.android;
  return choices.default !== undefined ? choices.default : choices.android;
}

/**
 * Retorna estilos adaptados para sombreado según la plataforma.
 * Evita sombras de tipo elevation en Android si se requiere un diseño plano o si
 * el fondo tiene opacidad parcial (para prevenir que la sombra se transluzca en gris sucio).
 */
export function getPlatformShadow(
  elevation: number,
  color: string = '#000',
  opacity: number = 0.08,
  radius: number = 10
) {
  if (isIOS) {
    return {
      shadowColor: color,
      shadowOffset: { width: 0, height: elevation * 2 },
      shadowOpacity: opacity,
      shadowRadius: radius,
    };
  }
  if (isAndroid && elevation > 0) {
    return {
      elevation,
    };
  }
  return {};
}
