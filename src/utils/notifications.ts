import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveNotification = async (title: string, body: string) => {
  try {
    const prev = await AsyncStorage.getItem('user_notifications');
    let notifs = prev ? JSON.parse(prev) : [];
    notifs.unshift({ id: Date.now().toString(), title, body, date: new Date().toISOString(), unread: true });
    // Keep only last 20 notifications
    if (notifs.length > 20) notifs = notifs.slice(0, 20);
    await AsyncStorage.setItem('user_notifications', JSON.stringify(notifs));
  } catch (e) {
    console.error('Error saving notification', e);
  }
};

// Set up how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  } as any),
});

export async function requestNotificationPermissions() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!');
    return false;
  }
  return true;
}

export async function sendPaymentNotification(amount: string) {
  const title = "¡Pago Exitoso! ✈️";
  const body = `Tu pago de ${amount} se ha procesado correctamente. Revisa 'Mis Viajes' para ver tu itinerario.`;
  await saveNotification(title, body);
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: null, // null means trigger immediately
  });
}

export async function sendBookingNotification(reservationCode: string) {
  const title = "¡Reserva Confirmada! 🎉";
  const body = `Tu reserva ${reservationCode} ha sido guardada. Por favor, procede al pago para asegurar tus asientos.`;
  await saveNotification(title, body);
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: null, 
  });
}

export async function sendBoardingPassNotification(flightNumber: string, passengerName: string) {
  const title = "Boarding Pass Listo 🎫";
  const body = `El pase de abordar para ${passengerName} en el vuelo ${flightNumber} está listo para ser usado.`;
  await saveNotification(title, body);
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: null, 
  });
}

export async function scheduleFlightNotification(flightNumber: string, date: Date) {
  // Configurar para 24 horas antes del vuelo
  const triggerDate = new Date(date.getTime() - (24 * 60 * 60 * 1000));
  
  if (triggerDate.getTime() < Date.now()) {
    console.log("El vuelo es en menos de 24h, omitiendo notificación programada.");
    return;
  }
  
  const title = "Vuelo Próximo 🛫";
  const body = `Tu vuelo ${flightNumber} sale en 24 horas. ¡No olvides hacer check-in y llegar a tiempo al aeropuerto!`;
  await saveNotification(title, body); // we save it now so user sees it in history
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate
    },
  });
}
