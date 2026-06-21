import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SeatDto, SeatMapResponse } from '../../types/seat.types';
import { seatService } from '../../api/seatService';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';

interface SeatMapProps {
  flightId: number;
  selectedSeats: SeatDto[];
  onSeatSelect: (seat: SeatDto) => void;
}

export const SeatMap = ({ flightId, selectedSeats, onSeatSelect }: SeatMapProps) => {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const [loading, setLoading] = useState(true);
  const [mapData, setMapData] = useState<SeatMapResponse | null>(null);

  useEffect(() => {
    loadSeatMap();
  }, [flightId]);

  const loadSeatMap = async () => {
    try {
      setLoading(true);
      const data = await seatService.getSeatMap(flightId);
      setMapData(data);
    } catch (error) {
      console.error("Error cargando mapa:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSeatStyle = (seat: SeatDto) => {
    const isSelected = selectedSeats.some(s => s.id === seat.id);
    
    let style: any = { ...styles.seat };
    let textStyle: any = { ...styles.seatText };
    let iconColor = isDark ? 'rgba(255,255,255,0.3)' : '#CBD5E1';

    if (!seat.isAvailable) {
        style = { ...style, ...styles.seatOccupied };
        textStyle = { ...textStyle, color: isDark ? 'rgba(255,255,255,0.2)' : '#A0AEC0' };
        iconColor = isDark ? 'rgba(255,255,255,0.2)' : '#A0AEC0';
    } else if (isSelected) {
        style = { ...style, ...styles.seatSelected };
        textStyle = { ...textStyle, color: '#FFF' };
        iconColor = '#FFF';
    } else if (seat.cabinClass === 'Business') {
        style = { 
          ...style, 
          borderColor: isDark ? '#A78BFA' : '#7C3AED', 
          backgroundColor: isDark ? 'rgba(124, 58, 237, 0.2)' : '#F3E8FF' 
        };
        textStyle = { ...textStyle, color: isDark ? '#A78BFA' : '#7C3AED' };
    } else if (seat.isExitRow) {
        style = { ...style, borderColor: '#F59E0B' };
    }

    return { container: style, text: textStyle, isSelected };
  };

  if (loading) return <ActivityIndicator style={{marginTop: 50}} size="large" color={colors.primary} />;
  if (!mapData) return <Text style={styles.errorText}>Mapa no disponible</Text>;

  return (
    <View style={styles.container}>
      {/* Scroll del Avión */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
      >
        
        {/* CABINA DEL PILOTO */}
        <View style={styles.cockpitContainer}>
            <View style={styles.cockpitWindow} />
            <Ionicons name="airplane" size={24} color={isDark ? 'rgba(255,255,255,0.3)' : '#CBD5E1'} style={{marginTop: -10}} />
        </View>

        {/* FUSELAJE (Cuerpo del avión) */}
        <View style={styles.fuselage}>
            
            {mapData.rows.map((row) => {
              // Detectar si es salida de emergencia (si algún asiento de la fila lo es)
              const isExitRow = row.seats.some(s => s?.isExitRow);

              return (
                <View key={row.rowNumber}>
                    
                    {/* INDICADOR SALIDA DE EMERGENCIA */}
                    {isExitRow && (
                        <View style={styles.exitRowMarker}>
                            <Text style={styles.exitText}>SALIDA DE EMERGENCIA</Text>
                            <Ionicons name="exit-outline" size={16} color="#EF4444" />
                        </View>
                    )}

                    <View style={[styles.rowContainer, isExitRow && { marginTop: 15, marginBottom: 15 }]}>
                        
                        {/* VENTANA IZQUIERDA */}
                        <View style={styles.window} />

                        {/* Asientos */}
                        <View style={styles.seatsRow}>
                            {row.seats.map((seat, index) => {
                                if (!seat) return <View key={`aisle-${index}`} style={styles.aisle}><Text style={styles.rowNumber}>{row.rowNumber}</Text></View>;

                                const { container, text } = getSeatStyle(seat);

                                return (
                                    <TouchableOpacity
                                        key={seat.id}
                                        style={container}
                                        onPress={() => seat.isAvailable && onSeatSelect(seat)}
                                        disabled={!seat.isAvailable}
                                        activeOpacity={0.8}
                                    >
                                        <View style={styles.seatHeadrest} />
                                        <Text style={text}>{seat.columnLetter}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* VENTANA DERECHA */}
                        <View style={styles.window} />
                    
                    </View>
                </View>
              );
            })}
        </View>
      </ScrollView>

      {/* LEYENDA FLOTANTE */}
      <View style={styles.legendOverlay}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#FFF', borderColor: isDark ? colors.border : '#CBD5E1', borderWidth: 1 }]} />
          <Text style={styles.legendText}>Libre</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : '#E2E8F0' }]} />
          <Text style={styles.legendText}>Ocupado</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <Text style={styles.legendText}>Tuyo</Text>
        </View>
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingVertical: 40, alignItems: 'center' },
  errorText: { textAlign: 'center', marginTop: 50, color: colors.danger },

  // CABINA
  cockpitContainer: {
    width: 160, height: 100,
    backgroundColor: isDark ? colors.card : '#FFF',
    borderTopLeftRadius: 80, borderTopRightRadius: 80,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: colors.border, borderBottomWidth: 0,
    zIndex: 10, marginBottom: -5
  },
  cockpitWindow: {
    width: 80, height: 40,
    backgroundColor: isDark ? colors.primary : '#3B82F6',
    borderTopLeftRadius: 40, borderTopRightRadius: 40,
    opacity: 0.3, marginBottom: 10
  },

  // FUSELAJE
  fuselage: {
    backgroundColor: isDark ? colors.card : '#FFF',
    paddingVertical: 30, paddingHorizontal: 15,
    borderRadius: 30,
    borderWidth: 4, borderColor: colors.border,
    minWidth: '85%',
    alignItems: 'center'
  },

  // FILAS
  rowContainer: { 
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', 
      marginBottom: 10, width: '100%', position: 'relative' 
  },
  
  // VENTANAS
  window: {
    width: 6, height: 25, backgroundColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.15), borderRadius: 3, marginHorizontal: 8
  },

  // SALIDA EMERGENCIA
  exitRowMarker: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    marginBottom: 10, paddingVertical: 4, backgroundColor: isDark ? addOpacity(colors.danger, 0.1) : addOpacity(colors.danger, 0.05), width: '100%'
  },
  exitText: { color: colors.danger, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },

  // ASIENTOS
  seatsRow: { flexDirection: 'row', gap: 6 },
  aisle: { width: 30, alignItems: 'center', justifyContent: 'center' },
  rowNumber: { fontSize: 10, color: colors.textSecondary, fontWeight: 'bold' },

  seat: {
    width: 38, height: 44,
    borderRadius: 8,
    justifyContent: 'flex-end', alignItems: 'center',
    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
    borderWidth: 1, borderColor: isDark ? colors.border : '#E2E8F0',
    paddingBottom: 6
  },
  seatHeadrest: {
    position: 'absolute', top: -2, width: '80%', height: 6,
    backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0', borderRadius: 4
  },
  seatOccupied: { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F1F5F9', borderColor: 'transparent', shadowOpacity: 0 },
  seatSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  seatText: { fontSize: 12, fontWeight: '700', color: colors.text },

  // LEYENDA
  legendOverlay: {
    position: 'absolute', top: 20, right: 20,
    backgroundColor: isDark ? 'rgba(18, 18, 18, 0.95)' : 'rgba(255,255,255,0.95)',
    borderWidth: 1, borderColor: colors.border,
    padding: 10, borderRadius: 12
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 5, gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 4 },
  legendText: { fontSize: 10, fontWeight: '600', color: colors.textSecondary }
});