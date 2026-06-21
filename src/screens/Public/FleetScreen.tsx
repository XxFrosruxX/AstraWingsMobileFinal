import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image, ImageSourcePropType, StatusBar as RNStatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { aircraftService } from '../../api/aircraftService';
import { AircraftDto } from '../../types/fleet.types';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

import MainLayout from '../../components/MainLayout';
import Footer from '../../components/Footer';
import { useTranslation } from 'react-i18next';
import { PressableScale } from '../../components/ui/PressableScale';

const getAircraftImage = (modelName: string): ImageSourcePropType => {
  const name = modelName ? modelName.toLowerCase() : '';
  if (name.includes('787') || name.includes('dreamliner')) return require('../../../assets/images/Boeing 787-9 Dreamliner.png');
  if (name.includes('737')) return require('../../../assets/images/Boeing 737-800.png'); 
  if (name.includes('320') || name.includes('airbus')) return require('../../../assets/images/Airbus A320neo.png'); 
  return require('../../../assets/images/A350-900.png');
};

export default function FleetScreen() {
  const { showLoading, hideLoading } = useLoading();
  const { colors, isDark, textSizeMultiplier } = useTheme();
  const styles = getStyles(colors, isDark, textSizeMultiplier);
  const { t } = useTranslation();

  const [fleet, setFleet] = useState<AircraftDto[]>([]);

  const loadFleet = useCallback(async () => {
    showLoading();
    try {
      const data = await aircraftService.getAll();
      setFleet(data);
    } catch (error) {
      console.error(error);
    } finally {
      hideLoading();
    }
  }, [showLoading, hideLoading]);

  useEffect(() => {
    loadFleet();
  }, [loadFleet]);

  const renderStatsHeader = () => (
    <View style={{ marginTop: 24, marginBottom: 24, paddingHorizontal: 20 }}>
      <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
        {t('fleet.subtitle')}
      </Text>
      
      <View style={[styles.summaryRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
         <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: colors.text }]}>{fleet.length}</Text>
            <Text style={styles.summaryLabel}>{t('fleet.aircrafts')}</Text>
         </View>
         <View style={[styles.dividerV, { backgroundColor: colors.border }]} />
         <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: colors.text }]}>4.5</Text>
            <Text style={styles.summaryLabel}>{t('fleet.avgAge')}</Text>
         </View>
         <View style={[styles.dividerV, { backgroundColor: colors.border }]} />
         <View style={styles.summaryItem}>
            <Ionicons name="wifi" size={18} color={colors.primary} style={{ marginBottom: 2 }} />
            <Text style={styles.summaryLabel}>{t('fleet.wifi')}</Text>
         </View>
      </View>
    </View>
  );

  const renderAircraftCard = ({ item, index }: { item: AircraftDto; index: number }) => {
    const isActive = (item.status?.toUpperCase() || '') === 'ACTIVE';
    const localImage = getAircraftImage(item.model);

    return (
      <Animated.View
        entering={FadeInDown.delay(index * 60).duration(400).springify()}
        style={{ width: '100%' }}
      >
        <PressableScale
          activeScale={0.97}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.imageWrapper}>
             <Image source={localImage} style={styles.cardImage} resizeMode="cover" />
             <View style={styles.imageOverlay} />
             
             <View style={[styles.statusBadge, { 
                backgroundColor: colors.card, 
                borderColor: isActive ? '#10B981' : '#F59E0B',
                borderWidth: 1
             }]}>
                <Text style={[styles.statusText, { color: isActive ? '#10B981' : '#F59E0B' }]}>
                   {isActive ? t('fleet.statusActive') : t('fleet.statusMaintenance')}
                </Text>
             </View>
          </View>

          <View style={styles.cardBody}>
             <View style={styles.titleRow}>
                <View style={{ flex: 1 }}>
                   <Text style={[styles.manufacturer, { color: colors.primary }]}>
                      {item.manufacturer || 'AstraWings'}
                   </Text>
                   <Text style={[styles.modelName, { color: colors.text }]}>
                      {item.model}
                   </Text>
                </View>
                <View style={[styles.regBadge, { borderColor: colors.border, backgroundColor: colors.background }]}>
                   <Text style={[styles.regText, { color: colors.textSecondary }]}>
                      {item.registrationNumber}
                   </Text>
                </View>
             </View>

             <View style={[styles.hr, { backgroundColor: colors.border }]} />

             {/* Bento Grid layout for specs */}
             <View style={styles.specsBentoContainer}>
                <View style={[styles.specBentoBox, { backgroundColor: colors.background }]}>
                   <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                   <View style={styles.specBentoTexts}>
                      <Text style={[styles.specBentoValue, { color: colors.text }]}>
                         {item.totalCapacity}
                      </Text>
                      <Text style={styles.specBentoLabel}>{t('fleet.pax')}</Text>
                   </View>
                </View>

                <View style={[styles.specBentoBox, { backgroundColor: colors.background }]}>
                   <Ionicons name="briefcase-outline" size={16} color={colors.textSecondary} />
                   <View style={styles.specBentoTexts}>
                      <Text style={[styles.specBentoValue, { color: colors.text }]}>
                         {item.businessSeats}
                      </Text>
                      <Text style={styles.specBentoLabel}>{t('fleet.business')}</Text>
                   </View>
                </View>

                <View style={[styles.specBentoBox, { backgroundColor: colors.background }]}>
                   <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                   <View style={styles.specBentoTexts}>
                      <Text style={[styles.specBentoValue, { color: colors.text }]}>
                         {item.yearManufactured}
                      </Text>
                      <Text style={styles.specBentoLabel}>Año</Text>
                   </View>
                </View>
             </View>
          </View>
        </PressableScale>
      </Animated.View>
    );
  };

  return (
    <MainLayout title={t('fleet.title')}>
      <RNStatusBar 
        barStyle={isDark ? "light-content" : "dark-content"} 
        backgroundColor="transparent" 
        translucent 
      />

      <FlatList
        data={fleet}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => renderAircraftCard({ item, index })}
        ListHeaderComponent={renderStatsHeader}
        ListFooterComponent={<Footer />}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      />
    </MainLayout>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean, tm: number) => StyleSheet.create({
  pageSubtitle: { textAlign: 'center', fontSize: 13 * tm, marginBottom: 15, letterSpacing: 0.5 },
  summaryRow: { 
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', 
    padding: 18, borderRadius: 12, borderWidth: 1,
  },
  summaryItem: { alignItems: 'center' },
  summaryVal: { fontSize: 18 * tm, fontWeight: '800', fontFamily: 'monospace' },
  summaryLabel: { fontSize: 9 * tm, color: colors.textSecondary, fontWeight: '700', marginTop: 4, letterSpacing: 1, textTransform: 'uppercase' },
  dividerV: { width: 1, height: 25 },

  card: { 
    borderRadius: 16, 
    marginBottom: 24, 
    marginHorizontal: 20, 
    borderWidth: 1,
    overflow: 'hidden'
  },
  imageWrapper: { height: 180, width: '100%', position: 'relative' },
  cardImage: { width: '100%', height: '100%' },
  imageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(9, 13, 22, 0.05)' },
  
  statusBadge: { 
    position: 'absolute', top: 12, right: 12, 
    paddingHorizontal: 10, paddingVertical: 4, 
    borderRadius: 6 
  },
  statusText: { fontSize: 9 * tm, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },

  cardBody: { padding: 20 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  manufacturer: { fontSize: 10 * tm, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 4 },
  modelName: { fontSize: 20 * tm, fontWeight: '700', letterSpacing: -0.5 },
  
  regBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  regText: { fontSize: 11 * tm, fontWeight: '700', fontFamily: 'monospace' },

  hr: { height: 1, marginVertical: 18 },

  specsBentoContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    gap: 8 
  },
  specBentoBox: { 
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center', 
    gap: 8,
    padding: 10,
    borderRadius: 8,
  },
  specBentoTexts: {
    flexDirection: 'column',
  },
  specBentoValue: { 
    fontSize: 12 * tm, 
    fontWeight: '800', 
    fontFamily: 'monospace' 
  },
  specBentoLabel: { 
    fontSize: 8 * tm, 
    color: colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
});