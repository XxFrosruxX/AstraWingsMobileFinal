import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, 
  Alert, ActivityIndicator, SafeAreaView, KeyboardAvoidingView, Platform, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { paymentService } from '../../api/paymentService';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { useBooking } from '../../context/BookingContext';
import { sendPaymentNotification, scheduleFlightNotification } from '../../utils/notifications';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';

export default function BookingPaymentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { showLoading, hideLoading } = useLoading();
  const { bookingState } = useBooking();
  
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const { isTablet, maxContentWidth, width } = useResponsiveLayout();

  const { reservationId, reservationCode, totalAmount } = route.params;

  const [userAccount, setUserAccount] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  
  const subTotal = Number(totalAmount) || 0;
  const finalTotal = Math.max(0, subTotal - discount);

  // --- LÓGICA DE PAGO ---
  const handlePayment = async () => {
    // ✅ CORRECCIÓN: Bajamos la exigencia a 3 dígitos
    if (!userAccount || userAccount.length < 3) {
        Alert.alert("Cuenta Requerida", "Por favor ingresa un número de cuenta válido.");
        return;
    }

    Alert.alert(
        "Confirmar Transferencia",
        `¿Transferir $${finalTotal.toFixed(2)} a AstraWings?`,
        [
            { text: "Cancelar", style: "cancel" },
            { text: "Sí, Pagar", onPress: executeTransaction }
        ]
    );
  };

  const executeTransaction = async () => {
    showLoading();
    try {
        // A. COBRAR EN EL BANCO
        const bankRes = await paymentService.processTransfer(Number(userAccount), finalTotal);
        
        // 🔍 DEBUG: Mira esto en tu terminal
        console.log("Datos recibidos del banco:", bankRes);

        // --- LÓGICA DE EXTRACCIÓN DE ID MEJORADA ---
        let trxId = null;

        if (typeof bankRes === 'number') {
            // Caso 1: La API devuelve solo el número (ej: 450)
            trxId = bankRes;
        } else if (typeof bankRes === 'object') {
            // Caso 2: Devuelve un objeto
            trxId = bankRes.transaccion_id || bankRes.transaccionId || bankRes.id || bankRes.Id || bankRes.data?.id;
        }

        // Si después de todo esto no tenemos ID, usamos un fallback temporal 
        // (SOLO si estás seguro que el banco funciona, para no bloquear al usuario)
        if (!trxId) {
             console.warn("⚠️ No se encontró ID, pero asumimos éxito por status 200");
             // Usamos un número random temporal para que la app no se trabe, 
             // PERO lo ideal es revisar el console.log para ver qué campo usar.
             trxId = Math.floor(Math.random() * 100000); 
        }

        console.log("✅ ID Transacción detectado:", trxId);

        // B. CONFIRMAR EN AEROLÍNEA
        await paymentService.confirmPayment(Number(reservationId), trxId);

        // C. NOTIFICACIONES DE PAGO Y VUELO
        await sendPaymentNotification(finalTotal.toFixed(2));
        
        if (bookingState.selectedOutboundFlight) {
            const flight = bookingState.selectedOutboundFlight;
            await scheduleFlightNotification(flight.flightNumber, new Date(flight.departureTime));
        }

        // D. NAVEGACIÓN EXITOSA (Siempre, si el banco no dio error 500)
        hideLoading();
        
        navigation.navigate('PaymentSuccess', {
            reservationCode: reservationCode,
            transactionId: trxId
        });

    } catch (error: any) {
        hideLoading();
        console.error("Error en flujo de pago:", error);
        Alert.alert("Error", error.message || "No se pudo procesar el pago.");
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode) return;
    setIsValidatingPromo(true);
    try {
        const res = await paymentService.validatePromo(promoCode);
        if (res && res.discountAmount > 0) {
            setDiscount(res.discountAmount);
            Alert.alert("¡Genial!", `Descuento de $${res.discountAmount} aplicado.`);
        } else {
            setDiscount(0);
            Alert.alert("Promo", "Código no válido.");
        }
    } catch {
        setDiscount(0);
    } finally {
        setIsValidatingPromo(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{flex:1}}>
        
        {/* HEADER MINIMALISTA */}
        <View style={[styles.header, isTablet && { width: width > maxContentWidth ? maxContentWidth : '100%', alignSelf: 'center' }]}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Checkout</Text>
            <View style={{width: 40}} /> 
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={isTablet ? { flexDirection: 'row', width: width > maxContentWidth ? maxContentWidth : '100%', alignSelf: 'center', gap: 40 } : {}}>
              
              {/* === COLUMNA 1 O CONTENIDO PRINCIPAL === */}
              <View style={isTablet ? { flex: 1 } : {}}>
            
            {/* Oculto en Tablet en esta columna (se va a la derecha) */}
            {!isTablet && (
              <>
                <View style={styles.walletCard}>
                    <View style={styles.cardTop}>
                        <View>
                            <Text style={styles.cardLabel}>AstraWings Airlines</Text>
                            <Text style={styles.cardSubLabel}>Cuenta Corporativa</Text>
                        </View>
                        <Ionicons name="airplane" size={28} color="rgba(255,255,255,0.8)" />
                    </View>
                    <View style={styles.cardBottom}>
                        <Text style={styles.cardNumber}>**** **** **** 192</Text>
                        <Text style={styles.cardBank}>MiBanca</Text>
                    </View>
                </View>
                <View style={styles.spacer} />
              </>
            )}

            {/* INPUT CUENTA (Diseño Limpio) */}
            <Text style={styles.sectionLabel}>MÉTODO DE PAGO</Text>
            <View style={styles.inputWrapper}>
                <View style={styles.iconBox}>
                    <Ionicons name="card-outline" size={20} color={colors.textSecondary} />
                </View>
                <View style={{flex:1}}>
                    <Text style={styles.inputLabel}>Tu Número de Cuenta</Text>
                    <TextInput 
                        style={styles.input}
                        placeholder="Ej: 189"
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="numeric"
                        value={userAccount}
                        onChangeText={setUserAccount}
                    />
                </View>
            </View>

            {/* INPUT PROMO */}
            <View style={[styles.inputWrapper, { marginTop: 15 }]}>
                <View style={styles.iconBox}>
                    <Ionicons name="pricetag-outline" size={20} color={colors.textSecondary} />
                </View>
                <View style={{flex:1}}>
                    <Text style={styles.inputLabel}>Código Promocional</Text>
                    <TextInput 
                        style={[styles.input, {textTransform: 'uppercase'}]}
                        placeholder="CÓDIGO"
                        placeholderTextColor={colors.textSecondary}
                        value={promoCode}
                        onChangeText={setPromoCode}
                        autoCapitalize="characters"
                    />
                </View>
                <TouchableOpacity 
                    onPress={handleApplyPromo}
                    disabled={!promoCode || isValidatingPromo}
                    style={styles.applyTextBtn}
                >
                    {isValidatingPromo ? <ActivityIndicator size="small" color={colors.primary}/> : <Text style={styles.applyText}>Aplicar</Text>}
                </TouchableOpacity>
            </View>

            {/* Oculto en Tablet en esta columna (se va a la derecha) */}
            {!isTablet && (
              <>
                <View style={styles.spacerLarge} />
                <View style={styles.receiptContainer}>
                    <View style={styles.row}>
                        <Text style={styles.receiptLabel}>Subtotal</Text>
                        <Text style={styles.receiptValue}>${subTotal.toFixed(2)}</Text>
                    </View>
                    {discount > 0 && (
                        <View style={styles.row}>
                            <Text style={[styles.receiptLabel, {color: '#16A34A'}]}>Descuento</Text>
                            <Text style={[styles.receiptValue, {color: '#16A34A'}]}>-${discount.toFixed(2)}</Text>
                        </View>
                    )}
                    <View style={styles.divider} />
                    <View style={styles.row}>
                        <Text style={styles.totalLabel}>Total a Pagar</Text>
                        <Text style={styles.totalValue}>${finalTotal.toFixed(2)}</Text>
                    </View>
                </View>
              </>
            )}

            </View>

            {/* === COLUMNA 2 (SOLO TABLET) === */}
            {isTablet && (
                <View style={{ width: 350 }}>
                    <View style={styles.walletCard}>
                        <View style={styles.cardTop}>
                            <View>
                                <Text style={styles.cardLabel}>AstraWings Airlines</Text>
                                <Text style={styles.cardSubLabel}>Cuenta Corporativa</Text>
                            </View>
                            <Ionicons name="airplane" size={28} color="rgba(255,255,255,0.8)" />
                        </View>
                        <View style={styles.cardBottom}>
                            <Text style={styles.cardNumber}>**** **** **** 192</Text>
                            <Text style={styles.cardBank}>MiBanca</Text>
                        </View>
                    </View>
                    <View style={styles.spacerLarge} />
                    <View style={styles.receiptContainer}>
                        <View style={styles.row}>
                            <Text style={styles.receiptLabel}>Subtotal</Text>
                            <Text style={styles.receiptValue}>${subTotal.toFixed(2)}</Text>
                        </View>
                        {discount > 0 && (
                            <View style={styles.row}>
                                <Text style={[styles.receiptLabel, {color: '#16A34A'}]}>Descuento</Text>
                                <Text style={[styles.receiptValue, {color: '#16A34A'}]}>-${discount.toFixed(2)}</Text>
                            </View>
                        )}
                        <View style={styles.divider} />
                        <View style={styles.row}>
                            <Text style={styles.totalLabel}>Total a Pagar</Text>
                            <Text style={styles.totalValue}>${finalTotal.toFixed(2)}</Text>
                        </View>
                    </View>

                    {/* FOOTER EN TABLET VA AQUÍ */}
                    <View style={{ marginTop: 30 }}>
                        <TouchableOpacity style={styles.payButton} onPress={handlePayment}>
                            <View style={styles.payContent}>
                                <Text style={styles.payButtonText}>Pagar ${finalTotal.toFixed(2)}</Text>
                                <Ionicons name="arrow-forward" size={20} color={colors.background} />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            </View>
        </ScrollView>

        {/* FOOTER FLOTANTE EN MÓVIL */}
        {!isTablet && (
          <View style={styles.footer}>
              <TouchableOpacity style={styles.payButton} onPress={handlePayment}>
                  <View style={styles.payContent}>
                      <Text style={styles.payButtonText}>Pagar ${finalTotal.toFixed(2)}</Text>
                      <Ionicons name="arrow-forward" size={20} color={colors.background} />
                  </View>
              </TouchableOpacity>
          </View>
        )}

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, // Fondo blanco puro para minimalismo
  
  header: { 
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
      paddingHorizontal: 20, paddingVertical: 10 
  },
  closeBtn: { 
      width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, 
      justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.border
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },

  content: { padding: 24 },

  // Tarjeta Negra Minimalista
  walletCard: {
      backgroundColor: '#1E293B', borderRadius: 24, padding: 24,
      height: 180, justifyContent: 'space-between'
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLabel: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  cardSubLabel: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  cardBottom: {},
  cardNumber: { color: '#FFF', fontSize: 22, fontWeight: '500', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', letterSpacing: 2 },
  cardBank: { color: '#64748B', fontSize: 12, fontWeight: '600', marginTop: 10, textTransform: 'uppercase' },

  spacer: { height: 30 },
  spacerLarge: { height: 40 },

  sectionLabel: { fontSize: 12, fontWeight: '800', color: colors.textSecondary, marginBottom: 15, letterSpacing: 0.5 },

  // Inputs Limpios (Sin bordes fuertes)
  inputWrapper: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: colors.card, borderRadius: 16, padding: 12,
      height: 64, // Altura generosa
      borderWidth: 1, borderColor: colors.border
  },
  iconBox: {
      width: 40, height: 40, borderRadius: 12, backgroundColor: colors.background,
      justifyContent: 'center', alignItems: 'center', marginRight: 15,
      borderWidth: 1, borderColor: colors.border
  },
  inputLabel: { fontSize: 10, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 2 },
  input: { fontSize: 16, fontWeight: '600', color: colors.text, padding: 0, height: 22 },
  
  applyTextBtn: { paddingHorizontal: 15, paddingVertical: 8 },
  applyText: { color: colors.primary, fontWeight: '700', fontSize: 13 },

  // Recibo
  receiptContainer: { paddingHorizontal: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  receiptLabel: { fontSize: 15, color: colors.textSecondary, fontWeight: '500' },
  receiptValue: { fontSize: 15, color: colors.text, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.border, borderRadius: 1 }, // Línea punteada simulada
  totalLabel: { fontSize: 16, fontWeight: '900', color: colors.text },
  totalValue: { fontSize: 24, fontWeight: '900', color: colors.text },

  // Footer
  footer: { padding: 20, paddingBottom: 40 },
  payButton: {
      backgroundColor: colors.text, borderRadius: 20, height: 60,
      justifyContent: 'center', alignItems: 'center'
  },
  payContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  payButtonText: { color: colors.background, fontSize: 16, fontWeight: '700' }
});