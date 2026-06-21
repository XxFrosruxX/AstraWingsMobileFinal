import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { useBooking } from '../../context/BookingContext';
import { SeatDto } from '../../types/seat.types';
import { seatService } from '../../api/seatService'; 
import { SeatMap } from '../../components/Booking/SeatMap';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

type BookingStep = 'OUTBOUND' | 'INBOUND';

export default function BookingSeatsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { bookingState, setSeats, setHoldUid } = useBooking(); 
  const { showLoading, hideLoading } = useLoading();
  
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  const [currentStep, setCurrentStep] = useState<BookingStep>('OUTBOUND');
  
  // Asientos seleccionados
  const [outboundSeats, setOutboundSeats] = useState<SeatDto[]>([]);
  const [inboundSeats, setInboundSeats] = useState<SeatDto[]>([]);
  
  // Tokens de bloqueo
  const [activeHoldTokens, setActiveHoldTokens] = useState<Map<number, string>>(new Map());

  const totalPassengers = bookingState.passengers.adults + bookingState.passengers.children;
  const isRoundTrip = bookingState.tripType === 'roundTrip';

  // Helpers
  const currentSeats = currentStep === 'OUTBOUND' ? outboundSeats : inboundSeats;
  const currentFlight = currentStep === 'OUTBOUND' ? bookingState.selectedOutboundFlight : bookingState.selectedInboundFlight;
  const currentSetSeats = currentStep === 'OUTBOUND' ? setOutboundSeats : setInboundSeats;

  // --- CÁLCULO DE PRECIOS ---
  const calculateTotal = () => {
    if (!currentFlight) return 0;
    const basePrice = currentFlight.priceEconomy || 0;
    
    // Sumamos el precio de cada asiento seleccionado (precio base * modificador)
    const seatsTotal = currentSeats.reduce((acc, seat) => {
        return acc + (basePrice * seat.priceModifier);
    }, 0);

    // Los pasajeros que aún no tienen asiento cuentan como precio base estándar
    const remainingPassengers = totalPassengers - currentSeats.length;
    const pendingTotal = remainingPassengers * basePrice;

    return (seatsTotal + pendingTotal).toFixed(2);
  };

  useEffect(() => {
     if (bookingState.selectedSeatsOutbound.length > 0) setOutboundSeats(bookingState.selectedSeatsOutbound);
     if (bookingState.selectedSeatsInbound.length > 0) setInboundSeats(bookingState.selectedSeatsInbound);
  }, []);

  const handleSeatToggle = async (seat: SeatDto) => {
    const isSelected = currentSeats.some(s => s.id === seat.id);

    if (isSelected) {
        // Deseleccionar
        const holdId = activeHoldTokens.get(seat.id);
        if (holdId) {
            seatService.cancelHold(holdId).catch(err => console.log("Error liberando:", err));
            const newMap = new Map(activeHoldTokens);
            newMap.delete(seat.id);
            setActiveHoldTokens(newMap);
        }
        currentSetSeats(currentSeats.filter(s => s.id !== seat.id));
    } else {
        // Seleccionar
        if (currentSeats.length >= totalPassengers) {
            Alert.alert("Límite Alcanzado", `Ya tienes los ${totalPassengers} asientos necesarios.`);
            return;
        }

        showLoading();
        try {
            if (!currentFlight) return;
            // Bloqueamos asiento en backend
            const response = await seatService.createHold(currentFlight.id, seat.id, seat.cabinClass, 1);

            if (response && response.holdUid) {
                const newMap = new Map(activeHoldTokens);
                newMap.set(seat.id, response.holdUid);
                setActiveHoldTokens(newMap);
                currentSetSeats([...currentSeats, seat]);
            }
        } catch (error: any) {
            Alert.alert("Error", "No se pudo reservar este asiento.");
        } finally {
            hideLoading();
        }
    }
  };

  const handleContinue = () => {
    if (currentSeats.length !== totalPassengers) {
        Alert.alert("Selección Incompleta", `Faltan asignar asientos para ${totalPassengers - currentSeats.length} pasajeros.`);
        return;
    }

    if (isRoundTrip && currentStep === 'OUTBOUND') {
        setCurrentStep('INBOUND');
    } else {
        // Guardamos todo y avanzamos
        setSeats(outboundSeats, isRoundTrip ? inboundSeats : null);
        
        let finalHoldId = null;
        if (activeHoldTokens.size > 0) finalHoldId = activeHoldTokens.values().next().value;

        if (finalHoldId) {
            setHoldUid(finalHoldId);
            navigation.navigate('BookingPassengers');
        } else {
            // Fallback si no hay tokens (ej: testing)
             navigation.navigate('BookingPassengers');
        }
    }
  };

  if (!currentFlight) return <ActivityIndicator style={{marginTop:50}} color={colors.primary} />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.card} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={{flex:1}}>
            <Text style={styles.routeText}>{currentFlight.origin.city} ➔ {currentFlight.destination.city}</Text>
            <Text style={styles.stepText}>{currentStep === 'OUTBOUND' ? 'Vuelo de Ida' : 'Vuelo de Vuelta'}</Text>
        </View>
        <View style={styles.paxCounter}>
            <Ionicons name="people" size={16} color={colors.textSecondary} />
            <Text style={styles.paxText}>{currentSeats.length}/{totalPassengers}</Text>
        </View>
      </View>

      {/* Mapa de Asientos */}
      <SeatMap 
        flightId={currentFlight.id}
        selectedSeats={currentSeats}
        onSeatSelect={handleSeatToggle}
      />

      {/* Footer con Precios */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 15) + 5 }]}>
        <View style={styles.priceRow}>
            <View>
                <Text style={styles.priceLabel}>Total Estimado</Text>
                <Text style={styles.priceSubLabel}>para {totalPassengers} pasajeros</Text>
            </View>
            <Text style={styles.totalPrice}>${calculateTotal()}</Text>
        </View>

        <TouchableOpacity 
            style={[styles.btn, currentSeats.length !== totalPassengers && styles.btnDisabled]} 
            onPress={handleContinue}
            disabled={currentSeats.length !== totalPassengers}
        >
            <Text style={styles.btnText}>
                {isRoundTrip && currentStep === 'OUTBOUND' ? 'Siguiente Vuelo' : 'Confirmar Asientos'}
            </Text>
            <Ionicons name="arrow-forward" size={20} color={colors.background} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  
  header: { 
      flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: colors.card,
      borderBottomWidth: 1, borderColor: colors.border
  },
  backBtn: { marginRight: 15, padding: 5 },
  routeText: { fontSize: 16, fontWeight: '800', color: colors.text },
  stepText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  paxCounter: { 
      flexDirection: 'row', alignItems: 'center', gap: 5, 
      backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 
  },
  paxText: { fontWeight: '700', color: colors.text },

  footer: { 
      padding: 25, backgroundColor: colors.card, 
      borderTopWidth: 1, borderColor: colors.border,
      borderTopLeftRadius: 24, borderTopRightRadius: 24
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  priceLabel: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  priceSubLabel: { fontSize: 11, color: colors.textSecondary },
  totalPrice: { fontSize: 24, fontWeight: '900', color: colors.text },

  btn: { 
      backgroundColor: colors.text, padding: 18, borderRadius: 16, 
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10
  },
  btnDisabled: { backgroundColor: colors.border },
  btnText: { color: colors.background, fontWeight: 'bold', fontSize: 16 },
});