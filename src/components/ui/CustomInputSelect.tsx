import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Modal, 
  FlatList, Platform, Pressable 
} from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressPhysics } from '../../hooks/useEmilAnimations';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

// Definimos las opciones
interface Option {
  label: string;
  value: string;
}

interface CustomInputSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  // ✅ AGREGADO: Propiedad opcional para el icono
  icon?: keyof typeof Ionicons.glyphMap; 
}

export const CustomInputSelect = ({ 
  label, 
  value, 
  onChange, 
  options, 
  icon // Recibimos el icono
}: CustomInputSelectProps) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [visible, setVisible] = useState(false);

  // Buscamos la etiqueta actual para mostrarla (Ej: "UIO" en vez de "Quito")
  // O mostramos el value si no encontramos coincidencia
  const selectedOption = options.find(o => o.value === value);
  const displayText = selectedOption ? selectedOption.label : value || "Seleccionar";

  const { animatedStyle, onPressIn, onPressOut } = usePressPhysics(0.97);

  return (
    <>
      <Pressable 
        onPress={() => setVisible(true)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <Animated.View style={[styles.container, animatedStyle]}>
          {/* ✅ RENDERIZADO DEL ICONO (Si existe) */}
          {icon && (
              <View style={styles.iconBox}>
                  <Ionicons name={icon} size={20} color={colors.primary} />
              </View>
          )}

          <View style={styles.textContainer}>
              <Text style={styles.label}>{label}</Text>
              <View style={styles.valueRow}>
                  <Text style={styles.valueText} numberOfLines={1}>
                      {displayText}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={colors.icon} />
              </View>
          </View>
        </Animated.View>
      </Pressable>

      {/* MODAL DE SELECCIÓN (Estilo iOS) */}
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header del Modal */}
            <View style={styles.modalHeader}>
                <View style={styles.dragBar} />
                <View style={styles.headerRow}>
                    <Text style={styles.modalTitle}>Seleccionar {label}</Text>
                    <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
                        <Ionicons name="close" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Lista de Opciones */}
            <FlatList 
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                    <TouchableOpacity 
                        style={[styles.optionItem, isSelected && styles.optionSelected]}
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            onChange(item.value);
                            setVisible(false);
                        }}
                    >
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                            {item.label}
                        </Text>
                        {isSelected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                    </TouchableOpacity>
                );
              }}
              contentContainerStyle={{ paddingBottom: 40 }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 60, // Altura fija para consistencia
  },
  
  // Estilos del Icono
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
    marginRight: 5,
    flex: 1,
  },

  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingTop: 10,
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  dragBar: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    marginBottom: 15,
  },
  headerRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  closeBtn: {
    padding: 5,
    backgroundColor: colors.background,
    borderRadius: 20,
  },

  // LIST ITEMS
  optionItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionSelected: {
    backgroundColor: colors.primaryLight,
  },
  optionText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
});