import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { RootStackParamList } from "../../../App";
import { FlightDto } from "../../types/flight.types";
import { useBooking } from "../../context/BookingContext";
import { flightService } from "../../api/flightService";
import { useLoading } from "../../context/LoadingContext";
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';
import { useTranslation } from "react-i18next";

type BookingTypeRouteProp = RouteProp<RootStackParamList, "BookingType">;

interface PassengerCounterProps {
  label: string;
  subLabel: string;
  count: number;
  icon: any;
  onChange: (operation: "add" | "sub") => void;
  colors: ThemeColors;
  isDark: boolean;
}

const PassengerCounter = ({
  label,
  subLabel,
  count,
  onChange,
  icon,
  colors,
  isDark,
}: PassengerCounterProps) => {
  const styles = getStyles(colors, isDark);
  return (
    <View style={styles.counterCard}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.counterLabel}>{label}</Text>
      <Text style={styles.counterSubLabel}>{subLabel}</Text>
      <View style={styles.stepper}>
        <TouchableOpacity onPress={() => onChange("sub")} style={styles.stepBtn}>
          <Text style={styles.stepText}>-</Text>
        </TouchableOpacity>
        <Text style={styles.countText}>{count}</Text>
        <TouchableOpacity onPress={() => onChange("add")} style={styles.stepBtn}>
          <Text style={styles.stepText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function BookingTypeScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<BookingTypeRouteProp>();
  const { bookingState, setOutboundFlight, setPassengers, setTripType } = useBooking();
  const { showLoading, hideLoading } = useLoading();
  
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const { t } = useTranslation();

  const { flight } = route.params;
  const selectedReturn = bookingState.selectedInboundFlight;

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  const [returnDate, setReturnDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (flight) setOutboundFlight(flight);
  }, [flight]);

  const updateCount = (
    type: "adults" | "children" | "infants",
    operation: "add" | "sub",
  ) => {
    if (type === "adults") {
      const newVal = operation === "add" ? adults + 1 : adults - 1;
      if (newVal >= 1) setAdults(newVal);
    } else if (type === "children") {
      const newVal = operation === "add" ? children + 1 : children - 1;
      if (newVal >= 0) setChildren(newVal);
    } else {
      const newVal = operation === "add" ? infants + 1 : infants - 1;
      if (newVal >= 0) setInfants(newVal);
    }
  };

  const handleContinue = async (type: "oneWay" | "roundTrip") => {
    setPassengers({ adults, children, infants });

    if (type === "oneWay") {
      setTripType("oneWay", null);
      navigation.navigate("BookingSeats");
    } else {
      if (selectedReturn) {
        navigation.navigate("BookingSeats");
        return;
      }

      if (!returnDate) {
        Alert.alert(t('bookingType.attention'), t('bookingType.selectReturnDate'));
        return;
      }

      showLoading();
      try {
        const originCode = flight.destination.iataCode;
        const destinationCode = flight.origin.iataCode;
        const dateStr = returnDate.toISOString().split("T")[0];
        const totalSeatsNeeded = adults + children;

        const result = await flightService.search({
          page: 1,
          limit: 1000,
          origin: originCode,
          destination: destinationCode,
        });

        const returnFlights = result.data.filter(
          (f) =>
            f.departureTime.startsWith(dateStr) &&
            (f.availableSeatsEconomy || 0) >= totalSeatsNeeded,
        );

        hideLoading();

        if (returnFlights.length === 0) {
          Alert.alert(t('bookingType.noAvailability'), t('bookingType.noReturnFlights'));
        } else {
          setTripType("roundTrip", returnDate);
          navigation.navigate("SelectReturnFlight", {
            flights: returnFlights,
            outboundFlight: flight,
          });
        }
      } catch (error) {
        hideLoading();
        Alert.alert(t('bookingType.error'), t('bookingType.searchError'));
      }
    }
  };

  const minReturnDate = new Date(flight.departureTime);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.headerImageContainer}>
        <Image
          source={{ uri: flight.destination?.imageUri || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e" }}
          style={styles.headerImage}
          contentFit="cover"
        />
        <View style={styles.imageOverlay} />
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t('bookingType.outboundSelected')}</Text>
          </View>
          <Text style={styles.routeText}>
            {flight.origin.city} {"\u2192"} {flight.destination.city}
          </Text>
          <Text style={styles.priceText}>${flight.priceEconomy}</Text>
        </View>
      </View>

      <View style={styles.contentContainer}>
        <View style={styles.passengersRow}>
          <PassengerCounter
            label={t('bookingType.adults')}
            subLabel={t('bookingType.adultsSub')}
            count={adults}
            onChange={(op) => updateCount("adults", op)}
            icon="person"
            colors={colors}
            isDark={isDark}
          />
          <PassengerCounter
            label={t('bookingType.children')}
            subLabel={t('bookingType.childrenSub')}
            count={children}
            onChange={(op) => updateCount("children", op)}
            icon="happy"
            colors={colors}
            isDark={isDark}
          />
          <PassengerCounter
            label={t('bookingType.infants')}
            subLabel={t('bookingType.infantsSub')}
            count={infants}
            onChange={(op) => updateCount("infants", op)}
            icon="heart"
            colors={colors}
            isDark={isDark}
          />
        </View>

        <View style={styles.card}>
          <View>
            <Text style={styles.cardTitle}>{t('bookingType.oneWayTitle')}</Text>
            <Text style={styles.cardDesc}>{t('bookingType.oneWayDesc')}</Text>
            <Text style={styles.dateInfo}>
              {t('bookingType.departure')}: {new Date(flight.departureTime).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={() => handleContinue("oneWay")}>
            <Text style={styles.primaryButtonText}>{t('bookingType.continueOneWay')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View>
            <Text style={styles.cardTitle}>{t('bookingType.addReturnTitle')}</Text>
            <Text style={styles.cardDesc}>{t('bookingType.addReturnDesc')}</Text>
            
            {selectedReturn ? (
              <View style={styles.selectedReturnContainer}>
                <View style={styles.returnBadge}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  <Text style={[styles.returnBadgeText, { color: colors.primary }]}>{t('bookingType.returnSelected')}</Text>
                </View>
                <Text style={styles.arrivalTimeText}>
                  {t('bookingType.landing')}: <Text style={{ fontWeight: "900" }}>{new Date(selectedReturn.arrivalTime!).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })} {t('bookingType.hs')}</Text>
                </Text>
                <Text style={styles.returnDetailText}>
                  {new Date(selectedReturn.departureTime).toLocaleDateString("es-ES", { day: "numeric", month: "long" })} • {selectedReturn.flightNumber}
                </Text>
              </View>
            ) : (
              <View>
                <Text style={styles.inputLabel}>{t('bookingType.selectDate')}</Text>
                <TouchableOpacity style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
                  <Text style={styles.dateInputText}>{returnDate ? returnDate.toLocaleDateString("es-ES") : t('bookingType.dateFormat')}</Text>
                  <Ionicons name="calendar" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
            
            {showDatePicker && (
              <DateTimePicker
                value={returnDate || minReturnDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                minimumDate={minReturnDate}
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) setReturnDate(selectedDate);
                }}
              />
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.secondaryButton,
              !returnDate && !selectedReturn && styles.disabledButton,
              selectedReturn && { backgroundColor: colors.text },
            ]}
            onPress={() => handleContinue("roundTrip")}
          >
            <Text style={styles.secondaryButtonText}>
              {selectedReturn ? t('bookingType.bookSeats') : t('bookingType.searchReturn')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerImageContainer: { height: 320, width: "100%", position: "relative", justifyContent: "flex-end", borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  headerImage: { ...StyleSheet.absoluteFillObject },
  imageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  backButton: { position: "absolute", top: 50, left: 20, width: 44, height: 44, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : "rgba(255,255,255,0.8)", borderRadius: 16, justifyContent: "center", alignItems: "center" },
  headerContent: { padding: 25, paddingBottom: 50 },
  badge: { backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, alignSelf: "flex-start", marginBottom: 12 },
  badgeText: { color: "#FFF", fontSize: 10, fontWeight: "800" },
  routeText: { color: "#FFF", fontSize: 32, fontWeight: "900", marginBottom: 5 },
  priceText: { color: colors.primary, fontSize: 36, fontWeight: "800" },
  contentContainer: { marginTop: -40, backgroundColor: colors.background, padding: 20 },
  passengersRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginBottom: 25 },
  counterCard: { backgroundColor: colors.card, flex: 1, borderRadius: 20, padding: 15, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  iconCircle: { width: 40, height: 40, borderRadius: 12, backgroundColor: isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.08), justifyContent: "center", alignItems: "center", marginBottom: 12 },
  counterLabel: { fontSize: 11, fontWeight: "800", color: colors.text, textTransform: 'uppercase', letterSpacing: 0.5 },
  counterSubLabel: { fontSize: 9, color: colors.textSecondary, marginBottom: 12 },
  stepper: { flexDirection: "row", alignItems: "center", backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : "#F8FAFC", borderRadius: 12, padding: 4, width: '100%', justifyContent: 'space-between' },
  stepBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#FFF', justifyContent: "center", alignItems: "center" },
  stepText: { fontSize: 16, fontWeight: "bold", color: colors.textSecondary },
  countText: { fontSize: 14, fontWeight: "900", color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 18, fontWeight: "900", color: colors.text, marginBottom: 8 },
  cardDesc: { fontSize: 13, color: colors.textSecondary, marginBottom: 20 },
  dateInfo: { fontSize: 14, color: colors.primary, fontWeight: "600", marginBottom: 20 },
  inputLabel: { fontSize: 11, fontWeight: "800", color: colors.primary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  dateInput: { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC', borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  dateInputText: { fontSize: 15, fontWeight: "700", color: colors.text },
  primaryButton: { backgroundColor: colors.text, paddingVertical: 18, borderRadius: 16, alignItems: "center" },
  primaryButtonText: { color: colors.background, fontWeight: "900", fontSize: 14, letterSpacing: 0.5 },
  secondaryButton: { backgroundColor: colors.primary, paddingVertical: 18, borderRadius: 16, alignItems: "center" },
  secondaryButtonText: { color: "#FFF", fontWeight: "900", fontSize: 14, letterSpacing: 0.5 },
  disabledButton: { backgroundColor: colors.border, opacity: 0.5 },
  selectedReturnContainer: { backgroundColor: isDark ? addOpacity(colors.primary, 0.1) : addOpacity(colors.primary, 0.05), padding: 18, borderRadius: 16, borderWidth: 1, borderColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.2), marginBottom: 20 },
  returnBadge: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 8 },
  returnBadgeText: { fontSize: 10, fontWeight: "800" },
  arrivalTimeText: { fontSize: 15, color: colors.text, marginBottom: 4 },
  returnDetailText: { fontSize: 12, color: colors.textSecondary, fontWeight: "600" },
});