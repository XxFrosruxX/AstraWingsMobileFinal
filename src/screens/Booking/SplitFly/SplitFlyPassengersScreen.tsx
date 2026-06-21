import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ScreenCapture from 'expo-screen-capture';
import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PassengerForm } from '../../../components/Booking/PassengerForm';
import { useTheme } from '../../../context/ThemeContext';
import { addOpacity } from '../../../utils/colorUtils';
import { useSplitFly } from '../../../hooks/useSplitFly';
import { PassengerDto } from '../../../types/booking.types';
import { useTranslation } from 'react-i18next';

export default function SplitFlyPassengersScreen() {
  const route = useRoute<any>();
  const { roomId } = route.params;
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  const { participants } = useSplitFly(roomId);
  const totalPassengers = participants.length;

  const [passengersList, setPassengersList] = useState<PassengerDto[]>([]);

  // 🛡️ SECURITY: Prevent screen capture in the entire lifecycle of this screen
  useEffect(() => {
    let subscription: any;
    const preventCapture = async () => {
      await ScreenCapture.preventScreenCaptureAsync();
      subscription = ScreenCapture.addScreenshotListener(() => {
        Alert.alert(t('splitFly.security'), t('splitFly.screenshotDisabled'));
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

  useEffect(() => {
    // Inicializar la lista de pasajeros basándonos en la cantidad de participantes del grupo
    if (totalPassengers > 0 && passengersList.length === 0) {
      setPassengersList(Array.from({ length: totalPassengers }, (_, i) => ({
        id: `p-${i}`,
        title: "Mr",
        firstName: "",
        lastName: "",
        dateOfBirth: null,
        gender: "Male",
        nationality: "Ecuador",
        documentType: "Passport",
        documentNumber: "",
        documentExpiryDate: null,
        isPrimary: i === 0,
      })));
    }
  }, [totalPassengers]);

  const handleUpdatePassenger = (index: number, field: keyof PassengerDto, value: any) => {
    const newList = [...passengersList];
    newList[index] = { ...newList[index], [field]: value };
    setPassengersList(newList);
  };

  const validateForm = () => {
    for (let i = 0; i < passengersList.length; i++) {
      const p = passengersList[i];
      if (!p.firstName || !p.lastName || !p.documentNumber || !p.dateOfBirth || !p.documentExpiryDate) {
        Alert.alert(t('splitFly.missingData'), `${t('splitFly.checkPassenger')} ${i + 1}.`);
        return false;
      }
    }
    return true;
  };

  const handleContinue = () => {
    if (!validateForm()) return;
    navigation.navigate('SplitPayment', { roomId, passengers: passengersList });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.card} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>

        <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : "#F1F5F9" }]}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{t('splitFly.groupInfo')}</Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>{t('splitFly.participantsToRegister')} {totalPassengers}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={[styles.securityBanner, { backgroundColor: isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.1), borderColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.2) }]}>
            <Ionicons name="shield-checkmark" size={20} color="#38BDF8" style={{ marginRight: 10 }} />
            <Text style={[styles.securityText, { color: colors.text }]}>{t('splitFly.secureEnvActive')}</Text>
          </View>

          {passengersList.map((passenger, index) => (
            <PassengerForm
              key={passenger.id}
              index={index}
              passengerData={passenger}
              onUpdate={(f, v) => handleUpdatePassenger(index, f, v)}
            />
          ))}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 15) + 5, backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <TouchableOpacity style={[styles.nextBtn, { backgroundColor: colors.text }]} onPress={handleContinue}>
            <Text style={[styles.nextBtnText, { color: colors.background }]}>{t('splitFly.continueToSplitPayment')}</Text>
            <Ionicons name="arrow-forward" size={20} color={colors.background} />
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { padding: 20, flexDirection: "row", alignItems: "center", borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center", marginRight: 15 },
  headerTitle: { fontSize: 18, fontWeight: "900" },
  headerSub: { fontWeight: "600", fontSize: 12 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  securityBanner: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 16, marginBottom: 20, borderWidth: 1 },
  securityText: { flex: 1, fontSize: 12, fontWeight: '600', lineHeight: 18 },
  footer: { padding: 20, borderTopWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 10 },
  nextBtn: { paddingVertical: 16, borderRadius: 16, flexDirection: 'row', alignItems: "center", justifyContent: 'center', gap: 10 },
  nextBtnText: { fontWeight: "800", fontSize: 16, letterSpacing: 0.5 },
});
