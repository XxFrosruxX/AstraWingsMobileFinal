import { 
  useSharedValue, 
  withSpring, 
  withTiming, 
  Easing, 
  useAnimatedStyle,
  withDelay,
  interpolate,
  Extrapolate
} from 'react-native-reanimated';

// Curvas Bezier de Alta Gama (Emil Kowalski)
export const EASINGS = {
  // Strong ease-out: para interacciones de UI (entra rápido, termina suave)
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  // Strong ease-in-out: para movimiento en pantalla
  easeInOut: Easing.bezier(0.77, 0, 0.175, 1),
  // iOS drawer curve
  drawer: Easing.bezier(0.32, 0.72, 0, 1),
  // Linear para progresos
  linear: Easing.linear,
};

// Configuraciones de Resorte (Apple physics)
export const SPRINGS = {
  snappy: { damping: 20, stiffness: 300, mass: 1 },
  bouncy: { damping: 15, stiffness: 200, mass: 1 },
  // Emil recomienda duracion + bounce sutil (0.2) en Framer Motion, 
  // en Reanimated lo emulamos con stiffness/damping
  subtle: { damping: 25, stiffness: 250, mass: 1 },
};

/**
 * Hook para la interacción física de botones y tarjetas
 * Escala sutilmente a 0.97 y reduce ligeramente la opacidad (o aplica blur simulado)
 */
export function usePressPhysics(scaleDownTo = 0.97) {
  const isPressed = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { 
          scale: withSpring(isPressed.value ? scaleDownTo : 1, SPRINGS.snappy) 
        }
      ],
      // Blur is expensive en RN, usamos opacidad sutil para el feedback
      opacity: withTiming(isPressed.value ? 0.9 : 1, { duration: 150, easing: EASINGS.easeOut }),
    };
  });

  const onPressIn = () => { isPressed.value = true; };
  const onPressOut = () => { isPressed.value = false; };

  return { animatedStyle, onPressIn, onPressOut };
}

/**
 * Hook para la entrada de elementos (Toasts, Modals, Cards)
 * NUNCA entra desde scale(0). Entra desde scale(0.95).
 */
export function useEntranceAnimation(delayMs = 0, direction: 'up' | 'down' | 'none' = 'none') {
  const isMounted = useSharedValue(0); // 0 a 1

  // Trigger automático en el mount
  requestAnimationFrame(() => {
    isMounted.value = withDelay(
      delayMs, 
      withTiming(1, { duration: 400, easing: EASINGS.easeOut })
    );
  });

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = direction === 'up' ? interpolate(isMounted.value, [0, 1], [20, 0], Extrapolate.CLAMP)
                     : direction === 'down' ? interpolate(isMounted.value, [0, 1], [-20, 0], Extrapolate.CLAMP)
                     : 0;

    return {
      opacity: isMounted.value,
      transform: [
        { scale: interpolate(isMounted.value, [0, 1], [0.95, 1], Extrapolate.CLAMP) },
        { translateY }
      ]
    };
  });

  return animatedStyle;
}
