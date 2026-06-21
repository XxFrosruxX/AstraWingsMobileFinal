import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions, Alert, Platform, DeviceEventEmitter, Modal, Animated, StatusBar, ScrollView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BlurView from './AndroidSafeBlurView';
import { isHapticsEnabled, setHapticsEnabled, triggerHaptic } from '../utils/haptics';

import { RootStackParamList } from '../../App';
import { authService } from '../api/authService';
import { useTheme, ThemeMode, ThemeColors } from '../context/ThemeContext';
import { ColorblindModeType } from '../../constants/theme';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.80;

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { mode, colors, setMode, colorblindMode, setColorblindMode, isDark, textSizeMultiplier } = useTheme();
  const { t, i18n } = useTranslation();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [isChatbotEnabled, setIsChatbotEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [haptics, setHaptics] = useState(true);

  // Sincronizar estado del chatbot
  useEffect(() => {
    const loadChatbotState = async () => {
      try {
        const val = await AsyncStorage.getItem('chatbot_visible');
        setIsChatbotEnabled(val === null || val === 'true');
      } catch (e) {
        console.error("Error cargando estado del chatbot en sidebar", e);
      }
    };
    loadChatbotState();

    const subscription = DeviceEventEmitter.addListener('chatbot_status_changed', (status: boolean) => {
      setIsChatbotEnabled(status);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const toggleChatbotVisibility = async () => {
    const newValue = !isChatbotEnabled;
    setIsChatbotEnabled(newValue);
    try {
      await AsyncStorage.setItem('chatbot_visible', newValue ? 'true' : 'false');
      DeviceEventEmitter.emit('toggle_chatbot', newValue);
    } catch (e) {
      console.error("Error cambiando estado del chatbot en sidebar", e);
    }
  };

  // Lógica de Animación
  useEffect(() => {
    if (isOpen) {
      checkLoginStatus();
    }
  }, [isOpen, isDark]);

  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const userDataStr = await AsyncStorage.getItem('userData');
      
      setIsLoggedIn(!!token);
      
      if (userDataStr) {
        setIsLoggedIn(true);
        const userData = JSON.parse(userDataStr);
        const fullName = userData.name || userData.firstName || '';
        setUserName(fullName.split(' ')[0]);
      }
      
      const hap = await isHapticsEnabled();
      setHaptics(hap);
    } catch (error) {
      console.error("Error verificando sesión", error);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t('sidebar.logout'),
      t('sidebar.logoutConfirm'),
      [
        { text: t('sidebar.cancel'), style: "cancel" },
        {
          text: t('sidebar.exit'),
          style: "destructive",
          onPress: async () => {
            await authService.logout();
            setIsLoggedIn(false);
            setUserName('');
            onClose();
            navigation.navigate('Home');
          }
        }
      ]
    );
  };

  const menuItems = [
    { name: t('sidebar.home'), icon: 'home-outline', route: 'Home' },
    { name: t('sidebar.fleet'), icon: 'airplane-outline', route: 'Fleet' },
    { name: t('sidebar.explore'), icon: 'compass-outline', route: 'Explore' },
    { name: t('sidebar.myTrips'), icon: 'briefcase-outline', route: 'MyTrips' }
  ];

  const handleNavigation = (route: string) => {
    onClose();
    if (route === 'MyTrips' && !isLoggedIn) {
        Alert.alert(t('sidebar.restrictedAccess'), t('sidebar.loginToViewTrips'), [
            { text: t('sidebar.login'), onPress: () => navigation.navigate('Login') },
            { text: t('sidebar.cancel'), style: "cancel" }
        ]);
        return;
    }
    navigation.navigate(route as any);
  };

  const toggleTheme = () => {
    const modes: ThemeMode[] = ['system', 'light', 'dark'];
    const nextIndex = (modes.indexOf(mode) + 1) % modes.length;
    setMode(modes[nextIndex]);
  };

  const getThemeIcon = () => {
    if (mode === 'system') return 'settings-outline';
    if (mode === 'dark') return 'moon';
    return 'sunny';
  };

  const getThemeText = () => {
    if (mode === 'system') return t('sidebar.themeSys');
    if (mode === 'dark') return t('sidebar.themeDark');
    return t('sidebar.themeLight');
  };

  const toggleColorblindMode = () => {
    const modes: ColorblindModeType[] = ['none', 'protanopia', 'tritanopia', 'achromatopsia'];
    const nextIndex = (modes.indexOf(colorblindMode) + 1) % modes.length;
    setColorblindMode(modes[nextIndex]);
  };

  const handleToggleHaptics = () => {
    const newVal = !haptics;
    setHaptics(newVal);
    setHapticsEnabled(newVal);
    if (newVal) triggerHaptic('success');
  };

  const getColorblindText = () => {
    if (colorblindMode === 'protanopia') return t('sidebar.colorblindProtanopia');
    if (colorblindMode === 'tritanopia') return t('sidebar.colorblindTritanopia');
    if (colorblindMode === 'achromatopsia') return t('sidebar.colorblindAchromatopsia');
    return t('sidebar.colorblindNormal');
  };

  const getColorblindIcon = () => {
    if (colorblindMode === 'none') return 'eye-outline';
    return 'eye-off-outline';
  };

  const toggleLanguage = () => {
    const langs = ['es', 'en', 'ja'];
    const currentLang = i18n.language || 'es';
    const nextIndex = (langs.indexOf(currentLang) + 1) % langs.length;
    i18n.changeLanguage(langs[nextIndex]);
  };

  const getLanguageLabel = () => {
    const lang = i18n.language || 'es';
    if (lang.includes('en')) return `🇺🇸 ${t('sidebar.langEnglish')}`;
    if (lang.includes('ja')) return `🇯🇵 ${t('sidebar.langJapanese')}`;
    return `🇪🇸 ${t('sidebar.langSpanish')}`;
  };

  const styles = getStyles(colors, textSizeMultiplier, isDark);

  return (
    <Modal visible={isOpen} transparent animationType="fade" statusBarTranslucent={true}>
      <StatusBar 
        barStyle={Platform.OS === 'android' ? "light-content" : (isDark ? "light-content" : "dark-content")} 
        backgroundColor={Platform.OS === 'android' ? 'rgba(0,0,0,0.4)' : 'transparent'} 
        translucent 
      />
      <BlurView
        intensity={Platform.OS === 'ios' ? 80 : 100}
        tint={isDark ? "dark" : "light"}
        style={[
          styles.sidebar,
          {
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 20
          }
        ]}
      >
        
        {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t('sidebar.menu')}</Text>
              <Text style={styles.subtitle}>
                  {isLoggedIn ? t('sidebar.hello', { name: userName }) : t('sidebar.mainNav')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
               <Ionicons name="close" size={28 * textSizeMultiplier} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
            {/* Lista de Items */}
            <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => handleNavigation(item.route)}
              >
                <View style={styles.menuRow}>
                  <View style={styles.iconBox}>
                     <Ionicons name={item.icon as any} size={22} color={colors.text} />
                  </View>
                  <Text style={styles.menuText}>{item.name}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flex: 1 }} />

        {/* Footer */}
        <View style={{ marginBottom: 20 }}>
          
          <TouchableOpacity 
             style={[styles.themeBtn, { marginBottom: 10, justifyContent: 'space-between', backgroundColor: showSettings ? (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)') : 'transparent' }]} 
             onPress={() => { setShowSettings(!showSettings); triggerHaptic('light'); }}
          >
            <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
               <Ionicons name="settings-outline" size={20} color={colors.text} />
               <Text style={[styles.menuText, { fontWeight: '800' }]}>Configuración</Text>
            </View>
            <Ionicons name={showSettings ? "chevron-down" : "chevron-forward"} size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {showSettings && (
             <View style={styles.settingsGroup}>
                <TouchableOpacity style={styles.settingsSubItem} onPress={() => { toggleLanguage(); triggerHaptic('light'); }}>
                  <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                     <Ionicons name="language-outline" size={18} color={colors.textSecondary} />
                     <Text style={styles.settingsText}>{getLanguageLabel()}</Text>
                  </View>
                  <Ionicons name="sync-outline" size={16} color={colors.primary} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingsSubItem} onPress={() => { toggleColorblindMode(); triggerHaptic('light'); }}>
                  <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                     <Ionicons name={getColorblindIcon()} size={18} color={colors.textSecondary} />
                     <Text style={styles.settingsText}>{getColorblindText()}</Text>
                  </View>
                  <Ionicons name="sync-outline" size={16} color={colors.primary} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingsSubItem} onPress={() => { toggleTheme(); triggerHaptic('light'); }}>
                  <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                     <Ionicons name={getThemeIcon()} size={18} color={colors.textSecondary} />
                     <Text style={styles.settingsText}>{getThemeText()}</Text>
                  </View>
                  <Ionicons name="sync-outline" size={16} color={colors.primary} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingsSubItem} onPress={() => { toggleChatbotVisibility(); triggerHaptic('light'); }}>
                  <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                     <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.textSecondary} />
                     <Text style={styles.settingsText}>AstraBot 🤖</Text>
                  </View>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                    <Text style={{fontSize: 11, fontWeight: 'bold', color: isChatbotEnabled ? colors.success : colors.textSecondary}}>
                      {isChatbotEnabled ? 'Activo' : 'Oculto'}
                    </Text>
                    <Ionicons name={isChatbotEnabled ? "eye-outline" : "eye-off-outline"} size={14} color={isChatbotEnabled ? colors.success : colors.textSecondary} />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.settingsSubItem, { borderBottomWidth: 0 }]} onPress={handleToggleHaptics}>
                  <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                     <Ionicons name={haptics ? "hardware-chip" : "hardware-chip-outline"} size={18} color={colors.textSecondary} />
                     <Text style={styles.settingsText}>Vibración Táctil</Text>
                  </View>
                  <View style={[styles.toggleSwitch, haptics && { backgroundColor: colors.success }]}>
                     <View style={[styles.toggleThumb, haptics && { transform: [{translateX: 14}] }]} />
                  </View>
                </TouchableOpacity>
             </View>
          )}

          <View style={styles.authContainer}>
            {isLoggedIn ? (
                <TouchableOpacity
                    style={[styles.btnOutline, { borderColor: colors.danger }]}
                    onPress={handleLogout}
                >
                    <Text style={[styles.btnTextOutline, { color: colors.danger }]}>{t('sidebar.logout')}</Text>
                    <Ionicons name="log-out-outline" size={20} color={colors.danger} />
                </TouchableOpacity>
            ) : (
                <>
                    <TouchableOpacity
                        style={styles.btnOutline}
                        onPress={() => { onClose(); navigation.navigate('Login'); }}
                    >
                        <Text style={styles.btnTextOutline}>{t('sidebar.login')}</Text>
                        <Ionicons name="log-in-outline" size={20} color={colors.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.btnFilled}
                        onPress={() => { onClose(); navigation.navigate('Register'); }}
                    >
                        <Text style={styles.btnTextFilled}>{t('sidebar.register')}</Text>
                        <Ionicons name="person-add-outline" size={20} color="#FFF" />
                    </TouchableOpacity>
                </>
            )}
          </View>
        </View>
        </ScrollView>
      </BlurView>
    </Modal>
  );
}

