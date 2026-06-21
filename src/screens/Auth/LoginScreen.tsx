import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ImageBackground, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { RootStackParamList } from '../../../App';
import { authService } from '../../api/authService';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

export default function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localLoading, setLocalLoading] = useState(false); 
  const [showPassword, setShowPassword] = useState(false);

  const cycleLanguage = () => {
    const current = i18n.language || 'es';
    if (current.includes('es')) i18n.changeLanguage('en');
    else if (current.includes('en')) i18n.changeLanguage('ja');
    else i18n.changeLanguage('es');
  };

  const getLanguageLabel = () => {
    const lang = i18n.language || 'es';
    if (lang.includes('en')) return '🇺🇸 EN';
    if (lang.includes('ja')) return '🇯🇵 JA';
    return '🇪🇸 ES';
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('login.alerts.incompleteData'), t('login.alerts.enterCredentials'));
      return;
    }

    setLocalLoading(true);

    try {
      console.log("Intentando login con:", email);
      
      const loginData = await authService.login(email, password);
      
      const userRole = loginData.role ? loginData.role.toUpperCase() : 'USER';

      console.log("Login Exitoso. Rol:", userRole);

      if (userRole === 'ADMIN') {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Dashboard' }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      }

    } catch (error: any) {
      console.error("Login error:", error);
      const msg = error.response?.data?.message || error.message || t('login.alerts.wrongCredentials');
      Alert.alert(t('login.alerts.errorAccess'), msg);
    } finally {
      setLocalLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../../assets/images/Boeing 787-9 Dreamliner.png')}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <StatusBar style="light" />

      {/* Language Toggle Pill */}
      <TouchableOpacity 
        style={[styles.langPill, { top: insets.top + 10 }]} 
        onPress={cycleLanguage}
      >
        <Ionicons name="language" size={16} color="#FFF" style={{marginRight: 6}} />
        <Text style={styles.langPillText}>{getLanguageLabel()}</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={styles.container}
      >
        <View style={styles.contentContainer}>
          
          <View style={styles.header}>
            <View style={styles.iconCircle}>
               <Ionicons name="airplane" size={32} color="#FFF" />
            </View>
            <Text style={styles.title}>AstraWings</Text>
            <Text style={styles.subtitle}>{t('login.welcomeBack')}</Text>
          </View>

          <View style={styles.form}>
            {/* Email */}
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('login.emailPlaceholder')}
                placeholderTextColor="rgba(255,255,255,0.5)"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* Password */}
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('login.passwordPlaceholder')}
                placeholderTextColor="rgba(255,255,255,0.5)"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotBtn}>
              <Text style={styles.forgotText}>{t('login.forgotPassword')}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.loginBtn} 
              onPress={handleLogin}
              disabled={localLoading}
            >
              {localLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.loginBtnText}>{t('login.btnLogin')}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>{t('login.noAccount')} </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerLink}>{t('login.registerHere')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  background: { flex: 1, width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 10, 10, 0.85)' },
  langPill: { position: 'absolute', right: 20, flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', zIndex: 10 },
  langPillText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 30 },
  contentContainer: { width: '100%' },
  header: { alignItems: 'center', marginBottom: 40 },
  iconCircle: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: 'transparent',
    justifyContent: 'center', alignItems: 'center', marginBottom: 15,
    borderWidth: 1, borderColor: colors.primary
  },
  title: { fontSize: 32, fontWeight: '800', color: '#FFF', letterSpacing: 1 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.6)', marginTop: 5 },
  form: { width: '100%' },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: 16, height: 56, marginBottom: 15,
    paddingHorizontal: 15, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)'
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: '#FFF', fontSize: 16 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 25 },
  forgotText: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  loginBtn: {
    backgroundColor: colors.primary,
    height: 56, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  loginBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 30 },
  registerText: { color: 'rgba(255,255,255,0.6)' },
  registerLink: { color: colors.primary, fontWeight: 'bold', textDecorationLine: 'underline' },
});