import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets, SafeAreaView } from "react-native-safe-area-context";
import { PassengerForm } from "../../components/Booking/PassengerForm";
import { useBooking } from "../../context/BookingContext";
import { PassengerDto } from "../../types/booking.types";
import { CustomInputSelect } from "../../components/ui/CustomInputSelect";
import { PHONE_CODES } from "../../utils/countries";
import { bookingService } from "../../api/bookingService";
import { useLoading } from "../../context/LoadingContext";
import { mapBookingToApiRequest } from "../../utils/bookingMapper";
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';
import * as Haptics from 'expo-haptics';
import { sendBookingNotification } from '../../utils/notifications';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';

export default function BookingPassengersScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { bookingState, setPassengersDetails, setContactInfo, setReservationId } = useBooking();
  const { showLoading, hideLoading } = useLoading();
  
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const { maxContentWidth, width } = useResponsiveLayout();

  const totalPassengers = bookingState.passengers.adults + bookingState.passengers.children;

  const [email, setEmail] = useState(bookingState.contactInfo.email);
  const [phoneCode, setPhoneCode] = useState("+593"); 
  const [phoneNumber, setPhoneNumber] = useState("");
  const [passengersList, setPassengersList] = useState<PassengerDto[]>([]);
  
  const [currentUserId, setCurrentUserId] = useState<number>(0);

  const calculateTotalPrice = () => {
    if (!bookingState.selectedOutboundFlight) return 0;
    const basePrice = bookingState.selectedOutboundFlight.priceEconomy || 0;
    const seatsTotal = (bookingState.selectedSeatsOutbound || []).reduce((acc, seat) => acc + (basePrice * seat.priceModifier), 0);
    const remaining = totalPassengers - (bookingState.selectedSeatsOutbound?.length || 0);
    return (seatsTotal + (remaining * basePrice)).toFixed(2);
  };

  useEffect(() => {
    if (bookingState.passengersDetails.length > 0) {
      setPassengersList(bookingState.passengersDetails);
    } else {
      setPassengersList(Array.from({ length: totalPassengers }, (_, i) => ({
          id: `p-${i}`, title: "Mr", firstName: "", lastName: "", dateOfBirth: null, gender: "Male", nationality: "Ecuador", documentType: "Passport", documentNumber: "", documentExpiryDate: null, isPrimary: i === 0,
      })));
    }
    
    loadUserData();
  }, [totalPassengers]);

  const loadUserData = async () => {
    try { 
        const savedEmail = await AsyncStorage.getItem("userEmail"); 
        if (savedEmail && !email) setEmail(savedEmail); 

        const idStr = await AsyncStorage.getItem('userId');
        if (idStr) {
            console.log("🆔 Usuario detectado:", idStr);
            setCurrentUserId(Number(idStr));
        } else {
            console.log("⚠️ No hay usuario logueado, se usará ID 0");
            setCurrentUserId(0);
        }
    } catch (e) {}
  };

  const handleUpdatePassenger = (index: number, field: keyof PassengerDto, value: any) => {
    const newList = [...passengersList];
    newList[index] = { ...newList[index], [field]: value };
    setPassengersList(newList);
  };

  const validateForm = () => {
    if (!email.includes("@")) { Alert.alert("Error", "Correo inválido."); return false; }
    if (phoneNumber.length < 7) { Alert.alert("Error", "Teléfono inválido."); return false; }
    for (let i = 0; i < passengersList.length; i++) {
      const p = passengersList[i];
      if (!p.firstName || !p.lastName || !p.documentNumber || !p.dateOfBirth || !p.documentExpiryDate) {
        Alert.alert("Faltan Datos", `Revisa al Pasajero ${i + 1}.`); return false;
      }
    }
    return true;
  };

  const handleContinue = async () => {
    if (!validateForm()) return;
    setContactInfo(email, `${phoneCode} ${phoneNumber}`);
    setPassengersDetails(passengersList);
    showLoading();
    
    try {
      const apiRequest = mapBookingToApiRequest(
          bookingState, 
          passengersList, 
          email, 
          currentUserId 
      );

      const response: any = await bookingService.createReservation(apiRequest);
      const finalId = response.data?.id || response.reservationId || response.data?.reservationId;
      
      if (finalId) {
        setReservationId(finalId.toString());
        
        // Disparar Notificación de Reserva Confirmada
        const resCode = response.data?.reservationCode || finalId.toString();
        await sendBookingNotification(resCode);

        navigation.navigate('BookingPayment', { 
            reservationCode: response.data?.reservationCode, 
            reservationId: finalId, 
            totalAmount: apiRequest.TotalAmount 
        });
      } else {
        navigation.navigate('Home'); 
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert("Error", "No se pudo crear la reserva.");
    } finally { 
        hideLoading(); 
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.card} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Información de Pasajeros</Text>
            <Text style={styles.headerSub}>Viajeros: {totalPassengers}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={{ width: width > maxContentWidth ? maxContentWidth : '100%', alignSelf: 'center' }}>
            {/* Tarjeta de Contacto */}
          <View style={styles.contactCard}>
            <Text style={styles.cardTitle}>
                <Ionicons name="call" size={18} /> Contacto de Emergencia
            </Text>
            
            {/* Input Correo Estilizado */}
            <View style={styles.inputSpacing}>
                <View style={styles.inputContainer}>
                    <Text style={styles.innerLabel}>Correo Electrónico</Text>
                    <TextInput 
                        style={styles.innerInput} 
                        value={email} 
                        onChangeText={(t) => { Haptics.selectionAsync(); setEmail(t); }} 
                        keyboardType="email-address" 
                        autoCapitalize="none" 
                        placeholder="ejemplo@correo.com" 
                        placeholderTextColor={colors.textSecondary} 
                    />
                </View>
            </View>

            {/* Fila Código + Teléfono (Alineación Perfecta) */}
            <View style={styles.row}>
                <View style={{ width: 130 }}>
                    <CustomInputSelect 
                        label="Código" 
                        value={phoneCode} 
                        onChange={setPhoneCode} 
                        options={PHONE_CODES} 
                    />
                </View>
                
                <View style={{ flex: 1 }}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.innerLabel}>Teléfono Móvil</Text>
                        <TextInput 
                            style={styles.innerInput} 
                            value={phoneNumber} 
                            onChangeText={(t) => { Haptics.selectionAsync(); setPhoneNumber(t.replace(/[^0-9]/g, '')); }} 
                            keyboardType="phone-pad" 
                            placeholder="0991234567" 
                            placeholderTextColor={colors.textSecondary} 
                        />
                    </View>
                </View>
            </View>
          </View>

          {/* Lista de Pasajeros */}
          {passengersList.map((passenger, index) => (
            <PassengerForm 
                key={passenger.id} 
                index={index} 
                passengerData={passenger} 
                onUpdate={(f, v) => handleUpdatePassenger(index, f, v)} 
            />
          ))}
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 15) + 5 }]}>
          <View style={styles.priceRow}>
              <View>
                  <Text style={styles.totalLabel}>Total a Pagar</Text>
                  <Text style={styles.totalSubLabel}>Incluye vuelo y asientos</Text>
              </View>
              <Text style={styles.totalPrice}>${calculateTotalPrice()}</Text>
          </View>
          <TouchableOpacity style={styles.nextBtn} onPress={handleContinue}>
            <Text style={styles.nextBtnText}>CONFIRMAR Y RESERVAR</Text>
            <Ionicons name="checkmark-circle" size={20} color={colors.background} />
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : "#F1F5F9", justifyContent: "center", alignItems: "center", marginRight: 15 },
  headerTitle: { fontSize: 18, fontWeight: "900", color: colors.text },
  headerSub: { color: colors.textSecondary, fontWeight: "600", fontSize: 12 },
  
  scrollContent: { padding: 20, paddingBottom: 40 },
  
  // Contact Card
  contactCard: { 
      backgroundColor: isDark ? addOpacity(colors.primary, 0.1) : addOpacity(colors.primary, 0.05), borderRadius: 24, padding: 24, marginBottom: 25, 
      borderWidth: 1, borderColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.2) 
  },
  cardTitle: { fontSize: 14, fontWeight: "800", color: colors.primary, marginBottom: 15, textTransform: 'uppercase', letterSpacing: 0.5 },
  
  // Layout Styles
  inputSpacing: { marginBottom: 15 },
  row: { flexDirection: 'row', gap: 12 },

  // 🔥 ESTILO UNIFICADO INPUTS (InputContainer)
  inputContainer: {
    backgroundColor: colors.card, 
    borderRadius: 16, 
    borderWidth: 1, borderColor: colors.border,
    height: 60, 
    paddingHorizontal: 15, 
    justifyContent: 'center'
  },
  innerLabel: { fontSize: 10, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 2 },
  innerInput: { fontSize: 15, fontWeight: '600', color: colors.text, padding: 0, height: 24 },

  // Footer Styles
  footer: { 
      padding: 20, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  totalLabel: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  totalSubLabel: { fontSize: 11, color: colors.textSecondary },
  totalPrice: { fontSize: 24, fontWeight: '900', color: colors.text },
  nextBtn: { 
      backgroundColor: colors.text, paddingVertical: 16, borderRadius: 16, 
      flexDirection: 'row', alignItems: "center", justifyContent: 'center', gap: 10 
  },
  nextBtnText: { color: colors.background, fontWeight: "800", fontSize: 16 },
});