import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, StatusBar 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { Audio } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sendPaymentNotification, scheduleFlightNotification } from '../../utils/notifications';

export default function PaymentSuccessScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { reservationCode, transactionId } = route.params;

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  useEffect(() => {
    async function initSuccessActions() {
      try {
        // 1. Reproducir sonido beep
        const { sound: newSound } = await Audio.Sound.createAsync(
          require('../../../assets/sounds/beep.ogg')
        );
        setSound(newSound);
        await newSound.playAsync();

        // 2. Enviar notificación de pago
        await sendPaymentNotification("su reserva");

        // 3. Agendar notificación de vuelo próximo (simulación)
        await scheduleFlightNotification("AW-123", new Date());

      } catch (error) {
        console.error("Error en acciones de éxito:", error);
      }
    }

    initSuccessActions();

    return () => {
      // Liberar el audio cuando se desmonte el componente
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  const handleFinish = () => {
    // Reseteamos la navegación para que el usuario no pueda volver atrás al flujo de pago
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Home' }], // Asegúrate que 'Home' es el nombre en tu Stack
      })
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      <View style={styles.content}>
        
        {/* Icono de Éxito Animado (Simulado estático) */}
        <View style={styles.iconContainer}>
            <Ionicons name="checkmark" size={60} color="#FFF" />
        </View>

        <Text style={styles.title}>¡Pago Exitoso!</Text>
        <Text style={styles.subtitle}>Tu reserva ha sido confirmada correctamente.</Text>

        {/* Tarjeta de Detalles */}
        <View style={styles.detailsCard}>
            <View style={styles.row}>
                <Text style={styles.label}>Código de Reserva</Text>
                <Text style={styles.value}>{reservationCode}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
                <Text style={styles.label}>Referencia Bancaria</Text>
                <Text style={styles.value}>#{transactionId}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
                <Text style={styles.label}>Estado</Text>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>CONFIRMADO</Text>
                </View>
            </View>
        </View>

        <Text style={styles.footerText}>
            Hemos enviado un correo con los detalles de tu vuelo.
        </Text>

      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={handleFinish}>
            <Text style={styles.buttonText}>Volver al Inicio</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  
  iconContainer: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#16A34A', // Verde Éxito
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 30
  },
  
  title: { fontSize: 28, fontWeight: '900', color: colors.text, marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 40 },

  detailsCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 24,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: colors.border
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  label: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  value: { fontSize: 16, color: colors.text, fontWeight: '800' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 15 },
  
  badge: { backgroundColor: isDark ? 'rgba(22, 163, 74, 0.2)' : '#DCFCE7', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#16A34A', fontSize: 12, fontWeight: '800' },

  footerText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 20 },

  footer: { padding: 30, width: '100%' },
  button: {
    backgroundColor: colors.primary,
    height: 60, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center'
  },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' }
});