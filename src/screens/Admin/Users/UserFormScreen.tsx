import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../../App';
import { userService } from '../../../api/userService';
import { UserStackParamList } from '../../../types/user.types';
import { useTheme, ThemeColors } from '../../../context/ThemeContext';

// Definimos el tipo de la ruta para saber si recibimos un userId
type UserFormRouteProp = RouteProp<UserStackParamList, 'UserFormScreen'>;

export default function UserFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<UserFormRouteProp>();
  const { userId } = route.params || {}; // Si es undefined, estamos CREANDO. Si tiene valor, EDITAMOS.

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  const isEditing = !!userId;
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  // Estados del Formulario
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentType, setDocumentType] = useState('DNI');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Credenciales (Solo requeridas al crear)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Cargar datos si estamos editando
  useEffect(() => {
    if (isEditing) {
      loadUserData(userId);
    }
  }, [userId]);

  const loadUserData = async (id: number) => {
    setInitialLoading(true);
    try {
      // AQUÍ LLAMARÍAS A: const user = await userService.getUserById(id);
      // Por ahora simulamos datos para que veas la UI funcionar
      console.log("Cargando usuario", id);
      setFirstName("Usuario");
      setLastName("Ejemplo");
      setDocumentNumber("1722000000");
      setEmail("ejemplo@correo.com");
      // etc...
    } catch (error) {
      Alert.alert("Error", "No se pudo cargar la información del usuario");
      navigation.goBack();
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSave = async () => {
    // Validaciones básicas
    if (!firstName || !lastName || !documentNumber || !email) {
      Alert.alert("Campos incompletos", "Por favor llena los campos obligatorios.");
      return;
    }

    setLoading(true);
    try {
      const userData = {
        firstName, lastName, documentType, documentNumber, phone, 
        birthDate: birthDate, // El servicio se encarga de convertirlo
        email, 
        password: password // Solo se usa al crear
      };

      if (isEditing) {
        // PUT /Users/{id}
        await userService.updateUser(userId, userData);
        Alert.alert("Éxito", "Usuario actualizado correctamente.");
      } else {
        // POST /Auth/register
        if (!password) {
           Alert.alert("Error", "La contraseña es obligatoria para nuevos usuarios.");
           setLoading(false);
           return;
        }
        await userService.createUser(userData);
        Alert.alert("Éxito", "Usuario creado correctamente.");
      }
      navigation.goBack(); 
    } catch (error: any) {
      console.log(error);
      const msg = error.response?.data?.message || "Ocurrió un error al guardar.";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      {/* Fondo semitransparente para simular modal */}
      <View style={styles.modalContent}>
        
        {/* Header del Modal */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{isEditing ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}</Text>
            <Text style={styles.subtitle}>Completa los datos requeridos.</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formContainer}>
          
          {/* Fila 1: Nombre y Apellido */}
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>NOMBRE</Text>
              <TextInput style={styles.input} placeholder="Nombre" placeholderTextColor={colors.textSecondary} value={firstName} onChangeText={setFirstName} />
            </View>
            <View style={[styles.col, { marginLeft: 15 }]}>
              <Text style={styles.label}>APELLIDO</Text>
              <TextInput style={styles.input} placeholder="Apellido" placeholderTextColor={colors.textSecondary} value={lastName} onChangeText={setLastName} />
            </View>
          </View>

          {/* Fila 2: Documento */}
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>TIPO DOC.</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={documentType}
                  onValueChange={setDocumentType}
                  style={{ color: colors.text }}
                  dropdownIconColor={colors.text}
                >
                  <Picker.Item label="DNI" value="DNI" />
                  <Picker.Item label="Pasaporte" value="PASSPORT" />
                </Picker>
              </View>
            </View>
            <View style={[styles.col, { marginLeft: 15, flex: 1.5 }]}>
              <Text style={styles.label}>NÚMERO DOCUMENTO</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={documentNumber} onChangeText={setDocumentNumber} />
            </View>
          </View>

          {/* Fila 3: Teléfono y Fecha */}
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>TELÉFONO</Text>
              <TextInput style={styles.input} keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
            </View>
            <View style={[styles.col, { marginLeft: 15 }]}>
              <Text style={styles.label}>FECHA NACIMIENTO</Text>
              <TouchableOpacity style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
                <Text style={{ color: colors.text }}>{birthDate.toLocaleDateString()}</Text>
                <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={birthDate}
                  mode="date"
                  display="default"
                  maximumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) setBirthDate(selectedDate);
                  }}
                />
              )}
            </View>
          </View>

          {/* Sección Credenciales */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>CREDENCIALES DE ACCESO</Text>
            
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Email</Text>
                <TextInput 
                  style={styles.input} 
                  keyboardType="email-address" 
                  value={email} 
                  onChangeText={setEmail}
                  autoCapitalize="none"
                />
              </View>
              
              {/* Solo mostramos campo contraseña al crear. Al editar se usa la otra pantalla. */}
              {!isEditing && (
                <View style={[styles.col, { marginLeft: 15 }]}>
                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput 
                    style={styles.input} 
                    secureTextEntry 
                    value={password} 
                    onChangeText={setPassword} 
                  />
                </View>
              )}
            </View>
          </View>

        </ScrollView>

        {/* Footer Botones */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>{isEditing ? 'Actualizar' : 'Registrar'}</Text>}
          </TouchableOpacity>
        </View>

      </View>
    </View>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 }, // Efecto Overlay
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  modalContent: { backgroundColor: colors.card, borderRadius: 16, maxHeight: '90%', width: '100%', borderWidth: 1, borderColor: colors.border },
  header: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: 'bold', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  closeButton: { padding: 5 },
  formContainer: { padding: 20 },
  row: { flexDirection: 'row', marginBottom: 15 },
  col: { flex: 1 },
  label: { fontSize: 10, fontWeight: 'bold', color: isDark ? '#60A5FA' : colors.primary, marginBottom: 8, textTransform: 'uppercase' }, // Azul claro para etiquetas
  input: { backgroundColor: colors.background, borderRadius: 8, height: 45, paddingHorizontal: 15, color: colors.text, borderWidth: 1, borderColor: colors.border },
  pickerContainer: { backgroundColor: colors.background, borderRadius: 8, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', height: 45 },
  dateInput: { backgroundColor: colors.background, borderRadius: 8, height: 45, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border },
  
  sectionBox: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 15, marginTop: 10, backgroundColor: isDark ? 'rgba(15, 23, 42, 0.5)' : colors.primaryLight },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: isDark ? '#10B981' : colors.primary, marginBottom: 15 }, // Verde para sección

  footer: { padding: 20, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
  cancelButton: { paddingVertical: 10, paddingHorizontal: 20 },
  cancelText: { color: colors.text, fontWeight: 'bold' },
  saveButton: { backgroundColor: colors.primary, paddingVertical: 10, paddingHorizontal: 25, borderRadius: 8 },
  saveText: { color: '#FFF', fontWeight: 'bold' },
});