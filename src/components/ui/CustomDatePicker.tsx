import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Modal, Platform, TouchableWithoutFeedback 
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

interface CustomDatePickerProps {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
}

export const CustomDatePicker = ({ 
  label, value, onChange, minimumDate, maximumDate 
}: CustomDatePickerProps) => {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  const [show, setShow] = useState(false);
  const safeDate = minimumDate && value < minimumDate ? minimumDate : value;

  const formattedDate = value.toLocaleDateString('es-ES', { 
    day: '2-digit', month: 'short', year: 'numeric' 
  });

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selectedDate) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(selectedDate);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.inputButton} 
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <View style={styles.iconBox}>
             <Ionicons name="calendar" size={20} color={colors.primary} />
        </View>

        <View style={styles.textContainer}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.dateText}>{formattedDate}</Text>
        </View>
      </TouchableOpacity>

      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={safeDate} mode="date" display="default"
          minimumDate={minimumDate} maximumDate={maximumDate} onChange={handleChange}
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal transparent={true} visible={show} animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShow(false)}>
            <TouchableWithoutFeedback>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Seleccionar Fecha</Text>
                    </View>
                    <DateTimePicker
                        value={safeDate} mode="date" display="inline"
                        minimumDate={minimumDate} maximumDate={maximumDate} onChange={handleChange}
                        themeVariant={isDark ? "dark" : "light"}
                    />
                    <TouchableOpacity style={styles.confirmBtn} onPress={() => setShow(false)}>
                        <Text style={styles.confirmText}>Confirmar</Text>
                    </TouchableOpacity>
                </View>
            </TouchableWithoutFeedback>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { width: '100%' },
  
  inputButton: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  
  iconBox: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center',
    marginRight: 10,
  },

  textContainer: { flex: 1, justifyContent: 'center' },
  
  label: {
    fontSize: 10, fontWeight: '700', color: colors.textSecondary,
    textTransform: 'uppercase', marginBottom: 2,
  },
  dateText: {
    fontSize: 15, fontWeight: '600', color: colors.text,
    textTransform: 'capitalize',
  },

  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: colors.card, borderRadius: 24, padding: 20 },
  modalHeader: { alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 15 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  confirmBtn: { marginTop: 20, backgroundColor: colors.primary, padding: 14, borderRadius: 16, alignItems: 'center' },
  confirmText: { color: '#FFF', fontWeight: '700', fontSize: 16 }
});