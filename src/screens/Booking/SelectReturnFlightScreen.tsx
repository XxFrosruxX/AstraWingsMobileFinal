import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../App';
import { useBooking } from '../../context/BookingContext';
import { FlightDto } from '../../types/flight.types';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

type RouteProps = RouteProp<RootStackParamList, 'SelectReturnFlight'>;

export default function SelectReturnFlightScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProps>();
  const { setInboundFlight } = useBooking();
  const { flights, outboundFlight } = route.params;
  
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const handleSelect = (flight: FlightDto) => {
    setInboundFlight(flight);
    navigation.navigate('BookingType'); 
  };

  const renderFlightItem = ({ item }: { item: FlightDto }) => (
    <TouchableOpacity style={styles.card} onPress={() => handleSelect(item)}>
      <View style={styles.cardHeader}>
        <Text style={styles.flightNum}>{item.flightNumber}</Text>
        <Text style={styles.aircraft}>{item.aircraftModel}</Text>
      </View>
      
      <View style={styles.routeContainer}>
        <View>
          <Text style={styles.time}>{item.departureTime.split('T')[1].substring(0, 5)}</Text>
          <Text style={styles.city}>{item.origin.iataCode}</Text>
        </View>
        
        <View style={styles.airplaneContainer}>
          <View style={styles.line} />
          <Ionicons name="airplane" size={20} color={colors.primary} style={{ marginHorizontal: 10 }} />
          <View style={styles.line} />
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.time}>{item.arrivalTime?.split('T')[1].substring(0, 5) || '--:--'}</Text>
          <Text style={styles.city}>{item.destination.iataCode}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.priceLabel}>Precio por pasajero</Text>
        <Text style={styles.price}>${item.priceEconomy}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Vuelo de Regreso</Text>
          <Text style={styles.headerSub}>{outboundFlight.destination.city} → {outboundFlight.origin.city}</Text>
        </View>
      </View>

      <FlatList
        data={flights}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderFlightItem}
        contentContainerStyle={{ padding: 20 }}
        ListEmptyComponent={
          <View style={{alignItems: 'center', marginTop: 50}}>
            <Text style={styles.emptyText}>No hay vuelos disponibles para esta fecha.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 15, backgroundColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  headerSub: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 20, marginBottom: 15, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  flightNum: { fontSize: 12, fontWeight: '800', color: colors.textSecondary },
  aircraft: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  routeContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  time: { fontSize: 22, fontWeight: '900', color: colors.text },
  city: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  airplaneContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  price: { fontSize: 20, fontWeight: '900', color: colors.primary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, fontSize: 16 }
});