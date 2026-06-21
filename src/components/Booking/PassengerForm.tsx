import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PassengerDto } from '../../types/booking.types';
import { CustomInputSelect } from '../ui/CustomInputSelect';
import { CustomDatePicker } from '../ui/CustomDatePicker'; 
import { COUNTRY_OPTIONS } from '../../utils/countries';
import * as Haptics from 'expo-haptics';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';

interface PassengerFormProps {
  index: number;
  passengerData: PassengerDto;
  onUpdate: (field: keyof PassengerDto, value: any) => void;
}

export const PassengerForm = ({ index, passengerData, onUpdate }: PassengerFormProps) => {
  const isPrimary = index === 0;
  const { isTablet } = useResponsiveLayout();
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  const handleNameChange = (field: keyof PassengerDto, text: string) => {
    Haptics.selectionAsync();
    const cleanText = text.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    onUpdate(field, cleanText);
  };

  const handleDocChange = (text: string) => {
    Haptics.selectionAsync();
    const cleanText = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    onUpdate('documentNumber', cleanText);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{flexDirection:'row', alignItems:'center', gap: 10}}>
            <View style={styles.iconCircle}><Ionicons name="person" size={16} color={colors.primary} /></View>
            <Text style={styles.passengerTitle}>PASAJERO {index + 1}</Text>
        </View>
        {isPrimary && (<View style={styles.primaryBadge}><Text style={styles.primaryText}>PRINCIPAL</Text></View>)}
      </View>

      {/* Título y Género */}
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
            <CustomInputSelect 
                label="Título" value={passengerData.title} onChange={(v) => onUpdate('title', v)}
                options={[{ label: 'Sr. (Mr)', value: 'Mr' }, { label: 'Sra. (Mrs)', value: 'Mrs' }, { label: 'Srta. (Ms)', value: 'Ms' }]}
            />
        </View>
        <View style={{ flex: 1 }}>
            <CustomInputSelect 
                label="Género" value={passengerData.gender} onChange={(v) => onUpdate('gender', v)}
                options={[{ label: 'Masculino', value: 'Male' }, { label: 'Femenino', value: 'Female' }]}
            />
        </View>
      </View>

      {/* Nombres y Apellidos */}
      <View style={isTablet ? styles.row : {}}>
        <View style={isTablet ? { flex: 1 } : styles.inputSpacing}>
          <View style={styles.inputContainer}>
              <Text style={styles.innerLabel}>Nombres *</Text>
              <TextInput 
                style={styles.innerInput} placeholder="Ej: Juan Andrés" placeholderTextColor={colors.textSecondary}
                value={passengerData.firstName} onChangeText={(t) => handleNameChange('firstName', t)}
              />
          </View>
        </View>
        <View style={isTablet ? { flex: 1 } : styles.inputSpacing}>
          <View style={styles.inputContainer}>
              <Text style={styles.innerLabel}>Apellidos *</Text>
              <TextInput 
                style={styles.innerInput} placeholder="Ej: Pérez García" placeholderTextColor={colors.textSecondary}
                value={passengerData.lastName} onChangeText={(t) => handleNameChange('lastName', t)}
              />
          </View>
        </View>
      </View>

      {/* Fecha Nacimiento y Nacionalidad */}
      <View style={styles.row}>
         <View style={{ flex: 1 }}>
             <CustomDatePicker
                label="F. Nacimiento"
                value={passengerData.dateOfBirth || new Date(2000, 0, 1)}
                onChange={(d) => onUpdate('dateOfBirth', d)}
             />
         </View>
         <View style={{ flex: 1 }}>
            <CustomInputSelect 
                label="Nacionalidad" value={passengerData.nationality} onChange={(v) => onUpdate('nationality', v)}
                options={COUNTRY_OPTIONS}
            />
         </View>
      </View>

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>DOCUMENTO DE IDENTIDAD</Text>

      {/* Documento */}
      <View style={styles.row}>
         <View style={{ flex: 1 }}>
            <CustomInputSelect 
                label="Tipo Doc." value={passengerData.documentType} onChange={(v) => onUpdate('documentType', v)}
                options={[{ label: 'Pasaporte', value: 'Passport' }, { label: 'Cédula / DNI', value: 'NationalId' }]}
            />
         </View>
         <View style={{ flex: 1.5 }}>
             <View style={styles.inputContainer}>
                  <Text style={styles.innerLabel}>Número de Documento *</Text>
                  <TextInput 
                    style={styles.innerInput} placeholder="Ej: A1234567" placeholderTextColor={colors.textSecondary}
                    value={passengerData.documentNumber} onChangeText={handleDocChange} maxLength={15}
                  />
              </View>
         </View>
      </View>

      <View style={styles.inputSpacing}>
         <CustomDatePicker
            label="Fecha de Vencimiento *"
            value={passengerData.documentExpiryDate || new Date()}
            onChange={(d) => onUpdate('documentExpiryDate', d)}
         />
      </View>

    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  card: { 
    backgroundColor: colors.card, 
    borderRadius: 24, 
    padding: 24, 
    marginBottom: 20, 
    borderWidth: 1,
    borderColor: colors.border
  },
  headerRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border, 
    paddingBottom: 15 
  },
  iconCircle: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    backgroundColor: isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.08), 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  passengerTitle: { fontSize: 14, fontWeight: '900', color: colors.text, letterSpacing: 0.5 },
  primaryBadge: { 
    backgroundColor: isDark ? addOpacity(colors.success, 0.12) : addOpacity(colors.success, 0.08), 
    paddingHorizontal: 10, 
    paddingVertical: 4, 
    borderRadius: 8, 
    borderWidth: 1, 
    borderColor: isDark ? addOpacity(colors.success, 0.3) : addOpacity(colors.success, 0.2) 
  },
  primaryText: { color: colors.success, fontSize: 10, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 12, marginBottom: 15 }, 
  inputSpacing: { marginBottom: 15 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 15 },
  sectionTitle: { fontSize: 11, fontWeight: '900', color: colors.textSecondary, marginBottom: 15, letterSpacing: 1 },
  inputContainer: { 
    backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC', 
    borderRadius: 16, 
    borderWidth: 1, 
    borderColor: colors.border, 
    height: 60, 
    paddingHorizontal: 12, 
    justifyContent: 'center' 
  },
  innerLabel: { fontSize: 10, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 2 },
  innerInput: { fontSize: 15, fontWeight: '600', color: colors.text, padding: 0, height: 24 }
});