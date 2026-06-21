import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  Modal, StatusBar, ScrollView, Alert, RefreshControl 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import QRCode from 'react-native-qrcode-svg'; 
import { useNavigation, useFocusEffect } from '@react-navigation/native';

import { reservationService } from '../../api/reservationService';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';
import { sendBoardingPassNotification } from '../../utils/notifications';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useTranslation } from 'react-i18next';
import MainLayout from '../../components/MainLayout';

export default function MyTripsScreen() {
  const navigation = useNavigation();
  const { showLoading, hideLoading } = useLoading();
  
  const { colors, isDark, textSizeMultiplier } = useTheme();
  const styles = getStyles(colors, isDark, textSizeMultiplier);
  const { isTablet, numColumns, maxContentWidth, width } = useResponsiveLayout();
  const { t } = useTranslation();

  const [reservations, setReservations] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedRes, setSelectedRes] = useState<any>(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showBoarding, setShowBoarding] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    let userIdStr = await AsyncStorage.getItem("userId");
    
    // Fallback: Si no hay ID directo, intentar sacarlo del objeto userData
    if (!userIdStr) {
        const userDataStr = await AsyncStorage.getItem("userData");
        if (userDataStr) {
            const userData = JSON.parse(userDataStr);
            userIdStr = (userData.id || userData.userId || 0).toString();
        }
    }

    if (!userIdStr || userIdStr === "0") {
        console.warn("No se encontró usuario. Recarga la app.");
        return; 
    }

    if (!refreshing) showLoading();
    
    try {
      const data = await reservationService.getUserReservations(Number(userIdStr));
      // Validación: Asegurar que data sea un array antes de usarlo
      if (Array.isArray(data)) {
          setReservations(data.reverse());
      } else {
          setReservations([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      hideLoading();
      setRefreshing(false);
    }
  };

  const handleCancel = (reservation: any) => {
      Alert.alert(t('myTrips.cancelConfirmTitle'), t('myTrips.cancelConfirmMsg'), [
          { text: t('myTrips.no'), style: "cancel" },
          { 
              text: t('myTrips.yesCancel'), 
              style: 'destructive',
              onPress: async () => {
                  showLoading();
                  try {
                      // Usamos safe navigation operator por si acaso
                      const uid = reservation?.reservationCode || reservation?.id;
                      await reservationService.cancelReservation(uid);
                      Alert.alert(t('myTrips.cancelled'), t('myTrips.resCancelled'));
                      loadData(); 
                  } catch (e) {
                      Alert.alert(t('myTrips.error'), t('myTrips.cancelError'));
                  } finally {
                      hideLoading();
                  }
              }
          }
      ]);
  };

  const renderCard = ({ item }: { item: any }) => {
    // 🛡️ LÓGICA DEFENSIVA: Evita errores si item viene vacío
    if (!item) return null;

    const isPaid = item.status === 'Confirmed' || item.status === 'Paid' || item.status === 1;
    const rawDate = item.reservationDate || item.travelDate || item.createdAt;
    const resDate = rawDate ? new Date(rawDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Fecha N/A';
    const total = item.totalAmount ? Number(item.totalAmount).toFixed(2) : '0.00';
    
    // Si la API no devuelve origen/destino, usamos unos por defecto por estética visual
    const origin = item.origin || 'UIO';
    const destination = item.destination || 'JFK';

    return (
      <View style={[styles.ticketCard, isTablet && { flex: 1, marginHorizontal: 10, maxWidth: maxContentWidth / numColumns - 40 }]}>
        {/* --- Top Section: Flight Route & Status --- */}
        <View style={styles.ticketTop}>
          <View style={styles.ticketHeaderRow}>
            <View style={styles.airlineInfo}>
               <Ionicons name="airplane" size={16} color={colors.primary} />
               <Text style={styles.airlineName}>AstraWings</Text>
            </View>
            <View style={[styles.statusBadge, isPaid ? styles.statusPaid : styles.statusPending]}>
                <Text style={[styles.statusText, isPaid ? styles.textPaid : styles.textPending]}>
                    {isPaid ? t('myTrips.confirmed') : t('myTrips.pending')}
                </Text>
            </View>
          </View>

          <View style={styles.routeRow}>
             <View style={styles.routeCity}>
                <Text style={styles.cityCode}>{origin}</Text>
             </View>
             
             <View style={styles.flightDuration}>
                <View style={styles.airplaneLine}>
                   <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                   <View style={[styles.dashedLine, { borderColor: colors.border }]} />
                   <Ionicons name="airplane" size={20} color={colors.primary} style={styles.airplaneIcon} />
                   <View style={[styles.dashedLine, { borderColor: colors.border }]} />
                   <View style={[styles.dot, { backgroundColor: colors.border }]} />
                </View>
                <Text style={styles.durationText}>{t('myTrips.direct')}</Text>
             </View>

             <View style={styles.routeCity}>
                <Text style={styles.cityCode}>{destination}</Text>
             </View>
          </View>
        </View>

        {/* --- Divider --- */}
        <View style={styles.dividerContainer}>
           <View style={[styles.notch, styles.notchLeft, { backgroundColor: colors.background }]} />
           <View style={[styles.dividerDashed, { borderColor: colors.border }]} />
           <View style={[styles.notch, styles.notchRight, { backgroundColor: colors.background }]} />
        </View>

        {/* --- Bottom Section: Details & Actions --- */}
        <View style={styles.ticketBottom}>
          <View style={styles.infoRow}>
            <View style={styles.infoCol}>
               <Text style={styles.infoLabel}>{t('myTrips.date')}</Text>
               <Text style={styles.infoValue}>{resDate}</Text>
            </View>
            <View style={styles.infoColCenter}>
               <Text style={styles.infoLabel}>{t('myTrips.reservation')}</Text>
               <Text style={styles.infoValue}>{item.reservationCode || `#${item.id}`}</Text>
            </View>
            <View style={styles.infoColRight}>
               <Text style={styles.infoLabel}>{t('myTrips.total')}</Text>
               <Text style={styles.infoValue}>${total}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity 
                style={styles.btnBlueLight} 
                onPress={() => { setSelectedRes(item); setShowInvoice(true); }}
            >
                <Ionicons name="document-text" size={18} color={colors.primary} />
                <Text style={styles.btnBlueText}>{t('myTrips.invoice')}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.btnDark}
                disabled={!isPaid} 
                onPress={async () => { 
                    setSelectedRes(item); 
                    setShowBoarding(true); 
                    await sendBoardingPassNotification(item.reservationCode || "Vuelo", "Pasajero Principal");
                }}
            >
                <Ionicons name="qr-code" size={18} color={isPaid ? colors.background : colors.textSecondary} />
                <Text style={[styles.btnDarkText, !isPaid && {color:colors.textSecondary}]}>{t('myTrips.boarding')}</Text>
            </TouchableOpacity>
          </View>

          {!isPaid && (
              <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item)}>
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text style={styles.cancelText}>{t('myTrips.cancelRes')}</Text>
              </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <MainLayout title={t('myTrips.title')}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('myTrips.title')}</Text>
        <TouchableOpacity onPress={() => { setRefreshing(true); loadData(); }} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1, width: width > maxContentWidth ? maxContentWidth : '100%', alignSelf: 'center' }}>
        <FlatList
          key={numColumns}
          numColumns={numColumns}
          data={reservations}
          keyExtractor={(item, index) => item?.id ? item.id.toString() : index.toString()}
          renderItem={renderCard}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={isTablet ? { justifyContent: 'space-between' } : undefined}
          refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={colors.primary} />
          }
        ListEmptyComponent={
            <View style={styles.emptyState}>
                <Ionicons name="airplane-outline" size={48} color={colors.border} />
                <Text style={styles.emptyText}>{t('myTrips.noActiveReservations')}</Text>
            </View>
          }
        />
      </View>

      {/* --- MODAL 1: FACTURA PREMIUM --- */}
      <Modal visible={showInvoice} animationType="slide" presentationStyle="pageSheet">
         <View style={[styles.modalContent, { backgroundColor: isDark ? '#0f172a' : '#f8fafc' }]}>
            <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('myTrips.invoice')} #{selectedRes?.id || '---'}</Text>
                <TouchableOpacity onPress={() => setShowInvoice(false)} style={styles.closeCircle}>
                    <Ionicons name="close" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <View style={styles.receiptContainer}>
                  {/* Top jagged edge */}
                  <View style={styles.receiptEdgeTop} />
                  
                  <View style={styles.receiptBody}>
                      <View style={{ alignItems: 'center', marginBottom: 20 }}>
                          <Ionicons name="airplane" size={32} color={colors.primary} />
                          <Text style={styles.receiptBrand}>ASTRAWINGS</Text>
                          <Text style={styles.receiptAddress}>Receipt of Purchase</Text>
                      </View>
                      
                      <View style={styles.lineDashed} />
                      
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptLabel}>Transaction Date</Text>
                          <Text style={styles.receiptValue}>
                             {(selectedRes?.reservationDate || selectedRes?.createdAt) 
                                ? new Date(selectedRes.reservationDate || selectedRes.createdAt).toLocaleDateString() 
                                : new Date().toLocaleDateString()}
                          </Text>
                      </View>
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptLabel}>{t('myTrips.resCode')}</Text>
                          <Text style={styles.receiptValue}>{selectedRes?.reservationCode || 'N/A'}</Text>
                      </View>
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptLabel}>Status</Text>
                          <Text style={[styles.receiptValue, { color: colors.success }]}>PAID</Text>
                      </View>
                      
                      <View style={styles.lineDashed} />
                      
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptLabel}>Flight {selectedRes?.flightNumber || ''}</Text>
                          <Text style={styles.receiptValue}>${selectedRes?.totalAmount ? (Number(selectedRes.totalAmount) * 0.85).toFixed(2) : '0.00'}</Text>
                      </View>
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptLabel}>Taxes & Fees (15%)</Text>
                          <Text style={styles.receiptValue}>${selectedRes?.totalAmount ? (Number(selectedRes.totalAmount) * 0.15).toFixed(2) : '0.00'}</Text>
                      </View>

                      <View style={styles.lineDashed} />
                      
                      <View style={styles.receiptRow}>
                          <Text style={styles.receiptTotalLabel}>TOTAL AMOUNT</Text>
                          <Text style={styles.receiptTotalValue}>${selectedRes?.totalAmount ? Number(selectedRes.totalAmount).toFixed(2) : '0.00'} USD</Text>
                      </View>

                      {/* Barcode representation */}
                      <View style={styles.barcodeContainer}>
                         <View style={styles.barcodeLines} />
                         <Text style={styles.barcodeText}>{selectedRes?.reservationCode || '0000000000'}</Text>
                      </View>
                  </View>
                  
                  {/* Bottom jagged edge */}
                  <View style={styles.receiptEdgeBottom} />
              </View>
            </ScrollView>
         </View>
      </Modal>

      {/* --- MODAL 2: BOARDING PASS PREMIUM --- */}
      <Modal visible={showBoarding} animationType="fade" transparent>
         <View style={styles.darkOverlay}>
            <View style={styles.boardingPass}>
                
                {/* Header (Airline & Flight) */}
                <View style={styles.bpHeader}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                       <Ionicons name="airplane" size={24} color="#FFF" />
                       <Text style={styles.bpAirline}>AstraWings</Text>
                    </View>
                    <Text style={styles.bpHeaderFlight}>FLIGHT {selectedRes?.flightNumber || 'AW000'}</Text>
                </View>

                {/* Body (Route & Passenger) */}
                <View style={styles.bpBody}>
                    <View style={styles.bpRoute}>
                        <View>
                           <Text style={styles.bpCityLabel}>ORIGIN</Text>
                           <Text style={styles.bpCode}>{selectedRes?.origin || 'UIO'}</Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                           <Ionicons name="airplane" size={24} color={colors.primary} />
                           <Text style={styles.bpCityLabel}>NON-STOP</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                           <Text style={styles.bpCityLabel}>DESTINATION</Text>
                           <Text style={styles.bpCode}>{selectedRes?.destination || 'JFK'}</Text>
                        </View>
                    </View>
                    
                    <View style={styles.lineDashed} />
                    
                    <View style={styles.bpInfoGrid}>
                        <View style={styles.bpInfoBox}>
                           <Text style={styles.bpCityLabel}>DATE</Text>
                           <Text style={styles.bpInfoVal}>
                              {(selectedRes?.travelDate || selectedRes?.createdAt) 
                                ? new Date(selectedRes.travelDate || selectedRes.createdAt).toLocaleDateString('en-US', { day:'2-digit', month:'short' }).toUpperCase()
                                : 'TBD'}
                           </Text>
                        </View>
                        <View style={styles.bpInfoBox}>
                           <Text style={styles.bpCityLabel}>BOARDING</Text>
                           <Text style={[styles.bpInfoVal, { color: colors.primary }]}>08:30 AM</Text>
                        </View>
                        <View style={styles.bpInfoBox}>
                           <Text style={styles.bpCityLabel}>GATE</Text>
                           <Text style={styles.bpInfoVal}>G-14</Text>
                        </View>
                        <View style={styles.bpInfoBox}>
                           <Text style={styles.bpCityLabel}>SEAT</Text>
                           <Text style={styles.bpInfoVal}>12A</Text>
                        </View>
                    </View>

                    {/* QR Section */}
                    <View style={styles.qrSection}>
                        <View style={styles.qrWrapper}>
                            <QRCode value={selectedRes?.reservationCode || 'ERROR-NO-CODE'} size={140} color="#000" backgroundColor="#FFF" />
                        </View>
                        <Text style={styles.bpHint}>{t('myTrips.scanCode')}</Text>
                    </View>
                </View>

                {/* Cutout Notches */}
                <View style={styles.bpDivider}>
                   <View style={[styles.bpNotch, styles.bpNotchLeft]} />
                   <View style={styles.bpDashedLine} />
                   <View style={[styles.bpNotch, styles.bpNotchRight]} />
                </View>

                {/* Footer (Barcode & Close) */}
                <View style={styles.bpFooter}>
                    <Text style={styles.bpCodeSmall}>{selectedRes?.reservationCode || '---'}</Text>
                    <View style={styles.barcodeLinesHorizontal} />
                    <TouchableOpacity style={styles.bpClose} onPress={() => setShowBoarding(false)}>
                        <Text style={styles.bpCloseText}>{t('myTrips.close')}</Text>
                    </TouchableOpacity>
                </View>

            </View>
         </View>
      </Modal>
    </MainLayout>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean, tm: number) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 10, alignItems: 'center', backgroundColor: colors.background },
  headerTitle: { fontSize: 32 * tm, fontWeight: '900', color: colors.text, letterSpacing: -1 },
  refreshBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  listContent: { padding: 20, paddingBottom: 100 },

  // --- TICKET STYLES ---
  ticketCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    marginBottom: 20,
    shadowColor: "#000", shadowOffset: {width:0, height:8}, shadowOpacity: 0.06, shadowRadius: 20, elevation: 5,
  },
  ticketTop: { padding: 24, paddingBottom: 25 },
  ticketHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  airlineInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  airlineName: { fontSize: 14 * tm, fontWeight: '800', color: colors.text, letterSpacing: 0.5 },
  
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  statusPending: { backgroundColor: isDark ? addOpacity(colors.danger, 0.15) : addOpacity(colors.danger, 0.08), borderColor: isDark ? addOpacity(colors.danger, 0.4) : addOpacity(colors.danger, 0.2) },
  statusPaid: { backgroundColor: isDark ? addOpacity(colors.success, 0.15) : addOpacity(colors.success, 0.08), borderColor: isDark ? addOpacity(colors.success, 0.4) : addOpacity(colors.success, 0.2) },
  statusText: { fontSize: 10 * tm, fontWeight: '800', letterSpacing: 0.5 },
  textPending: { color: colors.danger },
  textPaid: { color: colors.success },

  routeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routeCity: { flex: 1, alignItems: 'center' },
  cityCode: { fontSize: 40 * tm, fontWeight: '900', color: colors.text, letterSpacing: 1 },
  
  flightDuration: { flex: 1.5, alignItems: 'center', paddingHorizontal: 5 },
  airplaneLine: { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dashedLine: { flex: 1, height: 1, borderWidth: 1, borderStyle: 'dashed' },
  airplaneIcon: { marginHorizontal: 10 },
  durationText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },

  dividerContainer: { flexDirection: 'row', alignItems: 'center', height: 24, width: '100%', zIndex: 10 },
  notch: { width: 28, height: 28, borderRadius: 14, position: 'absolute' },
  notchLeft: { left: -14 },
  notchRight: { right: -14 },
  dividerDashed: { flex: 1, height: 1, borderWidth: 1, borderStyle: 'dashed', marginHorizontal: 20 },

  ticketBottom: { padding: 24, paddingTop: 15 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  infoCol: { flex: 1, alignItems: 'flex-start' },
  infoColCenter: { flex: 1, alignItems: 'center' },
  infoColRight: { flex: 1, alignItems: 'flex-end' },
  infoLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 15, fontWeight: '900', color: colors.text },

  actionRow: { flexDirection: 'row', gap: 12, marginBottom: 15 },
  
  btnBlueLight: {
      flex: 1, height: 52, borderRadius: 16, backgroundColor: isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.08),
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6,
      borderWidth: 1, borderColor: isDark ? 'transparent' : colors.primary
  },
  btnBlueText: { fontSize: 13, fontWeight: '800', color: colors.primary },

  btnDark: {
      flex: 1, height: 52, borderRadius: 16, backgroundColor: colors.text,
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6
  },
  btnDarkText: { fontSize: 13, fontWeight: '800', color: colors.background },

  cancelBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      paddingVertical: 14, borderRadius: 16, backgroundColor: isDark ? addOpacity(colors.danger, 0.1) : addOpacity(colors.danger, 0.05)
  },
  cancelText: { color: colors.danger, fontWeight: '800', fontSize: 13 },

  emptyState: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: colors.textSecondary, marginTop: 10, fontSize: 16 },

  modalContent: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 20, paddingHorizontal: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  closeCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  
  // RECEIPT (Factura Premium)
  receiptContainer: {
    backgroundColor: '#FFF', // Receipts are always white
    marginHorizontal: 10,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, shadowOffset: { width:0, height:10 }, elevation: 10,
  },
  receiptEdgeTop: { height: 10, backgroundColor: '#FFF', borderTopLeftRadius: 10, borderTopRightRadius: 10 }, // Could use an SVG for zigzag
  receiptEdgeBottom: { height: 10, backgroundColor: '#FFF', borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  receiptBody: { padding: 30, backgroundColor: '#FFF' },
  receiptBrand: { fontSize: 22, fontWeight: '900', color: '#000', letterSpacing: 2, marginTop: 10 },
  receiptAddress: { fontSize: 12, color: '#666', marginTop: 4 },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  receiptLabel: { fontSize: 14, color: '#555', fontWeight: '600' },
  receiptValue: { fontSize: 14, color: '#000', fontWeight: '800' },
  lineDashed: { height: 1, borderColor: '#CCC', borderWidth: 1, borderStyle: 'dashed', marginVertical: 20, borderRadius: 1 },
  receiptTotalLabel: { fontSize: 18, fontWeight: '900', color: '#000' },
  receiptTotalValue: { fontSize: 22, fontWeight: '900', color: '#000' },
  barcodeContainer: { marginTop: 40, alignItems: 'center' },
  barcodeLines: { width: '80%', height: 40, borderLeftWidth: 2, borderRightWidth: 4, borderLeftColor: '#000', borderRightColor: '#000', backgroundColor: '#333' }, // Faux barcode visually
  barcodeText: { fontSize: 12, letterSpacing: 5, color: '#000', marginTop: 8 },

  // BOARDING PASS PREMIUM
  darkOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
  boardingPass: { backgroundColor: isDark ? '#1e293b' : '#FFF', borderRadius: 24, overflow: 'hidden' },
  bpHeader: { backgroundColor: colors.primary, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bpAirline: { color: '#FFF', fontSize: 18, fontWeight: '900', letterSpacing: 1 },
  bpHeaderFlight: { color: '#FFF', fontSize: 14, fontWeight: '700', opacity: 0.9 },
  bpBody: { padding: 30 },
  bpRoute: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bpCityLabel: { fontSize: 10, color: colors.textSecondary, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  bpCode: { fontSize: 36, fontWeight: '900', color: colors.text },
  bpInfoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 20 },
  bpInfoBox: { width: '45%' },
  bpInfoVal: { fontSize: 16, fontWeight: '800', color: colors.text },
  
  qrSection: { alignItems: 'center', marginTop: 30 },
  qrWrapper: { padding: 15, backgroundColor: '#FFF', borderRadius: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  bpHint: { fontSize: 12, color: colors.textSecondary, marginTop: 15, fontWeight: '600' },
  
  bpDivider: { flexDirection: 'row', alignItems: 'center', height: 40, backgroundColor: isDark ? '#1e293b' : '#FFF' },
  bpNotch: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.85)', position: 'absolute' },
  bpNotchLeft: { left: -15 },
  bpNotchRight: { right: -15 },
  bpDashedLine: { flex: 1, height: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, marginHorizontal: 25 },
  
  bpFooter: { padding: 20, alignItems: 'center', backgroundColor: isDark ? '#1e293b' : '#FFF' },
  bpCodeSmall: { fontSize: 16, fontWeight: '900', color: colors.text, letterSpacing: 4, marginBottom: 15 },
  barcodeLinesHorizontal: { width: '60%', height: 20, borderLeftWidth: 3, borderRightWidth: 5, borderLeftColor: colors.text, borderRightColor: colors.text, backgroundColor: colors.textSecondary, opacity: 0.3, marginBottom: 20 },
  bpClose: { paddingVertical: 12, paddingHorizontal: 30, borderRadius: 20, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#f1f5f9' },
  bpCloseText: { fontSize: 14, fontWeight: '800', color: colors.text }
});