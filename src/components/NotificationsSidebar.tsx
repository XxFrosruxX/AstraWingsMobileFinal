import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Dimensions, StatusBar, Modal, DeviceEventEmitter } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import BlurView from './AndroidSafeBlurView';

const { width } = Dimensions.get('window');
export const NOTIFICATIONS_SIDEBAR_WIDTH = Math.min(width * 0.85, 400);

interface NotificationsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationsSidebar({ isOpen, onClose }: NotificationsSidebarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark, textSizeMultiplier } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadUserAndNotifications();
    }
  }, [isOpen, isDark]);

  const loadUserAndNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      setIsLoggedIn(!!token);

      if (token) {
        const notifStr = await AsyncStorage.getItem('user_notifications');
        if (notifStr) {
          setNotifications(JSON.parse(notifStr));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      if (notifications.some(n => n.unread)) {
        const updated = notifications.map(n => ({ ...n, unread: false }));
        setNotifications(updated);
        await AsyncStorage.setItem('user_notifications', JSON.stringify(updated));
        DeviceEventEmitter.emit('notifications_updated');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearAllNotifications = async () => {
    try {
      setNotifications([]);
      await AsyncStorage.removeItem('user_notifications');
      DeviceEventEmitter.emit('notifications_updated');
    } catch (e) {
      console.error("Error al borrar notificaciones", e);
    }
  };

  const styles = getStyles(colors, textSizeMultiplier, isDark);

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.modalContainer}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={onClose}
        />
        <BlurView
          intensity={Platform.OS === 'ios' ? 80 : 100}
          tint={isDark ? "dark" : "light"}
          style={[styles.sidebar, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}
        >
          <StatusBar 
            barStyle={Platform.OS === 'android' ? "light-content" : (isDark ? "light-content" : "dark-content")} 
            backgroundColor={Platform.OS === 'android' ? 'rgba(0,0,0,0.4)' : 'transparent'} 
            translucent 
          />
          <View style={styles.header}>
            <Text style={styles.title}>{t('home.notifTitle') || 'Notificaciones'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={28 * textSizeMultiplier} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {!isLoggedIn ? (
            <View style={styles.emptyState}>
              <Ionicons name="log-in-outline" size={56 * textSizeMultiplier} color={colors.textSecondary} />
              <Text style={styles.emptyText}>{t('home.notifLoginReq') || 'Inicia sesión para ver tus notificaciones'}</Text>
              <TouchableOpacity 
                style={styles.loginBtn} 
                onPress={() => { onClose(); (navigation as any).navigate('Login'); }}
              >
                <Text style={styles.loginBtnText}>{t('home.notifLoginBtn') || 'Iniciar Sesión'}</Text>
              </TouchableOpacity>
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="notifications-off-outline" size={56 * textSizeMultiplier} color={colors.textSecondary} />
              <Text style={styles.emptyText}>{t('home.notifEmpty') || 'No tienes notificaciones recientes.'}</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
              {notifications.map((notif: any, index: number) => (
                <TouchableOpacity 
                  key={notif.id || index} 
                  style={styles.notificationItem}
                >
                  <View style={[styles.iconWrapper, { backgroundColor: (notif.color || colors.primary) + '15' }]}>
                    <Ionicons name={(notif.icon || 'notifications') as any} size={22 * textSizeMultiplier} color={notif.color || colors.primary} />
                  </View>
                  <View style={styles.notifContent}>
                    <View style={styles.titleRow}>
                      <Text style={styles.notifTitle} numberOfLines={1}>{notif.title}</Text>
                      <Text style={styles.notifTime}>{notif.time || t('home.notifNow')}</Text>
                    </View>
                    <Text style={styles.notifMessage} numberOfLines={2}>{notif.message}</Text>
                  </View>
                  {notif.unread && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.markAllReadBtn} onPress={handleMarkAllRead}>
                <Text style={styles.markAllReadText}>{t('home.markAllRead') || 'Marcar todo como leído'}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.clearAllBtn, { borderColor: colors.danger }]} onPress={clearAllNotifications}>
                <Text style={[styles.clearAllText, { color: colors.danger }]}>Borrar Notificaciones</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </BlurView>
      </View>
    </Modal>
  );
}

const getStyles = (colors: ThemeColors, tm: number, isDark: boolean) => StyleSheet.create({
  modalContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sidebar: {
    width: NOTIFICATIONS_SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: Platform.OS === 'android'
      ? colors.background
      : (isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(248, 250, 252, 0.65)'),
    borderLeftWidth: 1.5, borderLeftColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.05)',
    shadowColor: "#000", shadowOffset: { width: -8, height: 0 }, shadowOpacity: isDark ? 0.35 : 0.08, shadowRadius: 20, elevation: Platform.OS === 'android' ? 16 : 20,
  },
  header: { 
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', 
    paddingHorizontal: 25, paddingBottom: 16, 
    borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
    position: 'relative'
  },
  title: { fontSize: 18 * tm, fontWeight: '800', letterSpacing: -0.5, color: colors.text },
  closeBtn: { position: 'absolute', right: 15, padding: 4, zIndex: 10, width: 38, height: 38, justifyContent: 'center', alignItems: 'center', backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', borderRadius: 19 },
  clearBtn: { position: 'absolute', left: 15, padding: 4, zIndex: 10, width: 38, height: 38, justifyContent: 'center', alignItems: 'center', backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.05)', borderRadius: 19 },
  
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyText: { fontSize: 16 * tm, fontWeight: '700', textAlign: 'center', marginTop: 20, lineHeight: 24 * tm, color: colors.text },
  loginBtn: { marginTop: 25, paddingVertical: 14, paddingHorizontal: 25, borderRadius: 18, width: '100%', alignItems: 'center', backgroundColor: colors.primary, shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
  loginBtnText: { color: '#FFF', fontSize: 15 * tm, fontWeight: '800' },

  notificationItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: 12, 
    paddingHorizontal: 14, 
    borderRadius: 18, 
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
    marginBottom: 8,
  },
  iconWrapper: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  notifContent: { flex: 1, marginRight: 8 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  notifTitle: { fontSize: 14 * tm, fontWeight: '800', flex: 1, marginRight: 8, color: colors.text },
  notifTime: { fontSize: 11 * tm, color: '#94A3B8', fontWeight: '600' },
  notifMessage: { fontSize: 12 * tm, color: colors.textSecondary, lineHeight: 16 * tm, fontWeight: '500' },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  markAllReadBtn: { marginTop: 15, paddingVertical: 14, alignItems: 'center', borderRadius: 18, backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)', borderWidth: 1, borderColor: colors.border },
  markAllReadText: { fontSize: 13 * tm, fontWeight: '800', color: colors.primary },
  clearAllBtn: { marginTop: 10, paddingVertical: 14, alignItems: 'center', borderRadius: 18, backgroundColor: isDark ? 'rgba(239,68,68,0.06)' : 'rgba(239,68,68,0.03)', borderWidth: 1, borderColor: colors.border },
  clearAllText: { fontSize: 13 * tm, fontWeight: '800', color: colors.danger },
});
