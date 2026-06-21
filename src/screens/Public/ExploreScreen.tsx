import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, 
  StatusBar, Platform, KeyboardAvoidingView, Dimensions
} from 'react-native';
import { Image } from 'expo-image'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../App';

import { flightService } from '../../api/flightService';
import { airportService } from '../../api/airportService';
import { FlightDto, AirportDto } from '../../types/flight.types';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

import { CustomInputSelect } from '../../components/ui/CustomInputSelect';
import { CustomDatePicker } from '../../components/ui/CustomDatePicker';

import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useTranslation } from 'react-i18next';
import BlurView from '../../components/AndroidSafeBlurView';
import MainLayout from '../../components/MainLayout';
import Animated, { useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { PremiumCard } from '../../components/ui/PremiumCard';

export default function ExploreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showLoading, hideLoading } = useLoading();
  const { colors, isDark, textSizeMultiplier } = useTheme();
  const styles = getStyles(colors, textSizeMultiplier, isDark);
  const { isTablet, numColumns, maxContentWidth, width } = useResponsiveLayout();
  const { t } = useTranslation();
  
  const flatListRef = useRef<FlatList>(null);

  const [allFlights, setAllFlights] = useState<FlightDto[]>([]); 
  const [filteredFlights, setFilteredFlights] = useState<FlightDto[]>([]); 
  const [displayedFlights, setDisplayedFlights] = useState<FlightDto[]>([]); 
  const [airports, setAirports] = useState<AirportDto[]>([]); 
  
  const [showFilters, setShowFilters] = useState(true);

  const [origin, setOrigin] = useState('');      
  const [destination, setDestination] = useState(''); 
  const [maxPrice, setMaxPrice] = useState('');
  const [date, setDate] = useState(new Date()); 
  
  const [page, setPage] = useState(1);
  const LIMIT = 5; 

  useEffect(() => {
    loadAirports();
    fetchAllFlights();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [allFlights, origin, destination, maxPrice, date]);

  useEffect(() => {
    updatePagination();
  }, [filteredFlights, page]);

  const loadAirports = async () => {
    try {
      const data = await airportService.getAll();
      setAirports(data);
    } catch (error) { console.error(error); }
  };

  const fetchAllFlights = async () => {
    showLoading();
    try {
      const result = await flightService.search({ page: 1, limit: 1000, origin: '', destination: '' });
      const safeData = Array.isArray(result.data) ? result.data : [];
      setAllFlights(safeData);
    } catch (error) { console.error(error); } finally { hideLoading(); }
  };

  const applyFilters = () => {
    let result = allFlights;
    if (origin) result = result.filter(f => f.origin?.iataCode === origin);
    if (destination) result = result.filter(f => f.destination?.iataCode === destination);
    if (maxPrice) {
        const max = Number(maxPrice);
        result = result.filter(f => (f.priceEconomy || 0) <= max);
    }
    setFilteredFlights(result);
    setPage(1);
  };

  const updatePagination = () => {
    const startIndex = (page - 1) * LIMIT;
    const slice = filteredFlights.slice(startIndex, startIndex + LIMIT);
    setDisplayedFlights(slice);
    if (flatListRef.current && page > 1) {
        flatListRef.current.scrollToOffset({ offset: 0, animated: true });
    }
  };

  const handlePageChange = (newPage: number) => setPage(newPage);
  const handleResetFilters = () => { setOrigin(''); setDestination(''); setMaxPrice(''); setDate(new Date()); };

  const airportOptions = useMemo(() => {
    const mapped = airports.map(a => ({ label: `${a.city} (${a.iataCode})`, value: a.iataCode }));
    return [{ label: t('explore.anywhere'), value: '' }, ...mapped];
  }, [airports, t]);

  const animatedFilterStyle = useAnimatedStyle(() => {
    return {
      opacity: withTiming(showFilters ? 1 : 0, { duration: 300 }),
      transform: [
        { translateY: withSpring(showFilters ? 0 : -50, { damping: 20, stiffness: 200 }) },
      ],
      height: showFilters ? 'auto' : 0,
      marginBottom: showFilters ? 25 : 0,
      overflow: 'hidden'
    };
  });

  const renderFilters = () => {
    return (
      <Animated.View style={animatedFilterStyle}>
        <View style={styles.filterCard}>
          <Text style={styles.filterTitle}>{t('explore.filtersTitle')}</Text>

          <View style={styles.filterGrid}>
              <View style={styles.gridItem}>
                  <CustomInputSelect 
                      label={t('explore.origin')} value={origin} onChange={setOrigin} options={airportOptions} icon="airplane"
                  />
              </View>

              <View style={styles.gridItem}>
                  <CustomInputSelect 
                      label={t('explore.destination')} value={destination} onChange={setDestination} options={airportOptions} icon="location"
                  />
              </View>

              <View style={styles.gridItem}>
                  <CustomDatePicker 
                      label={t('explore.date')} 
                      value={date} 
                      onChange={setDate} 
                      minimumDate={new Date()}
                  />
              </View>

              <View style={styles.gridItem}>
                  <Text style={styles.label}>{t('explore.maxPrice')}</Text>
                  <View style={styles.priceContainer}>
                      <View style={styles.priceIconBox}>
                          <Ionicons name="cash-outline" size={20} color={colors.primary} />
                      </View>
                      <TextInput
                        style={styles.priceInput}
                        placeholder={t('explore.pricePlaceholder')}
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="numeric"
                        value={maxPrice}
                        onChangeText={setMaxPrice}
                      />
                  </View>
              </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleResetFilters}>
              <Text style={styles.resetText}>{t('explore.reset')}</Text>
            </TouchableOpacity>
            <PremiumButton style={{ flex: 2, height: 48, borderRadius: 16 }} onPress={() => setShowFilters(false)} title={t('explore.search')} variant="primary" colors={{ primary: colors.primary, background: '#FFF', border: '#E2E8F0', text: '#000' }}>
               <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>{t('explore.search')}</Text>
                  <Ionicons name="search" size={18} color="#FFF" />
               </View>
            </PremiumButton>
          </View>
          
          <Text style={styles.countInfo}>
               {filteredFlights.length} {t('explore.flightsFound')}
          </Text>
        </View>
      </Animated.View>
    );
  };

  const FlightCard = React.memo(({ item }: { item: FlightDto }) => {
    const price = item.priceEconomy ?? 0;
    return (
      <View style={[styles.flightCard, isTablet && { flex: 1, marginHorizontal: 10, maxWidth: maxContentWidth / numColumns - 40 }]}>
        <View style={styles.imageWrapper}>
            <Image 
                source={{ uri: item.destination?.imageUri }} 
                style={styles.cardImg} contentFit="cover" transition={500} 
            />
            <View style={styles.cardBadge}><Text style={styles.badgeText}>ECONOMY</Text></View>
            <View style={styles.priceOverlay}>
                <Text style={styles.priceOverlayText}>${price}</Text>
            </View>
        </View>
        
        <View style={styles.cardContent}>
            <View style={styles.routeRow}>
                <View>
                    <Text style={styles.cityCode}>{item.origin?.iataCode}</Text>
                    <Text style={styles.cityName}>{item.origin?.city}</Text>
                </View>
                <Ionicons name="airplane" size={20} color={colors.border} />
                <View style={{alignItems: 'flex-end'}}>
                    <Text style={styles.cityCode}>{item.destination?.iataCode}</Text>
                    <Text style={styles.cityName}>{item.destination?.city}</Text>
                </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.detailsRow}>
                <View>
                    <Text style={styles.metaLabel}>{t('explore.departure')}</Text>
                    <Text style={styles.metaData}>
                        {new Date(item.departureTime).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}
                    </Text>
                </View>
                <PremiumButton 
                    variant="primary"
                    colors={{ primary: colors.text, background: '#FFF', border: '#E2E8F0', text: colors.background }}
                    style={{ paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 }}
                    textStyle={{ color: colors.background, fontSize: 12, fontWeight: '800' }}
                    title={t('explore.select')}
                    onPress={() => navigation.navigate('BookingType', { flight: item })}
                />
            </View>
        </View>
      </View>
    );
  });
  FlightCard.displayName = 'FlightCard';

  return (
    <MainLayout title={t('explore.title')}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ width: width > maxContentWidth ? maxContentWidth : '100%', flex: 1 }}>
          
          {/* Filter Toggle Row Removed from here */}

          <FlatList
            key={numColumns} 
            numColumns={numColumns}
            ref={flatListRef} 
            data={displayedFlights} 
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => <FlightCard item={item} />}
            contentContainerStyle={styles.scrollContent} 
            columnWrapperStyle={isTablet ? { justifyContent: 'space-between' } : undefined}
            removeClippedSubviews={Platform.OS === 'android'} 
            ListHeaderComponent={renderFilters}
            ListFooterComponent={() => (<View>{renderPagination()}</View>)}
            showsVerticalScrollIndicator={false}
          />

          {/* Premium Floating Filter Toggle */}
          <View style={styles.floatingFilterContainer}>
            <TouchableOpacity 
              onPress={() => setShowFilters(!showFilters)} 
              activeOpacity={0.8}
            >
              <BlurView intensity={85} tint={isDark ? "dark" : "light"} style={styles.floatingFilterBtn}>
                <Ionicons name={showFilters ? "close" : "options"} size={20} color={colors.text} />
                <Text style={styles.floatingFilterText}>
                   {showFilters ? t('explore.hideFilters', 'Ocultar') : t('explore.showFilters', 'Filtrar')}
                </Text>
              </BlurView>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </MainLayout>
  );

  function renderPagination() {
    const totalPages = Math.ceil(filteredFlights.length / LIMIT);
    if (filteredFlights.length === 0) return null;
    return (
        <View style={styles.pagerContainer}>
            <TouchableOpacity disabled={page === 1} onPress={() => handlePageChange(page - 1)} style={styles.pagerBtn}>
                <Ionicons name="chevron-back" size={24} color={page === 1 ? colors.icon : colors.primary} />
            </TouchableOpacity>
            <Text style={styles.pagerNum}>{page} / {totalPages}</Text>
            <TouchableOpacity disabled={page >= totalPages} onPress={() => handlePageChange(page + 1)} style={styles.pagerBtn}>
                <Ionicons name="chevron-forward" size={24} color={page >= totalPages ? colors.icon : colors.primary} />
            </TouchableOpacity>
        </View>
    );
  }
}

