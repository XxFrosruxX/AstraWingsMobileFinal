import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../../App';
import { useTheme } from '../../../context/ThemeContext';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import MainLayout from '../../../components/MainLayout';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SERVER_URL } from '../../../hooks/useSplitFly';
import { addOpacity } from '../../../utils/colorUtils';
import { useTranslation } from 'react-i18next';

export default function SplitFlyLobbyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const [roomCode, setRoomCode] = useState('');
  const [serverUrl, setServerUrl] = useState('');

  useEffect(() => {
    // Cargar la URL del servidor guardada o usar la de defecto
    AsyncStorage.getItem('splitfly_server_url').then(url => {
      if (url) {
        setServerUrl(url);
      } else {
        setServerUrl(DEFAULT_SERVER_URL);
      }
    });
  }, []);

  const handleSaveServerUrl = async (url: string) => {
    setServerUrl(url);
    await AsyncStorage.setItem('splitfly_server_url', url);
  };

  const handleCreateRoom = () => {
    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    navigation.navigate('SplitFlyRoom', { roomId: newRoomId });
  };

  const handleJoinRoom = () => {
    if (roomCode.length < 4) {
      Alert.alert('Código Inválido', 'Por favor ingresa un código de sala válido.');
      return;
    }
    navigation.navigate('SplitFlyRoom', { roomId: roomCode.toUpperCase() });
  };

  return (
    <MainLayout title="Split & Fly">
      <StatusBar style={isDark ? "light" : "dark"} />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInUp.duration(600)} style={styles.headerContainer}>
            <View style={[styles.iconCircle, { backgroundColor: isDark ? addOpacity(colors.primary, 0.1) : addOpacity(colors.primary, 0.06), borderColor: colors.border }]}>
              <Ionicons name="people" size={36} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{t('splitFly.lobbyTitle')}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t('splitFly.lobbyDesc')}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(600).delay(150)} style={styles.cardContainer}>
            <View style={[styles.mainCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={handleCreateRoom}>
                <Ionicons name="add-circle-outline" size={22} color="#FFF" style={styles.btnIcon} />
                <Text style={styles.primaryButtonText}>{t('splitFly.btnCreateRoom')}</Text>
              </TouchableOpacity>

              <View style={styles.dividerContainer}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textSecondary }]}>{t('splitFly.btnJoinRoom')}</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                <Ionicons name="keypad-outline" size={20} color={colors.icon} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={t('splitFly.enterCode')}
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="characters"
                  value={roomCode}
                  onChangeText={setRoomCode}
                  maxLength={6}
                />
              </View>

              <TouchableOpacity 
                style={[
                  styles.secondaryButton, 
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderColor: colors.border },
                  roomCode.length < 4 && styles.secondaryButtonDisabled
                ]} 
                onPress={handleJoinRoom}
                disabled={roomCode.length < 4}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{t('splitFly.btnJoin')}</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.text} />
              </TouchableOpacity>

              <View style={styles.dividerContainer}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textSecondary }]}>SERVIDOR SPLIT & FLY</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border, marginBottom: 0 }]}>
                <Ionicons name="server-outline" size={20} color={colors.icon} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontSize: 13, letterSpacing: 0.2 }]}
                  placeholder="Ej: http://192.168.100.15:3000"
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="none"
                  value={serverUrl}
                  onChangeText={handleSaveServerUrl}
                />
              </View>

            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 40, paddingBottom: 50 },
  headerContainer: { alignItems: 'center', marginBottom: 35 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 1 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: 0.5, marginBottom: 12 },
  subtitle: { fontSize: 15, textAlign: 'center', paddingHorizontal: 15, lineHeight: 22, fontWeight: '500' },
  cardContainer: { width: '100%' },
  mainCard: { borderRadius: 24, padding: 24, borderWidth: 1 },
  primaryButton: { height: 54, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  btnIcon: { marginRight: 8 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 26 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { paddingHorizontal: 15, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, height: 54, paddingHorizontal: 15, borderWidth: 1, marginBottom: 16 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, fontWeight: '600', letterSpacing: 1.5 },
  secondaryButton: { height: 54, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  secondaryButtonDisabled: { opacity: 0.4 },
  secondaryButtonText: { fontSize: 16, fontWeight: '700', marginRight: 8, letterSpacing: 0.5 },
});
