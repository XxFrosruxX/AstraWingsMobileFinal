import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal, ScrollView, StatusBar, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import BlurView from './AndroidSafeBlurView';
import { triggerHaptic } from '../utils/haptics';

interface NavbarProps {
  onOpenSidebar: () => void;
  title?: string;
  transparent?: boolean;
  onOpenNotifications?: () => void;
  hasUnread?: boolean;
}

export default function Navbar({ onOpenSidebar, title = 'AstraWings', transparent = false, onOpenNotifications, hasUnread }: NavbarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark, textSizeMultiplier, setTextSizeMultiplier } = useTheme();
  const { t } = useTranslation();

  const [localNotifications, setLocalNotifications] = useState<any[]>([]);
  const [showNotifsPanel, setShowNotifsPanel] = useState(false);

  useEffect(() => {
    if (hasUnread === undefined) {
       loadNotifications();
    }
    const subscription = DeviceEventEmitter.addListener('notifications_updated', () => {
       loadNotifications();
    });
    return () => {
       subscription.remove();
    };
  }, [hasUnread]);

  const loadNotifications = async () => {
    try {
      const notifStr = await AsyncStorage.getItem('user_notifications');
      if (notifStr) {
        setLocalNotifications(JSON.parse(notifStr));
      }
    } catch (e) { console.error(e); }
  };

  const showUnread = hasUnread !== undefined ? hasUnread : localNotifications.some(n => n.unread);

  const styles = getStyles(colors, textSizeMultiplier, isDark, transparent);
  const iconColor = transparent ? '#FFF' : colors.text;

  const handleNotifications = async () => {
      triggerHaptic('light');
      if (onOpenNotifications) {
          onOpenNotifications();
      } else {
          setShowNotifsPanel(true);
          // Mark all as read when opening
          if (localNotifications.some(n => n.unread)) {
             const updated = localNotifications.map(n => ({ ...n, unread: false }));
             setLocalNotifications(updated);
             await AsyncStorage.setItem('user_notifications', JSON.stringify(updated));
          }
      }
  };

  const renderNotificationsPanel = () => (
    <Modal visible={showNotifsPanel} transparent animationType="fade" onRequestClose={() => setShowNotifsPanel(false)} statusBarTranslucent={true}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor="transparent" translucent />
      <View style={styles.notifOverlay}>
        <TouchableOpacity style={styles.notifCloseArea} activeOpacity={1} onPress={() => setShowNotifsPanel(false)} />
        <View style={styles.notifPanel}>
          <View style={styles.notifHeader}>
            <Text style={styles.notifTitle}>Notificaciones</Text>
            <View style={{flexDirection: 'row', gap: 15, alignItems: 'center'}}>
               <TouchableOpacity onPress={() => setShowNotifsPanel(false)}>
                 <Ionicons name="close-circle" size={24} color={colors.textSecondary} />
               </TouchableOpacity>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            {localNotifications.length === 0 ? (
                <View style={{alignItems: 'center', marginTop: 40}}>
                   <Ionicons name="notifications-off-outline" size={48} color={colors.textSecondary} style={{opacity: 0.5, marginBottom: 10}} />
                   <Text style={{color: colors.textSecondary}}>No tienes notificaciones recientes.</Text>
                </View>
            ) : (
              <>
                {localNotifications.map((notif, idx) => (
                    <View key={idx} style={[styles.notifItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC', borderColor: isDark ? 'rgba(255,255,255,0.05)' : '#E2E8F0' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                            <Text style={styles.notifItemTitle}>{notif.title}</Text>
                            <Text style={{fontSize: 10, color: colors.textSecondary}}>{new Date(notif.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
                        </View>
                        <Text style={styles.notifItemBody}>{notif.body}</Text>
                    </View>
                ))}
                
                <TouchableOpacity 
                   style={{ marginTop: 20, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9', padding: 15, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0' }}
                   onPress={async () => {
                       triggerHaptic('light');
                       setLocalNotifications([]);
                       await AsyncStorage.removeItem('user_notifications');
                   }}
                >
                   <Text style={{color: colors.primary, fontWeight: '700'}}>Limpiar Todo el Historial</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const content = (
    <View style={[styles.navbarInner, { paddingTop: insets.top + 10, paddingBottom: 10 }]}>
      
      {/* Left Action (Menu & Title) */}
      <View style={styles.leftContainer}>
        <TouchableOpacity style={styles.iconBtn} onPress={onOpenSidebar}>
          <Ionicons name="menu" size={24} color={iconColor} />
        </TouchableOpacity>
        {title ? (
           <Text style={styles.brandText}>{title}</Text>
        ) : null}
      </View>

      {/* Right Actions (A- A A+ & Bell) */}
      <View style={styles.rightContainer}>
        <View style={styles.textSizeControls}>
          <TouchableOpacity onPress={() => setTextSizeMultiplier(0.85)} style={[styles.textControlBtn, textSizeMultiplier === 0.85 && styles.textControlBtnActive]}>
             <Text style={[styles.textControlLabel, textSizeMultiplier === 0.85 && styles.textActiveLabel]}>A-</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTextSizeMultiplier(1)} style={[styles.textControlBtn, textSizeMultiplier === 1 && styles.textControlBtnActive]}>
             <Text style={[styles.textControlLabel, textSizeMultiplier === 1 && styles.textActiveLabel]}>A</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTextSizeMultiplier(1.15)} style={[styles.textControlBtn, textSizeMultiplier === 1.15 && styles.textControlBtnActive]}>
             <Text style={[styles.textControlLabel, textSizeMultiplier === 1.15 && styles.textActiveLabel]}>A+</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.iconBtn} 
          onPress={handleNotifications}
        >
          <Ionicons name="notifications-outline" size={22} color={iconColor} />
          {showUnread && <View style={styles.notificationBadge} />}
        </TouchableOpacity>
      </View>
      {renderNotificationsPanel()}
    </View>
  );

  if (transparent) {
    return (
      <View style={styles.navbarContainerTransparent}>
         {content}
      </View>
    );
  }

  return (
    <BlurView 
        intensity={80} 
        tint={isDark ? "dark" : "light"} 
        style={styles.navbarContainerBlur}
    >
        {content}
    </BlurView>
  );
}

const getStyles = (colors: ThemeColors, tm: number, isDark: boolean, transparent: boolean) => StyleSheet.create({
  navbarContainerTransparent: {
    position: 'absolute', top: 0, width: '100%', zIndex: 110, backgroundColor: 'transparent'
  },
  navbarContainerBlur: {
    width: '100%', zIndex: 110, 
    borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
  },
  navbarInner: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 20, width: '100%', maxWidth: 800, alignSelf: 'center',
    position: 'relative'
  },
  
  leftContainer: { flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 10, flex: 1 },
  rightContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, zIndex: 10 },
  
  iconBtn: { 
    width: 44, height: 44, borderRadius: 12, 
    backgroundColor: transparent ? 'rgba(0,0,0,0.25)' : (isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9'), 
    justifyContent: 'center', alignItems: 'center',
    borderWidth: transparent ? 0 : 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'
  },
  brandText: { fontWeight: '900', fontSize: 18 * tm, color: transparent ? '#FFF' : colors.text, letterSpacing: -0.5 },
  
  textSizeControls: { 
    flexDirection: 'row', 
    backgroundColor: transparent ? 'rgba(0,0,0,0.25)' : (isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9'), 
    borderRadius: 14, padding: 4, gap: 2,
    borderWidth: transparent ? 0 : 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'
  },
  textControlBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  textControlBtnActive: { backgroundColor: transparent ? 'rgba(255,255,255,0.2)' : (isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0') },
  textControlLabel: { color: transparent ? '#FFF' : colors.textSecondary, fontSize: 12 * tm, fontWeight: '700' },
  textActiveLabel: { color: transparent ? '#FFF' : colors.primary },

  notificationBadge: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444', borderWidth: 1, borderColor: transparent ? 'transparent' : colors.background },
  
  notifOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  notifCloseArea: { flex: 1 },
  notifPanel: { 
    backgroundColor: colors.background, 
    borderTopLeftRadius: 24, borderTopRightRadius: 24, 
    maxHeight: '70%', minHeight: '40%' 
  },
  notifHeader: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    padding: 20, borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' 
  },
  notifTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  noNotifs: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  notifItem: { 
    flexDirection: 'row', gap: 15, marginBottom: 20, 
    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
    padding: 15, borderRadius: 16 
  },
  notifIconBox: { 
    width: 32, height: 32, borderRadius: 16, 
    backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.1)', 
    alignItems: 'center', justifyContent: 'center' 
  },
  notifItemTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 4 },
  notifItemBody: { fontSize: 13, color: colors.textSecondary, marginBottom: 6, lineHeight: 18 },
  notifItemDate: { fontSize: 11, color: colors.primary, fontWeight: '600' }
});