const getStyles = (colors: ThemeColors, tm: number, isDark: boolean) => StyleSheet.create({
  sidebar: {
    position: 'absolute', top: 0, bottom: 0, left: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: Platform.OS === 'android'
      ? colors.background
      : (isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(248, 250, 252, 0.65)'),
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: isDark ? 0.35 : 0.08,
    shadowRadius: 20,
    elevation: Platform.OS === 'android' ? 16 : 20,
    borderRightWidth: 1.5,
    borderWidth: 1, borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 30, paddingHorizontal: 10 },
  closeBtn: { padding: 6, backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', borderRadius: 20 },
  title: { fontSize: 28 * tm, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 13 * tm, color: colors.textSecondary, maxWidth: 180, marginTop: 4 },
  
  settingsGroup: {
    backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 20,
    marginTop: 5,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
  },
  settingsSubItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
  },
  settingsText: { fontSize: 15 * tm, color: colors.textSecondary, fontWeight: '700' },
  toggleSwitch: { width: 36, height: 20, borderRadius: 10, backgroundColor: colors.border, justifyContent: 'center', paddingHorizontal: 2 },
  toggleThumb: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFF' },

  menuContainer: { gap: 8, paddingHorizontal: 6 },
  menuItem: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 10, 
    paddingHorizontal: 14, 
    borderRadius: 18, 
    backgroundColor: Platform.OS === 'android'
      ? colors.card
      : (isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)'),
    borderWidth: 1,
    borderColor: Platform.OS === 'android'
      ? colors.border
      : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'),
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.01,
    shadowRadius: 6,
    elevation: Platform.OS === 'android' ? 0 : 1,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', justifyContent: 'center', alignItems: 'center' },
  menuText: { fontSize: 15 * tm, fontWeight: '600', color: colors.text },

  themeBtn: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: Platform.OS === 'android'
      ? colors.card
      : (isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)'),
    borderWidth: 1,
    borderColor: Platform.OS === 'android'
      ? colors.border
      : (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'),
    padding: 14, 
    borderRadius: 18, 
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.01,
    shadowRadius: 6,
    elevation: Platform.OS === 'android' ? 0 : 1,
  },
  authContainer: { gap: 12, paddingHorizontal: 6, marginTop: 10 },
  btnOutline: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border, gap: 10 },
  btnFilled: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 18, backgroundColor: colors.primary, gap: 10, shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
  btnTextOutline: { fontWeight: 'bold', color: colors.text, fontSize: 15 * tm },
  btnTextFilled: { fontWeight: 'bold', color: '#FFF', fontSize: 15 * tm },
});