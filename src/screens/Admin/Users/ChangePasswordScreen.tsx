import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../App';
import { UserStackParamList } from '../../../types/user.types';
import { userService } from '../../../api/userService';
import { useTheme, ThemeColors } from '../../../context/ThemeContext';

type ChangePassRouteProp = RouteProp<UserStackParamList, 'ChangePasswordScreen'>;

export default function ChangePasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<ChangePassRouteProp>();
  const { userId, email } = route.params;

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  const [currentPassword, setCurrentPassword] = useState(''); // Opcional si el admin fuerza el cambio
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    if (!newPassword) {
      Alert.alert("Error", "La nueva contraseña no puede estar vacía.");
      return;
    }

    setLoading(true);
    try {
      // AQUÍ LLAMARÍAS A: await userService.changePassword(userId, newPassword);
      console.log(`Cambiando password para usuario ${userId} (${email})`);
      
      Alert.alert("Éxito", "Contraseña actualizada correctamente.");
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "No se pudo actualizar la contraseña.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        
        {/* Encabezado Naranja/Marrón como la imagen */}
        <View style={styles.header}>
          <Text style={styles.title}>Cambiar Contraseña</Text>
          <Text style={styles.subtitle}>{email}</Text>
        </View>

        <View style={styles.body}>
          {/* Inputs oscuros */}
          <Text style={styles.label}>CONTRASEÑA ACTUAL (Opcional Admin)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="********" 
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />

          <Text style={styles.label}>NUEVA CONTRASEÑA</Text>
          <TextInput 
            style={styles.input} 
            placeholder="********" 
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />

          {/* Botones */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.updateButton} onPress={handleUpdate}>
              {loading ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.updateText}>Actualizar</Text>}
            </TouchableOpacity>
          </View>
        </View>

      </View>
    </View>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 400, backgroundColor: colors.card, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  
  header: { backgroundColor: isDark ? '#3f2e18' : colors.primaryLight, padding: 20, borderBottomWidth: 1, borderBottomColor: isDark ? '#604020' : colors.primary }, // Tono naranja/marrón oscuro
  title: { fontSize: 18, fontWeight: 'bold', color: isDark ? '#FFF' : colors.primary },
  subtitle: { fontSize: 12, color: isDark ? '#F59E0B' : colors.textSecondary, marginTop: 4 }, // Texto naranja

  body: { padding: 25 },
  label: { fontSize: 11, fontWeight: 'bold', color: colors.textSecondary, marginBottom: 8, marginTop: 15 },
  input: { backgroundColor: colors.background, borderRadius: 8, height: 50, paddingHorizontal: 15, color: colors.text, borderWidth: 1, borderColor: colors.border },

  footer: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 30, gap: 20 },
  cancelText: { color: colors.text, fontWeight: 'bold' },
  updateButton: { backgroundColor: isDark ? '#B45309' : colors.primary, paddingVertical: 12, paddingHorizontal: 25, borderRadius: 8 }, // Botón naranja oscuro
  updateText: { color: '#FFF', fontWeight: 'bold' },
});