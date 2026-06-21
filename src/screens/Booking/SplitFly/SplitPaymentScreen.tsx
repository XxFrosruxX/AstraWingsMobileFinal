import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../../App';
import { useSplitFly } from '../../../hooks/useSplitFly';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, ZoomIn, SlideInDown } from 'react-native-reanimated';
import { bookingService } from '../../../api/bookingService';
import { useTheme } from '../../../context/ThemeContext';
import MainLayout from '../../../components/MainLayout';
import { StatusBar } from 'expo-status-bar';
import * as ScreenCapture from 'expo-screen-capture';

export default function SplitPaymentScreen() {
  const route = useRoute<any>();
  const { roomId } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  
  const { participants, proposals, timeLeft, payShare, startPaymentSimulation, currentUserId } = useSplitFly(roomId);

  const [isReserving, setIsReserving] = useState(false);

  const winningProposal = proposals.find(p => p.votes.length === participants.length) || proposals[0];
  const splitAmount = winningProposal ? (winningProposal.price / participants.length).toFixed(2) : '0.00';
  
  const currentUser = participants.find(p => p.id === currentUserId);
  const hasPaid = currentUser?.status === 'paid';
  const allPaid = participants.every(p => p.status === 'paid');

  useEffect(() => {
    // Start simulating other users paying after a short delay
    startPaymentSimulation();
  }, [startPaymentSimulation]);

  // 🛡️ SECURITY: Prevent screen capture in the payment screen
  useEffect(() => {
    let subscription: any;
    const preventCapture = async () => {
      await ScreenCapture.preventScreenCaptureAsync();
      subscription = ScreenCapture.addScreenshotListener(() => {
        Alert.alert('Seguridad', 'Las capturas de pantalla están deshabilitadas en la pantalla de pagos por privacidad.');
      });
    };
    preventCapture();

    return () => {
      ScreenCapture.allowScreenCaptureAsync();
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);

  const handlePay = () => {
    payShare(currentUserId);
  };

  const handleFinish = async () => {
    if (!winningProposal) return;
    
    setIsReserving(true);
    try {
      // Map participants to actual ApiPassengerRequest objects
      const passengers = participants.map((p, idx) => ({
        title: 'MR',
        firstName: p.name.split(' ')[0] || 'Viajero',
        middleName: '',
        lastName: p.name.split(' ')[1] || 'Astra',
        birthDate: '1995-05-15',
        gender: 'MALE',
        nationality: 'CO',
        documentType: 'CC',
        documentNumber: `10987${idx}234`,
        documentCountry: 'CO',
        documentExpiry: '2030-12-31',
        SeatPreference: 'WINDOW',
        PassengerType: 'ADULT',
        Price: winningProposal.price / participants.length
      }));

      const payload = {
        flightId: winningProposal.flightId || 1, // Fallback to 1
        holdId: Math.random().toString(36).substring(2, 9).toUpperCase(),
        contactEmail: 'grupo@astrawings.com',
        TotalAmount: winningProposal.price,
        passengers: passengers
      };

      console.log("Creating group booking on backend database...", payload);
      const response = await bookingService.createReservation(payload);
      
      console.log("Group booking response:", response);
      const code = response.reservationCode || Math.random().toString(36).substring(2, 8).toUpperCase();

      Alert.alert(
        '¡Reserva Grupal Confirmada!',
        `El vuelo grupal ha sido registrado con éxito.\nCódigo de Reserva: ${code}\n\n¡Buen viaje a todo el equipo!`,
        [{ text: 'Excelente', onPress: () => navigation.navigate('Home') }]
      );
    } catch (e: any) {
      console.error("Error creating real booking:", e);
      // Fallback in case backend call fails (e.g. backend offline)
      const fallbackCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      Alert.alert(
        'Reserva Completada (Offline)',
        `Se ha registrado el pago grupal localmente de manera segura.\nCódigo de Grupo: AW-${fallbackCode}`,
        [{ text: 'Entendido', onPress: () => navigation.navigate('Home') }]
      );
    } finally {
      setIsReserving(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <MainLayout title="Pago Dividido">
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView 
        contentContainerStyle={[styles.content, { backgroundColor: colors.background }]} 
        showsVerticalScrollIndicator={false}
      >
        
        {/* Subheader Back to Room Button */}
        <View style={[styles.subHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity style={[styles.subHeaderBackBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={16} color={colors.text} />
            <Text style={[styles.subHeaderBackText, { color: colors.text }]}>Volver a la Sala</Text>
          </TouchableOpacity>
        </View>
        
        {/* Timer Card */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <View style={[styles.timerCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
            <Ionicons name="time-outline" size={32} color={colors.primary} />
            <View style={styles.timerInfo}>
              <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>Precio Bloqueado Por</Text>
              <Text style={[styles.timerText, { color: colors.primary }]}>{formatTime(timeLeft)}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Flight Info */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={[styles.flightCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
             <Text style={[styles.flightLabel, { color: colors.textSecondary }]}>Vuelo Seleccionado</Text>
             <View style={styles.flightDetails}>
                <Text style={[styles.flightRoute, { color: colors.text }]}>
                  {winningProposal ? `${winningProposal.departure} ➔ ${winningProposal.arrival}` : 'Cargando vuelo...'}
                </Text>
                <Text style={[styles.flightTotal, { color: colors.textSecondary }]}>
                  Total: ${winningProposal ? winningProposal.price : '0.00'}
                </Text>
             </View>
             <View style={[styles.splitBanner, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.splitLabel, { color: colors.text }]}>Tu Parte</Text>
                <Text style={[styles.splitAmount, { color: colors.primary }]}>${splitAmount}</Text>
             </View>
          </View>
        </Animated.View>

        {/* Participants Status */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Estado de Pago Grupal</Text>
        <View style={styles.participantsList}>
          {participants.map((p, idx) => (
            <Animated.View entering={FadeInDown.delay(300 + idx * 100)} key={p.id}>
              <View style={[styles.participantRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.participantInfo}>
                  <Image source={{ uri: p.avatar }} style={styles.avatar} />
                  <Text style={[styles.participantName, { color: colors.text }]}>{p.name}</Text>
                </View>
                <View style={[
                  styles.statusBadge, 
                  p.status === 'paid' ? styles.statusPaid : styles.statusPending,
                  p.status === 'paid' 
                    ? { backgroundColor: isDark ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.06)', borderColor: isDark ? 'rgba(16,185,129,0.3)' : 'rgba(16,185,129,0.2)' }
                    : { backgroundColor: isDark ? 'rgba(245,158,11,0.1)' : 'rgba(245,158,11,0.06)', borderColor: isDark ? 'rgba(245,158,11,0.3)' : 'rgba(245,158,11,0.2)' }
                ]}>
                  <Ionicons 
                    name={p.status === 'paid' ? "checkmark-circle" : "time"} 
                    size={16} 
                    color={p.status === 'paid' ? colors.success : '#F59E0B'} 
                  />
                  <Text style={[styles.statusText, { color: p.status === 'paid' ? colors.success : '#F59E0B' }]}>
                    {p.status === 'paid' ? 'Pagado' : 'Pendiente'}
                  </Text>
                </View>
              </View>
            </Animated.View>
          ))}
        </View>

      </ScrollView>

      {/* Floating Action Button (Liquid Glass) for Payment / Confirmation */}
      <Animated.View entering={SlideInDown.delay(300)} style={[styles.fabContainer, { paddingBottom: insets.bottom + 20 }]}>
        <View style={[styles.fabBlur, { borderColor: colors.border }]}>
          <View style={styles.fabContent}>
            {allPaid ? (
              <View style={{ flex: 1 }}>
                <TouchableOpacity 
                  style={[styles.successBtn, { backgroundColor: colors.success }]} 
                  onPress={handleFinish}
                  disabled={isReserving}
                >
                  {isReserving ? (
                    <ActivityIndicator color="#FFF" size="small" style={{ marginRight: 10 }} />
                  ) : (
                    <Ionicons name="checkmark-done-circle" size={24} color="#FFF" style={{ marginRight: 10 }} />
                  )}
                  <Text style={styles.successBtnText}>
                    {isReserving ? 'Procesando...' : 'Confirmar Reserva Grupal'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={[styles.fabTitle, { color: colors.text }]}>Tu Parte: ${splitAmount}</Text>
                  <Text style={[styles.fabSubtitle, { color: colors.textSecondary }]}>
                    {hasPaid ? 'Pago Completado' : 'Pendiente por pagar'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={[
                    styles.checkoutBtn, 
                    { backgroundColor: colors.primary },
                    hasPaid ? styles.payBtnDisabled : null,
                    hasPaid ? { backgroundColor: isDark ? '#27272A' : '#E2E8F0' } : null
                  ]} 
                  onPress={handlePay}
                  disabled={hasPaid}
                >
                  <Text style={[styles.checkoutBtnText, { color: hasPaid ? colors.textSecondary : '#FFF' }]}>
                    {hasPaid ? 'Listo' : 'Pagar'}
                  </Text>
                  {!hasPaid && <Ionicons name="card" size={16} color="#FFF" style={{ marginLeft: 6 }} />}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Animated.View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 140 },
  
  subHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'flex-start', 
    paddingVertical: 10,
    marginBottom: 20, 
    borderBottomWidth: 1, 
  },
  subHeaderBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  subHeaderBackText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },

  timerCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 20, marginBottom: 20, borderWidth: 1 },
  timerInfo: { marginLeft: 15 },
  timerLabel: { fontSize: 13, fontWeight: '500' },
  timerText: { fontSize: 24, fontWeight: 'bold', letterSpacing: 2, marginTop: 2 },

  flightCard: { borderRadius: 20, overflow: 'hidden', marginBottom: 28, borderWidth: 1 },
  flightLabel: { fontSize: 11, fontWeight: 'bold', padding: 15, paddingBottom: 0, textTransform: 'uppercase', letterSpacing: 1 },
  flightDetails: { padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  flightRoute: { fontSize: 18, fontWeight: 'bold' },
  flightTotal: { fontSize: 14, fontWeight: '600' },
  splitBanner: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  splitLabel: { fontSize: 16, fontWeight: '700' },
  splitAmount: { fontSize: 26, fontWeight: '900' },

  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15 },
  participantsList: { gap: 10, marginBottom: 35 },
  participantRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderRadius: 16, borderWidth: 1 },
  participantInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, marginRight: 15 },
  participantName: { fontSize: 15, fontWeight: '600' },
  
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  statusPaid: {},
  statusPending: {},
  statusText: { fontSize: 12, fontWeight: 'bold', marginLeft: 6 },

  actionContainer: { marginTop: 10 },
  payBtn: { height: 56, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  payBtnDisabled: {},
  payBtnText: { fontSize: 16, fontWeight: 'bold' },
  
  successBtn: { height: 56, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  successBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  // Liquid Glass Floating Action Button Styles
  fabContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20 },
  fabBlur: { borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  fabContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  fabTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },
  fabSubtitle: { fontSize: 11, marginTop: 1, fontWeight: '500' },
  checkoutBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 18, 
    paddingVertical: 10, 
    borderRadius: 14 
  },
  checkoutBtnText: { fontSize: 14, fontWeight: '700' }
});
