import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList,
  Dimensions, StatusBar as RNStatusBar, Alert, Animated, Platform, Easing, LayoutAnimation
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import BlurView from '../../components/AndroidSafeBlurView';

import { RootStackParamList } from '../../../App';
import { airportService } from '../../api/airportService';
import { searchService } from '../../api/searchService';
import { reservationService } from '../../api/reservationService';
import { promotionService, PromotionDto } from '../../api/promotionService';
import { AirportDto, PopularRouteDto } from '../../types/flight.types';

import { CustomInputSelect } from '../../components/ui/CustomInputSelect';
import { CustomDatePicker } from '../../components/ui/CustomDatePicker';
import { useLoading } from '../../context/LoadingContext';
import MainLayout from '../../components/MainLayout';
import Footer from '../../components/Footer';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useTranslation } from 'react-i18next';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { PremiumCard } from '../../components/ui/PremiumCard';

const SPACING = 20;
const BORDER_RADIUS = 30;

const mockReviews = [
  { id: 1, name: 'Carlos M.', rating: 5, text: 'Excelente servicio, muy cómodo y puntual. Volveré a viajar con AstraWings.' },
  { id: 2, name: 'Laura Gómez', rating: 4, text: 'Buen viaje, el proceso de reserva fue muy fácil y transparente.' },
  { id: 3, name: 'Javier S.', rating: 5, text: 'La mejor experiencia de vuelo que he tenido. La app es súper intuitiva.' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets(); 
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showLoading, hideLoading } = useLoading();
  const { colors, isDark, textSizeMultiplier } = useTheme();
  
  const styles = getStyles(colors, textSizeMultiplier);
  
  const { maxContentWidth, width, isTablet, isIOS } = useResponsiveLayout();
  const { t } = useTranslation();

  const HERO_HEIGHT = isTablet ? 600 : width * 1.2;
  const CARD_WIDTH = isTablet ? 250 : width * 0.65;
  const CARD_HEIGHT = CARD_WIDTH * 1.3;

  const [userName, setUserName] = useState(''); 
  const [airports, setAirports] = useState<AirportDto[]>([]);
  const [featuredRoutes, setFeaturedRoutes] = useState<PopularRouteDto[]>([]);
  const [promotions, setPromotions] = useState<PromotionDto[]>([]);
  const [showActivePromos, setShowActivePromos] = useState(true);
  const [upcomingTrips, setUpcomingTrips] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  const [tripType, setTripType] = useState('round'); 
  const [originCode, setOriginCode] = useState('');
  const [destinationCode, setDestinationCode] = useState('');
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    loadData();
    loadUser();

    const unsubscribe = navigation.addListener('focus', () => {
      loadUser();
    });

    return unsubscribe;
  }, [navigation]);

    const loadUser = async () => {
    try {
      const userDataStr = await AsyncStorage.getItem('userData'); 
      if (userDataStr) {
        setIsLoggedIn(true);
        const userData = JSON.parse(userDataStr);
        const fullName = userData.name || userData.firstName || '';
        setUserName(fullName.split(' ')[0]); 
        
        // Load trips
        let userIdStr = await AsyncStorage.getItem("userId");
        let userId = userIdStr ? parseInt(userIdStr, 10) : (userData.id || userData.userId || 0);
        
        if (userId) {
           const trips = await reservationService.getUserReservations(userId);
           if (Array.isArray(trips)) {
              const futureTrips = trips.filter(t => {
                 const rawDate = t.reservationDate || t.travelDate || t.createdAt;
                 if (!rawDate) return false;
                 const isCancelled = t.status === 'Cancelled' || t.status === 'Canceled' || t.status === 0;
                 return new Date(rawDate) >= new Date(new Date().setHours(0,0,0,0)) && !isCancelled;
              });
              setUpcomingTrips(futureTrips);
           }
        }
      } else {
        setIsLoggedIn(false);
        setUserName('');
        setUpcomingTrips([]);
      }
    } catch (e) { console.error(e); }
  };

    const loadData = async () => {
    try {
      const [airData, routesData, promoData] = await Promise.all([
        airportService.getAll(),
        searchService.getFeaturedRoutes(),
        promotionService.getAllPromotions()
      ]);
      setAirports(airData);
      setFeaturedRoutes(routesData);
      setPromotions(promoData);
    } catch (e) { console.error(e); }
  };

  const handleSearch = () => {
    if (!originCode || !destinationCode) {
        Alert.alert("Faltan datos", "Por favor selecciona un origen y un destino.");
        return;
    }
    if (originCode === destinationCode) {
        Alert.alert("Ruta inválida", "El origen y el destino no pueden ser la misma ciudad.");
        return;
    }
    navigation.navigate('Explore', { 
        origin: originCode,
        destination: destinationCode,
        date: date.toISOString(),
        tripType: tripType
    } as any); 
  };

  const airportOptions = useMemo(() => {
    return airports.map(a => ({
        label: `${a.city} (${a.iataCode})`, 
        value: a.iataCode,
        searchKey: a.city.toLowerCase() 
    }));
  }, [airports]);

  const renderRouteCard = (item: PopularRouteDto, index: number) => {
    const isLarge = index === 0; // El primer destino destaca más en la grilla Bento
    return (
      <PremiumCard 
          key={item.routeId} 
          delayMs={index * 100}
          useBlur={false}
          style={[styles.storyCard, { width: '100%', height: isLarge ? 240 : 180 }]} 
          onPress={() => {
              setOriginCode(item.originCode);
              setDestinationCode(item.destinationCode);
          }}
      >
        <Image 
          source={{ uri: item.imageUri }} 
          style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
        />
        <View style={styles.routeCardFloatingOverlay}>
          <BlurView
            intensity={75}
            tint="dark"
            style={styles.routeCardBlur}
          >
            <View style={styles.cardContent}>
               <View style={{ flex: 1, paddingRight: 6 }}>
                   <Text style={[styles.cardCityMinimal, isLarge && { fontSize: 24 }]} numberOfLines={1}>{item.destinationCity}</Text>
                   <View style={{flexDirection: 'row', alignItems: 'center', gap: 5, opacity: 0.9}}>
                      <Text style={styles.cardCodeMinimal}>{item.originCode}</Text>
                      <Ionicons name="arrow-forward" size={10} color="#FFF" />
                      <Text style={styles.cardCodeMinimal}>{item.destinationCode}</Text>
                   </View>
               </View>
               <View style={{alignItems: 'flex-end'}}>
                  <Text style={styles.priceLabelMinimal}>{t('home.from')}</Text>
                  <View style={{flexDirection: 'row', alignItems: 'baseline'}}>
                      <Text style={styles.priceSymbolMinimal}>$</Text>
                      <Text style={styles.priceValueMinimal}>{item.minPrice}</Text>
                  </View>
               </View>
            </View>
          </BlurView>
        </View>
      </PremiumCard>
    );
  };

  
  const renderCalendarStrip = () => {
      const dates = Array.from({length: 15}, (_, i) => {
         const d = new Date();
         d.setDate(d.getDate() + i);
         return d;
      });
      const tripsOnDate = isLoggedIn ? upcomingTrips.filter(t => {
          const rawDate = t.reservationDate || t.travelDate || t.createdAt;
          if (!rawDate) return false;
          const tDate = new Date(rawDate);
          return tDate.getDate() === selectedDate.getDate() && tDate.getMonth() === selectedDate.getMonth() && tDate.getFullYear() === selectedDate.getFullYear();
      }) : [];

      return (
         <View style={{ alignSelf: 'center', width: width > maxContentWidth ? maxContentWidth : '100%', marginTop: 32, marginBottom: 10 }}>
            <View style={[styles.sectionHeader, { paddingLeft: SPACING }]}>
               <View>
                 <Text style={styles.sectionTitle}>{t('home.calendarTitle')}</Text>
                 <Text style={styles.sectionSubtitle}>{t('home.calendarSubtitle')}</Text>
               </View>
            </View>

            {isLoggedIn ? (
               <>
                 <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingLeft: SPACING, paddingRight: SPACING }}
                    data={dates}
                    keyExtractor={(_, index) => index.toString()}
                    initialNumToRender={5}
                    windowSize={5}
                    renderItem={({ item: d, index }) => {
                       const isSelected = d.getDate() === selectedDate.getDate() && d.getMonth() === selectedDate.getMonth();
                       const hasFlight = upcomingTrips.some(t => {
                           const rawDate = t.reservationDate || t.travelDate || t.createdAt;
                           if (!rawDate) return false;
                           const tDate = new Date(rawDate);
                           return tDate.getDate() === d.getDate() && tDate.getMonth() === d.getMonth() && tDate.getFullYear() === d.getFullYear();
                       });

                       return (
                          <TouchableOpacity 
                             onPress={() => setSelectedDate(d)}
                             style={[
                                styles.dateCard, 
                                {
                                  backgroundColor: Platform.OS === 'android' ? colors.card : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.4)'),
                                  borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'),
                                },
                                isSelected && { 
                                  backgroundColor: colors.primary, 
                                  borderColor: colors.primary,
                                  shadowColor: colors.primary,
                                  shadowOpacity: 0.35,
                                  shadowRadius: 8,
                                  elevation: 4
                                }
                             ]}
                          >
                             <Text style={[styles.dateMonth, isSelected && { color: '#FFF' }]}>{d.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase()}</Text>
                             <Text style={[styles.dateDay, isSelected && { color: '#FFF' }]}>{d.getDate()}</Text>
                             {hasFlight && <View style={[styles.dateDot, isSelected && { backgroundColor: '#FFF' }]} />}
                          </TouchableOpacity>
                       );
                    }}
                 />

                 {tripsOnDate.length > 0 ? (
                     <View style={{ paddingHorizontal: SPACING, marginTop: 20 }}>
                       {tripsOnDate.map((trip, idx) => {
                          const isPaid = trip.status === 'Confirmed' || trip.status === 'Paid' || trip.status === 1;
                          return (
                            <View 
                              key={trip.id ? `${trip.id}-${idx}` : `trip-${idx}`} 
                              style={[
                                styles.tripCard, 
                                {
                                  backgroundColor: Platform.OS === 'android' ? colors.card : (isDark ? 'rgba(30, 41, 59, 0.65)' : 'rgba(255, 255, 255, 0.75)'),
                                  borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'),
                                }
                              ]}
                            >
                                {/* Airline & Status Row */}
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                       <Ionicons name="airplane" size={14} color={colors.primary} />
                                       <Text style={{ fontSize: 12, fontWeight: '800', color: colors.text, letterSpacing: 0.5 }}>ASTRAWINGS</Text>
                                    </View>
                                    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: isPaid ? 'rgba(34, 197, 94, 0.15)' : 'rgba(234, 179, 8, 0.15)' }}>
                                        <Text style={{ fontSize: 10, fontWeight: '800', color: isPaid ? '#22C55E' : '#EAB308' }}>
                                            {isPaid ? t('myTrips.confirmed') : t('myTrips.pending')}
                                        </Text>
                                    </View>
                                </View>

                                {/* Route Info Row */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <View>
                                        <Text style={{ fontSize: 28, fontWeight: '900', color: colors.text }}>{trip.origin || 'UIO'}</Text>
                                        <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: '600' }}>08:30 AM</Text>
                                    </View>
                                    
                                    <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 15 }}>
                                        <Text style={{ fontSize: 10, color: colors.textSecondary, fontWeight: '800', marginBottom: 5 }}>FLIGHT {trip.flightNumber || '---'}</Text>
                                        <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center' }}>
                                           <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border }} />
                                           <View style={{ flex: 1, height: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border }} />
                                           <Ionicons name="airplane" size={16} color={colors.primary} style={{ marginHorizontal: 5 }} />
                                           <View style={{ flex: 1, height: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border }} />
                                           <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border }} />
                                        </View>
                                    </View>

                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={{ fontSize: 28, fontWeight: '900', color: colors.text }}>{trip.destination || 'GYE'}</Text>
                                        <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: '600' }}>10:15 AM</Text>
                                    </View>
                                </View>

                                {/* Bottom Info (Reservation code) */}
                                <View style={{ marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <View>
                                        <Text style={{ fontSize: 10, color: colors.textSecondary, fontWeight: '700' }}>RESERVATION</Text>
                                        <Text style={{ fontSize: 14, color: colors.text, fontWeight: '800' }}>{trip.reservationCode || `#${trip.id}`}</Text>
                                    </View>
                                    <TouchableOpacity 
                                       style={{ backgroundColor: colors.primary, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 12 }}
                                       onPress={() => navigation.navigate('MyTrips' as never)}
                                    >
                                        <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>Ver Viaje</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                          );
                       })}
                     </View>
                 ) : (
                    <View style={{ paddingHorizontal: SPACING, marginTop: 20, alignItems: 'center' }}>
                        <Text style={{ color: colors.textSecondary }}>{t('home.noFlightsScheduled')}</Text>
                    </View>
                 )}
               </>
            ) : (
               <View style={{ paddingHorizontal: SPACING, marginTop: 10, alignItems: 'center' }}>
                   <Text style={{ color: colors.textSecondary }}>{t('home.loginToSeeFlights')}</Text>
               </View>
            )}
         </View>
      );
  };

  const renderPromotionCard = (promo: PromotionDto) => (
      <BlurView 
        key={promo.id}
        intensity={85}
        tint={isDark ? "dark" : "light"}
        style={[
          styles.promoCard, 
          { 
            width: CARD_WIDTH,
            borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(59, 130, 246, 0.4)' : 'rgba(59, 130, 246, 0.2)'),
            backgroundColor: Platform.OS === 'android' ? colors.card : (isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(59, 130, 246, 0.04)'),
            shadowColor: colors.primary,
            shadowOpacity: isDark ? 0.25 : 0.08,
            shadowRadius: 15,
            shadowOffset: { width: 0, height: 6 },
            elevation: Platform.OS === 'android' ? 0 : 4,
            borderWidth: 1,
          }
        ]}
      >
         <View style={[styles.promoHeader, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.08)' }]}>
             <Ionicons name="pricetag" size={20} color={colors.primary} />
             <Text style={[styles.promoCategory, { color: colors.primary }]}>{promo.categoryName}</Text>
         </View>
         <View style={styles.promoBody}>
             <Text style={[styles.promoName, { color: colors.text }]} numberOfLines={2}>{promo.name}</Text>
             <Text style={[styles.promoDesc, { color: colors.textSecondary }]} numberOfLines={2}>{promo.description}</Text>
             <View style={[styles.promoCodeBox, { borderColor: isDark ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.15)', borderWidth: 1 }]}>
                 <Text style={[styles.promoCodeText, { color: colors.primary }]}>{promo.code}</Text>
             </View>
         </View>
      </BlurView>
  );

  const renderPromotionsSection = () => {
      if (promotions.length === 0) return null;
      const filteredPromotions = showActivePromos ? promotions.filter(p => new Date(p.validUntil) >= new Date()) : promotions;

      return (
         <View style={{ alignSelf: 'center', width: width > maxContentWidth ? maxContentWidth : '100%', marginTop: 32, marginBottom: 10 }}>
            <View style={[styles.sectionHeader, { paddingLeft: SPACING }]}>
               <View style={{ flex: 1 }}>
                 <Text style={styles.sectionTitle}>{t('home.promoTitle')}</Text>
                 <Text style={styles.sectionSubtitle}>{t('home.promoSubtitle')}</Text>
               </View>
               <TouchableOpacity onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setShowActivePromos(!showActivePromos); }} style={{ padding: 8, backgroundColor: showActivePromos ? colors.primaryLight : 'transparent', borderRadius: 8, borderWidth: 1, borderColor: colors.primary }}>
                   <Ionicons name={showActivePromos ? "flame" : "time"} size={20} color={colors.primary} />
               </TouchableOpacity>
            </View>
            
            {/* Horizontal List Implementation */}
            <FlatList
               horizontal
               showsHorizontalScrollIndicator={false}
               contentContainerStyle={{ paddingHorizontal: SPACING, gap: 15, paddingBottom: 20 }}
               data={filteredPromotions}
               keyExtractor={(item) => item.id.toString()}
               renderItem={({ item, index }) => (
                  <PremiumCard 
                     delayMs={index * 100}
                     blurIntensity={85}
                     tint={isDark ? "dark" : "light"}
                     style={[
                       styles.promoCard, 
                       { 
                         width: 300, height: 180,
                         borderColor: Platform.OS === 'android' ? colors.border : (isDark ? addOpacity(colors.primary, 0.4) : addOpacity(colors.primary, 0.2)),
                         backgroundColor: Platform.OS === 'android' ? colors.card : (isDark ? addOpacity(colors.primary, 0.08) : addOpacity(colors.primary, 0.04)),
                         borderWidth: 1,
                       }
                     ]}
                     onPress={() => console.log('Promo pressed')}
                  >
                     <View style={[styles.promoHeader, { backgroundColor: isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.08) }]}>
                         <Ionicons name="pricetag" size={18} color={colors.primary} />
                         <Text style={[styles.promoCategory, { color: colors.primary, fontSize: 12 }]}>{item.categoryName}</Text>
                     </View>
                     <View style={styles.promoBody}>
                         <Text style={[styles.promoName, { color: colors.text, fontSize: 20 }]} numberOfLines={2}>{item.name}</Text>
                         <Text style={[styles.promoDesc, { color: colors.textSecondary }]} numberOfLines={2}>{item.description}</Text>
                         <View style={[styles.promoCodeBox, { borderColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.15), borderWidth: 1, marginTop: 10 }]}>
                             <Text style={[styles.promoCodeText, { color: colors.primary, fontSize: 14 }]}>{item.code}</Text>
                         </View>
                     </View>
                  </PremiumCard>
               )}
            />
         </View>
      );
  };

   const renderSplitFlySection = () => {
    return (
      <View style={{ alignSelf: 'center', width: width > maxContentWidth ? maxContentWidth : '100%', marginTop: 32, marginBottom: 10 }}>
        <View style={[styles.sectionHeader, { paddingLeft: SPACING }]}>
           <View>
             <Text style={styles.sectionTitle}>{t('home.astrawingsXTitle')}</Text>
             <Text style={styles.sectionSubtitle}>{t('home.astrawingsXSubtitle')}</Text>
           </View>
        </View>

        <TouchableOpacity 
          style={[styles.splitFlyCard, { marginHorizontal: SPACING }]}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AstraWingsX' as never)}
        >
          <View
            style={[
              styles.splitFlyBlur,
              {
                borderColor: colors.border,
                backgroundColor: colors.card,
                borderWidth: 1,
              }
            ]}
          >
             <View style={styles.splitFlyContent}>
               <View style={[styles.splitFlyIconContainer, { borderColor: colors.primary, backgroundColor: colors.primaryLight }]}>
                  <Text style={{ color: colors.primary, fontSize: 28, fontWeight: '900' }}>X</Text>
               </View>
               <View style={{ flex: 1, marginLeft: 15, paddingRight: 10 }}>
                  <Text style={[styles.splitFlyTitle, { color: colors.text }]}>{t('home.astrawingsXHub')}</Text>
                  <Text style={[styles.splitFlyDesc, { color: colors.textSecondary }]}>{t('home.astrawingsXDesc')}</Text>
               </View>
               <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} style={{ opacity: 0.7 }} />
             </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  const renderReviewCard = (review: typeof mockReviews[0]) => (
    <BlurView 
        key={review.id}
        intensity={80}
        tint={isDark ? "dark" : "light"}
        style={[
          styles.reviewCard, 
          { 
            borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'),
            backgroundColor: Platform.OS === 'android' ? colors.card : (isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.65)'),
            shadowColor: colors.primary,
            shadowOpacity: isDark ? 0.1 : 0.02,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: Platform.OS === 'android' ? 0 : 2,
            borderWidth: 1,
          }
        ]}
    >
        <View style={styles.reviewHeader}>
            <View style={[styles.reviewAvatar, { backgroundColor: colors.primaryLight }]}>
                <Text style={styles.reviewAvatarText}>{review.name.charAt(0)}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.reviewName, { color: colors.text }]}>{review.name}</Text>
                <View style={{ flexDirection: 'row', marginTop: 2 }}>
                    {[...Array(5)].map((_, i) => (
                        <Ionicons 
                            key={i} 
                            name={i < review.rating ? "star" : "star-outline"} 
                            size={12 * textSizeMultiplier} 
                            color={colors.primary} 
                        />
                    ))}
                </View>
            </View>
        </View>
        <Text style={[styles.reviewText, { color: colors.textSecondary }]} numberOfLines={4}>{review.text}</Text>
    </BlurView>
  );

  return (
    <MainLayout 
      title="" 
      transparentNavbar={true} 
    >
      <RNStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Gradient for StatusBar Visibility */}
      <View style={styles.statusBarOverlay}>
         <LinearGradient 
             colors={['rgba(0,0,0,0.6)', 'transparent']} 
             style={StyleSheet.absoluteFillObject} 
         />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        bounces={false} 
        overScrollMode="never"
        contentContainerStyle={{ paddingBottom: 0 }}
      >
        <View style={{ minHeight: HERO_HEIGHT }}>
          <View style={{ width: '100%', flex: 1 }}>
            <Image
              source={require('../../../assets/images/Boeing 787-9 Dreamliner.png')}
              style={StyleSheet.absoluteFillObject}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            {/* Smoother minimalist gradient that blends into the background color */}
            <LinearGradient 
                colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)', isDark ? '#0F172A' : '#F8FAFC']} 
                locations={[0, 0.6, 1]}
                style={[styles.heroGradient, { paddingTop: insets.top + 80, paddingBottom: 40 }]}
            >
               {/* 1. Mensaje de Bienvenida (Contexto) */}
               <View style={{ marginBottom: 32, paddingHorizontal: SPACING, alignSelf: 'center', width: width > maxContentWidth ? maxContentWidth : '100%' }}>
                   <Text style={styles.welcomeText}>
                       {userName ? `${t('home.welcome')} ${userName}` : t('home.welcomeSub')}
                   </Text>
                   <Text style={styles.subWelcome}>{t('home.whereTo')}</Text>
               </View>

               {/* 2. Buscador de Vuelos (Acción Principal) */}
               <View 
                   style={[
                       styles.searchContainer, 
                       { 
                         width: width > maxContentWidth ? maxContentWidth : width - (SPACING * 2),
                         alignSelf: 'center',
                         backgroundColor: colors.card,
                         borderColor: colors.border,
                       }
                   ]}
               >
                 <View style={styles.tabsRow}>
                   <TouchableOpacity 
                     onPress={() => setTripType('round')} 
                     style={[
                       styles.tab, 
                       {
                         backgroundColor: Platform.OS === 'android' ? colors.background : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'),
                         borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'),
                       },
                       tripType === 'round' && {
                         backgroundColor: isDark ? addOpacity(colors.primary, 0.18) : addOpacity(colors.primary, 0.12),
                         borderColor: colors.primary,
                       }
                     ]}
                   >
                     <Text style={[styles.tabText, tripType === 'round' && { color: colors.primary }]}>{t('home.roundTrip')}</Text>
                   </TouchableOpacity>
                   <TouchableOpacity 
                     onPress={() => setTripType('one')} 
                     style={[
                       styles.tab, 
                       {
                         backgroundColor: Platform.OS === 'android' ? colors.background : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'),
                         borderColor: Platform.OS === 'android' ? colors.border : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'),
                       },
                       tripType === 'one' && {
                         backgroundColor: isDark ? addOpacity(colors.primary, 0.18) : addOpacity(colors.primary, 0.12),
                         borderColor: colors.primary,
                       }
                     ]}
                   >
                     <Text style={[styles.tabText, tripType === 'one' && { color: colors.primary }]}>{t('home.oneWay')}</Text>
                   </TouchableOpacity>
                 </View>

                 <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: 15 }}>
                     <View style={{ flex: isTablet ? 1 : undefined }}>
                         <CustomInputSelect 
                           label="DESDE" 
                           value={originCode} 
                           onChange={setOriginCode} 
                           options={airportOptions} 
                           icon="airplane" 
                         />
                     </View>
                     
                     <View style={{ flex: isTablet ? 1 : undefined }}>
                         <CustomInputSelect 
                           label="HACIA" 
                           value={destinationCode} 
                           onChange={setDestinationCode} 
                           options={airportOptions} 
                           icon="location" 
                         />
                     </View>
                     
                     <View style={{ flex: isTablet ? 1 : undefined }}>
                         <CustomDatePicker 
                             label="FECHA DE SALIDA"
                             value={date}
                             onChange={setDate}
                             minimumDate={new Date()}
                         />
                     </View>
                 </View>

                 <View style={{ marginTop: 24 }}>
                     <PremiumButton onPress={handleSearch} title={t('explore.search')} variant="primary" colors={{ primary: colors.primary, background: colors.text, border: colors.border, text: colors.background }}>
                       <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <Text style={{ color: colors.background, fontSize: 16, fontWeight: '800' }}>{t('explore.search')}</Text>
                          <Ionicons name="search" size={20} color={colors.background} />
                       </View>
                     </PremiumButton>
                 </View>
               </View>
            </LinearGradient>
          </View>
        </View>


        {renderCalendarStrip()}
        {renderSplitFlySection()}
        {renderPromotionsSection()}

        {/* 3. Tarjetas de promociones/destinos */}
        <View style={{ 
            alignSelf: 'center', 
            width: width > maxContentWidth ? maxContentWidth : '100%',
            marginTop: 32, 
            marginBottom: 32 
        }}>
          <View style={[styles.sectionHeader, { paddingLeft: SPACING }]}>
             <View>
               <Text style={styles.sectionTitle}>{t('home.popularRoutes')}</Text>
               <Text style={styles.sectionSubtitle}>{t('home.exploreTitle')}</Text>
             </View>
          </View>

          {/* Horizontal Grid Implementation for Routes */}
          <FlatList
             horizontal
             showsHorizontalScrollIndicator={false}
             contentContainerStyle={{ paddingHorizontal: SPACING, gap: 15, paddingBottom: 20 }}
             data={featuredRoutes}
             keyExtractor={(item) => item.routeId.toString()}
             renderItem={({ item, index }) => (
                <View style={{ width: 280 }}>
                  <PremiumCard 
                      delayMs={index * 100}
                      useBlur={false}
                      style={[styles.storyCard, { width: '100%', height: 340 }]} 
                      onPress={() => {
                          setOriginCode(item.originCode);
                          setDestinationCode(item.destinationCode);
                      }}
                  >
                    <Image 
                      source={{ uri: item.imageUri }} 
                      style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={200}
                    />
                    <View style={styles.routeCardFloatingOverlay}>
                      <BlurView
                        intensity={85}
                        tint="dark"
                        style={[styles.routeCardBlur, { padding: 20 }]}
                      >
                        <View style={styles.cardContent}>
                           <View style={{ flex: 1 }}>
                               <Text style={[styles.cardCityMinimal, { fontSize: 24, color: '#FFF' }]} numberOfLines={1}>{item.destinationCity}</Text>
                               <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0.9, marginTop: 4}}>
                                  <Text style={[styles.cardCodeMinimal, { fontSize: 14, color: '#E2E8F0' }]}>{item.originCode}</Text>
                                  <Ionicons name="airplane" size={14} color="#FFF" />
                                  <Text style={[styles.cardCodeMinimal, { fontSize: 14, color: '#E2E8F0' }]}>{item.destinationCode}</Text>
                               </View>
                           </View>
                           <View style={{alignItems: 'flex-start', marginTop: 20}}>
                              <Text style={[styles.priceLabelMinimal, { color: 'rgba(255,255,255,0.7)' }]}>{t('home.from')}</Text>
                              <View style={{flexDirection: 'row', alignItems: 'baseline'}}>
                                  <Text style={[styles.priceSymbolMinimal, { fontSize: 18, color: '#FFF' }]}>$</Text>
                                  <Text style={[styles.priceValueMinimal, { fontSize: 28, color: '#FFF', fontWeight: '900' }]}>{item.minPrice}</Text>
                              </View>
                           </View>
                        </View>
                      </BlurView>
                    </View>
                  </PremiumCard>
                </View>
             )}
          />
        </View>



        <Footer /> 
      </ScrollView>
    </MainLayout>
  );
}