const getStyles = (colors: ThemeColors, tm: number, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  
  floatingFilterContainer: { position: 'absolute', bottom: 40, alignSelf: 'center', zIndex: 100 },
  floatingFilterBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingVertical: 12, paddingHorizontal: 24, borderRadius: 30,
      borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
      overflow: 'hidden'
  },
  floatingFilterText: { fontSize: 14 * tm, fontWeight: '800', color: colors.text, textTransform: 'uppercase', letterSpacing: 1 },
  
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 },
  filterCard: {
    backgroundColor: colors.card, 
    borderRadius: 24, padding: 20, marginBottom: 25,
    borderWidth: 1, borderColor: colors.border
  },
  filterTitle: { fontSize: 16 * tm, fontWeight: '800', color: colors.text, marginBottom: 15 },
  
  filterGrid: { flexDirection: 'column', gap: 16 },
  gridItem: { width: '100%' }, 
  label: { 
    fontSize: 10 * tm, fontWeight: '800', color: colors.textSecondary, 
    marginBottom: 6, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 
  },
  priceContainer: {
    backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.5)', 
    borderRadius: 16, height: 50,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10,
    borderWidth: 1, borderColor: colors.border
  },
  priceIconBox: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.primaryLight,
    justifyContent: 'center', alignItems: 'center', marginRight: 8
  },
  priceInput: { flex: 1, fontSize: 15 * tm, fontWeight: '600', color: colors.text, height: '100%' },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 15 },
  resetBtn: {
    flex: 1, height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent'
  },
  resetText: { fontSize: 14 * tm, fontWeight: '700', color: colors.textSecondary },
  searchBtn: {
    flex: 2, height: 48, borderRadius: 16, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: {width:0, height:4}
  },
  searchText: { fontSize: 14 * tm, fontWeight: '700', color: '#FFF' },
  countInfo: { fontSize: 12 * tm, color: colors.textSecondary, textAlign: "center", marginTop: 15, fontWeight: "600" },
  flightCard: {
    backgroundColor: colors.card, borderRadius: 24, overflow: 'hidden', marginBottom: 20,
    width: '100%',
    borderWidth: 1, borderColor: colors.border,
  },
  imageWrapper: { height: 160, width: "100%" }, 
  cardImg: { width: "100%", height: "100%" },
  cardBadge: {
    position: 'absolute', top: 15, left: 15, backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  priceOverlay: {
    position: 'absolute', bottom: 15, right: 15, backgroundColor: colors.card,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border
  },
  priceOverlayText: { fontSize: 16 * tm, fontWeight: '900', color: colors.primary },
  cardContent: { padding: 20 },
  routeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cityCode: { fontSize: 20 * tm, fontWeight: '800', color: colors.text },
  cityName: { fontSize: 12 * tm, color: colors.textSecondary, fontWeight: '600' },
  cardDivider: { height: 1, backgroundColor: colors.border, marginVertical: 15 },
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaLabel: { fontSize: 10 * tm, fontWeight: '800', color: colors.textSecondary, marginBottom: 2 },
  metaData: { fontSize: 14 * tm, fontWeight: '700', color: colors.text },
  bookBtn: {
    backgroundColor: colors.text, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12
  },
  bookText: { color: colors.background, fontSize: 12 * tm, fontWeight: '800' },
  pagerContainer: {
    flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 20,
    marginBottom: 30, backgroundColor: colors.card, borderRadius: 20, padding: 15, marginHorizontal: 20,
    borderWidth: 1, borderColor: colors.border
  },
  pagerBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.background,
    justifyContent: "center", alignItems: 'center'
  },
  pagerNum: { fontSize: 16, color: colors.text, fontWeight: "800" },
});