import { API_CONFIG } from '../../config/apiConfig';
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
// Asegúrate de que esta ruta a apiClient sea correcta. 
// Si apiClient está en src/api/apiClient.ts, entonces subimos 2 niveles (../../)
import { apiClient } from '../../api/apiClient';
import { ReservationHistory } from '../../types/reservation.types';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

export default function ReservationsScreen() {
  const [reservations, setReservations] = useState<ReservationHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = async () => {
    try {
      // ✅ CORRECCIÓN: Usamos la URL completa del servicio de Reservas
      const url = `${API_CONFIG.services.reservations}/Reservations/user/9`;
      
      const response = await apiClient.get<ReservationHistory[]>(url);
      
      console.log("✅ ¡Datos recibidos del Backend!", response.data); 
      setReservations(response.data);
    } catch (error) {
      console.error("Error al conectar con la API:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <ActivityIndicator size="large" color={colors.primary} style={styles.center} />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Panel Administrativo - Reservas</Text>
      <FlatList
        data={reservations}
        keyExtractor={(item) => item.reservationCode}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.code}>{item.reservationCode} ({item.status})</Text>
            <Text style={styles.text}>Vuelo: {item.flightNumber}</Text>
            <Text style={styles.route}>{item.origin} ✈️ {item.destination}</Text>
            <Text style={styles.text}>Pasajeros: {item.passengersCount}</Text>
            <Text style={styles.price}>{item.totalAmount} {item.currency}</Text>
          </View>
        )}
      />
    </View>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: colors.text },
  card: { backgroundColor: colors.card, padding: 15, marginBottom: 10, borderRadius: 8, elevation: 3, borderWidth: 1, borderColor: colors.border },
  code: { fontWeight: 'bold', fontSize: 16, color: colors.text },
  text: { color: colors.textSecondary },
  route: { fontSize: 18, marginVertical: 5, color: colors.primary },
  price: { fontSize: 16, fontWeight: 'bold', color: isDark ? '#4ADE80' : 'green', marginTop: 5 }
});