const getStyles = (colors: ThemeColors, tm: number) => StyleSheet.create({
  statusBarOverlay: { position: 'absolute', top: 0, width: '100%', height: 120, zIndex: 10, pointerEvents: 'none' },

  heroGradient: { flex: 1, justifyContent: 'flex-start' },
  welcomeText: { fontSize: 36 * tm, fontWeight: '900', color: '#FFF', lineHeight: 42 * tm, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 15 },
  subWelcome: { fontSize: 18 * tm, color: 'rgba(255,255,255,0.9)', marginTop: 8, fontWeight: '600' },

  searchContainer: { marginHorizontal: SPACING, borderRadius: BORDER_RADIUS, padding: 25, overflow: 'hidden', borderWidth: 1 },
  tabsRow: { flexDirection: 'row', marginBottom: 20, gap: 15 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  activeTab: { backgroundColor: colors.primaryLight },
  tabText: { fontSize: 13 * tm, color: colors.textSecondary, fontWeight: '700' },
  activeTabText: { color: colors.primary },
  
  searchButtonFull: { 
    marginTop: 20, height: 54, borderRadius: 16, overflow: 'hidden',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 
  },
  searchButtonGradient: {
    flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  searchButtonFullText: { color: '#FFF', fontSize: 16 * tm, fontWeight: '800' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: SPACING, marginBottom: 20 },
  sectionTitle: { fontSize: 22 * tm, fontWeight: '800', color: colors.text },
  sectionSubtitle: { fontSize: 14 * tm, color: colors.textSecondary, fontWeight: '500', marginTop: 4 },

  storyCard: { 
    borderRadius: 24, overflow: 'hidden',
    backgroundColor: colors.card, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 5
  },
  routeCardFloatingOverlay: {
    position: 'absolute', bottom: 12, left: 12, right: 12, height: 75,
  },
  routeCardBlur: {
    flex: 1, borderRadius: 20, overflow: 'hidden', padding: 12, justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cardImageBg: { flex: 1, justifyContent: 'flex-end' },
  cardGradient: { height: '60%', justifyContent: 'flex-end', padding: 20 },
  cardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardCityMinimal: { color: '#FFF', fontSize: 20 * tm, fontWeight: '800', marginBottom: 2 },
  cardCodeMinimal: { color: '#FFF', fontWeight: '600', fontSize: 11 * tm },
  priceLabelMinimal: { color: 'rgba(255,255,255,0.8)', fontSize: 9 * tm, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  priceSymbolMinimal: { fontSize: 13 * tm, color: '#FFF', marginRight: 2, fontWeight: '700' },
  priceValueMinimal: { fontSize: 24 * tm, fontWeight: '900', color: '#FFF' },

  dateCard: { width: 60, height: 80, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 10, borderWidth: 1 },
  dateMonth: { fontSize: 12 * tm, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 },
  dateDay: { fontSize: 20 * tm, fontWeight: '900', color: colors.text },
  dateDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, position: 'absolute', bottom: 8 },

  tripCard: { padding: 20, borderRadius: 20, borderWidth: 1, borderLeftWidth: 4, marginBottom: 10 },
  tripRoute: { fontSize: 18 * tm, fontWeight: '800', marginBottom: 4 },
  tripCode: { fontSize: 13 * tm, color: colors.textSecondary, fontWeight: '600' },

  promoCard: { borderRadius: 24, overflow: 'hidden', height: 210, justifyContent: 'space-between' },
  promoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 20, paddingBottom: 10 },
  promoCategory: { fontSize: 12 * tm, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  promoBody: { padding: 20, paddingTop: 0 },
  promoName: { fontSize: 22 * tm, fontWeight: '900', marginBottom: 8, lineHeight: 28 * tm },
  promoDesc: { fontSize: 14 * tm, marginBottom: 20 },
  promoCodeBox: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 12, alignSelf: 'flex-start' },
  promoCodeText: { fontSize: 16 * tm, fontWeight: '800', letterSpacing: 2 },
  reviewCard: { width: 280, height: 180, borderRadius: 20, padding: 20 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  reviewAvatarText: { color: colors.primary, fontSize: 18 * tm, fontWeight: '800' },
  reviewName: { fontSize: 15 * tm, fontWeight: '700' },
  reviewText: { fontSize: 14 * tm, lineHeight: 20 * tm },
  splitFlyCard: { borderRadius: 24, overflow: 'hidden', shadowColor: '#A855F7', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 15, elevation: 8 },
  splitFlyBlur: { padding: 20, borderRadius: 24, overflow: 'hidden' },
  splitFlyGradient: { padding: 20 },
  splitFlyContent: { flexDirection: 'row', alignItems: 'center' },
  splitFlyIconContainer: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  splitFlyTitle: { fontSize: 18 * tm, fontWeight: '800', marginBottom: 4 },
  splitFlyDesc: { fontSize: 13 * tm, lineHeight: 18 * tm }
});