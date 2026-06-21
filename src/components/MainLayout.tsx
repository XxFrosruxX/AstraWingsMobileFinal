import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Animated, Dimensions, TouchableOpacity, Easing } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import NotificationsSidebar, { NOTIFICATIONS_SIDEBAR_WIDTH } from './NotificationsSidebar';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.80;

interface MainLayoutProps {
  children: React.ReactNode;
  title?: string;
  transparentNavbar?: boolean;
  onOpenNotifications?: () => void;
  hasUnread?: boolean;
  noScroll?: boolean;
}

export default function MainLayout({ children, title, transparentNavbar, hasUnread }: MainLayoutProps) {
  const { colors, isDark } = useTheme();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isNotifOpen, setNotifOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let toValue = 0;
    if (isSidebarOpen) toValue = SIDEBAR_WIDTH;
    if (isNotifOpen) toValue = -NOTIFICATIONS_SIDEBAR_WIDTH;

    Animated.timing(slideAnim, {
      toValue,
      duration: 300,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start();
  }, [isSidebarOpen, isNotifOpen]);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0F172A' : '#F8FAFC' }]}>
      {/* Sidebars rendered as stationary base layers, conditionally to avoid overlaps */}
      {isSidebarOpen && <Sidebar isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />}
      {isNotifOpen && <NotificationsSidebar isOpen={isNotifOpen} onClose={() => setNotifOpen(false)} />}

      {/* Main Content that gets pushed to reveal Sidebar */}
      <Animated.View style={[
        styles.mainContent, 
        { 
          backgroundColor: colors.background,
          transform: [{ translateX: slideAnim }],
          // Add a subtle shadow to the pushed screen for depth
          shadowColor: '#000',
          shadowOffset: { width: isSidebarOpen ? -5 : (isNotifOpen ? 5 : 0), height: 0 },
          shadowOpacity: (isSidebarOpen || isNotifOpen) ? 0.2 : 0,
          shadowRadius: 20,
          elevation: (isSidebarOpen || isNotifOpen) ? 25 : 0,
          borderRadius: (isSidebarOpen || isNotifOpen) ? 30 : 0,
          overflow: 'hidden'
        }
      ]}>
        <Navbar 
          onOpenSidebar={() => { setNotifOpen(false); setSidebarOpen(!isSidebarOpen); }} 
          title={title} 
          transparent={transparentNavbar} 
          onOpenNotifications={() => { setSidebarOpen(false); setNotifOpen(!isNotifOpen); }}
          hasUnread={hasUnread}
        />
        
        {children}

        {/* Overlay to close sidebars when tapping outside */}
        {(isSidebarOpen || isNotifOpen) && (
           <TouchableOpacity 
              activeOpacity={1}
              onPress={() => { setSidebarOpen(false); setNotifOpen(false); }}
              style={styles.contentOverlay}
           />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mainContent: { flex: 1 },
  contentOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)', 
    zIndex: 1000,
  }
});
