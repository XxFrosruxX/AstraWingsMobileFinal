import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, StatusBar, Platform } from 'react-native';
import BlurView from '../../components/AndroidSafeBlurView';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp, FadeInDown, SlideInRight, Layout } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';

import { RootStackParamList } from '../../../App';
import MainLayout from '../../components/MainLayout';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { addOpacity } from '../../utils/colorUtils';
import { aiChatService, ChatMessage } from '../../services/aiChatService';
import { airportService } from '../../api/airportService';
import { flightService } from '../../api/flightService';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function AstraWingsXScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { colors, isDark, textSizeMultiplier } = useTheme();
  const styles = getStyles(colors, isDark, textSizeMultiplier);
  const { t } = useTranslation();
  
  // State for interactive elements
  const [cleanSearchActive, setCleanSearchActive] = useState(true);
  const [moodQuery, setMoodQuery] = useState('');
  const [isTypingMood, setIsTypingMood] = useState(false);
  const [moodChatHistory, setMoodChatHistory] = useState<ChatMessage[]>([]);

  const chatScrollRef = useRef<ScrollView>(null);

  // Auto-scroll logic for conversational assistant chat
  useEffect(() => {
    if (moodChatHistory.length > 0 || isTypingMood) {
      setTimeout(() => {
        chatScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [moodChatHistory, isTypingMood]);

  const handleMoodSearch = async () => {
    if (!moodQuery.trim()) return;
    
    const userText = moodQuery.trim();
    // Add user message to UI immediately
    const newUserMsg: ChatMessage = { role: 'user', parts: [{ text: userText }] };
    setMoodChatHistory(prev => [...prev, newUserMsg]);
    setMoodQuery('');
    setIsTypingMood(true);
    
    try {
      // 1. Obtenemos destinos reales y vuelos
      const [airportsRes, flightsRes] = await Promise.allSettled([
        airportService.getAll(),
        flightService.search({ page: 1, limit: 20 })
      ]);
      
      const airportsList = airportsRes.status === 'fulfilled' 
        ? airportsRes.value.map(a => `${a.city} (${a.country})`).join(', ') 
        : '';
        
      let flightsList = '';
      if (flightsRes.status === 'fulfilled' && flightsRes.value.data) {
        flightsList = flightsRes.value.data.map(f => `De ${f.origin?.city} a ${f.destination?.city}: $${f.priceEconomy}`).join('\n');
      }
      
      // 2. Enviamos la consulta con el historial a Gemini
      const responseText = await aiChatService.sendMoodMessage(userText, moodChatHistory, airportsList, flightsList);
      
      const newBotMsg: ChatMessage = { role: 'model', parts: [{ text: responseText }] };
      setMoodChatHistory(prev => [...prev, newBotMsg]);
    } catch (error) {
      const errorMsg: ChatMessage = { role: 'model', parts: [{ text: 'Hubo un problema procesando tu solicitud. Por favor intenta nuevamente.' }] };
      setMoodChatHistory(prev => [...prev, errorMsg]);
    } finally {
      setIsTypingMood(false);
    }
  };

  const downloadPDF = async () => {
    if (moodChatHistory.length === 0) return;
    try {
      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1E293B; background: #FFFFFF; }
              h1 { color: #0F172A; font-size: 28px; border-bottom: 2px solid #6366F1; padding-bottom: 10px; margin-bottom: 30px; }
              .message { margin-bottom: 20px; padding: 20px; border-radius: 12px; }
              .user { background-color: #F8FAFC; border: 1px solid #E2E8F0; }
              .ai { background-color: #EEF2FF; border: 1px solid #C7D2FE; }
              .role { font-weight: bold; margin-bottom: 8px; font-size: 14px; color: #475569; text-transform: uppercase; letter-spacing: 1px; }
              .text { line-height: 1.6; font-size: 15px; }
              .footer { margin-top: 50px; font-size: 12px; color: #94A3B8; text-align: center; }
            </style>
          </head>
          <body>
            <h1>AstraWings - Itinerario AI</h1>
            <p style="color: #64748B; margin-top: -20px; margin-bottom: 40px;">Tu plan de viaje personalizado generado por Astra AI.</p>
            ${moodChatHistory.map(msg => `
              <div class="message ${msg.role === 'user' ? 'user' : 'ai'}">
                <div class="role">${msg.role === 'user' ? 'Tú' : 'Astra AI'}</div>
                <div class="text">${msg.parts[0].text.replace(/\n/g, '<br/>')}</div>
              </div>
            `).join('')}
            <div class="footer">Generado automáticamente por AstraWings App</div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Descargar Plan de Viaje' });
    } catch (error) {
      console.error("Error generating PDF: ", error);
    }
  };

  return (
    <MainLayout title="" transparentNavbar={true}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      <View style={{ flex: 1 }}>
        {/* Minimalist style: No floating orbs */}

        <ScrollView 
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
        >
          {/* Pushed down dynamically below transparent navbar to prevent overlaps */}
          <Animated.View 
            entering={FadeInUp.duration(800)} 
            style={[styles.heroSection, { marginTop: insets.top + 45 }]}
          >
            <View
              style={[
                styles.heroGlassCapsule,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                }
              ]}
            >
              <Text style={[styles.heroBadgeText, { color: colors.textSecondary }]}>
                {t('astraWingsX.futuristicSystem')}
              </Text>
            </View>
            <Text style={styles.heroTitle}>AstraWings <Text style={{ color: '#A855F7' }}>X</Text></Text>
            <Text style={styles.heroSubtitle}>{t('home.astrawingsXSubtitle')}</Text>
          </Animated.View>

          {/* PILLAR 1: Split & Fly */}
          <Animated.View entering={FadeInDown.delay(100)} layout={Layout.springify()}>
            <Text style={styles.sectionTitle}>{t('astraWingsX.socialCollaborative')}</Text>
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('SplitFlyLobby')}>
              <View
                style={[
                  styles.pillarCardBlur,
                  {
                    borderColor: isDark ? 'rgba(59, 130, 246, 0.45)' : 'rgba(59, 130, 246, 0.22)',
                    shadowColor: '#3B82F6',
                    shadowOpacity: isDark ? 0.35 : 0.12,
                  }
                ]}
              >
                <View style={styles.pillarHeader}>
                  <View style={[styles.iconBox, { backgroundColor: isDark ? addOpacity(colors.primary, 0.2) : addOpacity(colors.primary, 0.1) }]}>
                    <Ionicons name="people" size={24} color={colors.primary} />
                  </View>
                  <Text style={styles.pillarTitle}>Split & Fly</Text>
                  <Ionicons name="arrow-forward" size={20} color={colors.primary} style={{ marginLeft: 'auto' }} />
                </View>
                <Text style={styles.pillarDesc}>{t('astraWingsX.splitFlyDesc')}</Text>
                
                <View
                  style={[
                    styles.innerGlassPanel,
                    {
                      borderColor: isDark ? addOpacity(colors.primary, 0.3) : addOpacity(colors.primary, 0.15),
                      backgroundColor: isDark ? addOpacity(colors.primary, 0.05) : addOpacity(colors.primary, 0.02)
                    }
                  ]}
                >
                  <View style={styles.mockAvatarRow}>
                    <View style={[styles.mockAvatar, { backgroundColor: '#3B82F6', borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#FFF' }]} />
                    <View style={[styles.mockAvatar, { backgroundColor: '#F59E0B', borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#FFF', marginLeft: -12 }]} />
                    <View style={[styles.mockAvatar, { backgroundColor: '#10B981', borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#FFF', marginLeft: -12 }]} />
                    
                    {/* Pulsing online neon indicator */}
                    <View style={styles.onlineIndicatorContainer}>
                      <View style={styles.onlineDot} />
                      <View style={styles.onlineDotPulse} />
                    </View>

                    <Text style={[styles.mockText, { color: colors.text }]}>{t('astraWingsX.activeUsers')}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* PILLAR 2: Mood Search & Layovers */}
          <Animated.View entering={FadeInDown.delay(200)} layout={Layout.springify()}>
            <Text style={styles.sectionTitle}>{t('astraWingsX.smartSearch')}</Text>
            <View
              style={[
                styles.pillarCardBlur,
                {
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : 'rgba(245, 158, 11, 0.22)',
                  shadowColor: '#F59E0B',
                  shadowOpacity: isDark ? 0.35 : 0.12,
                }
              ]}
            >
              <View style={[styles.pillarHeader, { justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={[styles.iconBox, { backgroundColor: 'rgba(245,158,11,0.2)' }]}>
                    <Ionicons name="sparkles" size={24} color="#F59E0B" />
                  </View>
                  <Text style={styles.pillarTitle}>{t('astraWingsX.aiAssistant')}</Text>
                </View>
              </View>
              <Text style={styles.pillarDesc}>{t('astraWingsX.aiAssistantDesc')}</Text>

              {/* Conversational Message Scroll Area */}
              <View style={[
                styles.chatAreaContainer, 
                { 
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.15)',
                  backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.4)',
                }
              ]}>
                <ScrollView 
                  ref={chatScrollRef}
                  style={styles.chatScroll}
                  contentContainerStyle={{ padding: 12, paddingBottom: 20 }}
                  nestedScrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                >
                  {moodChatHistory.length === 0 ? (
                    <View style={styles.chatEmptyState}>
                      <Ionicons name="chatbubbles-outline" size={38} color={colors.textSecondary} style={{ opacity: 0.6, marginBottom: 8 }} />
                      <Text style={[styles.chatEmptyText, { color: colors.textSecondary }]}>{t('astraWingsX.chatEmptyText')}</Text>
                    </View>
                  ) : (
                    moodChatHistory.map((msg, index) => {
                      const isUser = msg.role === 'user';
                      return (
                        <Animated.View 
                          key={index} 
                          entering={SlideInRight.springify()} 
                          style={[
                            isUser ? styles.userMessageCard : styles.aiResponseCard,
                            isUser 
                              ? {
                                  backgroundColor: isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(56, 189, 248, 0.12)',
                                  borderColor: isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(56, 189, 248, 0.25)',
                                }
                              : {
                                  backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
                                  borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(245, 158, 11, 0.18)',
                                }
                          ]}
                        >
                          <View style={styles.aiResponseHeader}>
                            <View style={[
                              isUser ? styles.userAvatar : styles.aiAvatar,
                              { backgroundColor: isUser ? '#38BDF8' : '#F59E0B' }
                            ]}>
                              <Ionicons name={isUser ? "person" : "sparkles"} size={12} color="#FFF" />
                            </View>
                            <Text style={[styles.aiResponseTitle, { color: colors.text }]}>{isUser ? "Tú" : "Astra AI"}</Text>
                          </View>
                          <Text style={[styles.aiResponseText, { color: colors.text }]}>{msg.parts[0].text}</Text>
                        </Animated.View>
                      );
                    })
                  )}

                  {isTypingMood && (
                    <Animated.View entering={FadeInDown} style={styles.aiLoadingBoxGlass}>
                      <View
                        style={styles.aiLoadingBlur}
                      >
                        <Ionicons name="sparkles" size={14} color="#F59E0B" style={{ marginRight: 6 }} />
                        <Text style={styles.aiLoadingText}>{t('astraWingsX.aiThinking')}</Text>
                      </View>
                    </Animated.View>
                  )}
                </ScrollView>
              </View>

              {moodChatHistory.length > 0 && (
                <Animated.View entering={FadeInDown.springify()}>
                  <TouchableOpacity 
                    style={styles.pdfDownloadBtn}
                    onPress={downloadPDF}
                  >
                    <Ionicons name="download" size={20} color="#FFF" />
                    <Text style={styles.pdfDownloadBtnText}>{t('astraWingsX.downloadPdf')}</Text>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* Input Box at the bottom */}
              <View
                style={[
                  styles.chatMockupBlur, 
                  { 
                    borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : 'rgba(245, 158, 11, 0.22)',
                    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.75)',
                  }
                ]}
              >
                <TextInput
                  style={[styles.chatInput, { color: colors.text, maxHeight: 100 }]}
                  placeholder={t('astraWingsX.moodInputPlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  value={moodQuery}
                  onChangeText={setMoodQuery}
                  multiline
                />
                <TouchableOpacity style={styles.sendBtn} onPress={handleMoodSearch} disabled={isTypingMood}>
                  
                  <Ionicons name={isTypingMood ? "hourglass-outline" : "send"} size={16} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>

          {/* PILLAR 3: Radical Transparency */}
          <Animated.View entering={FadeInDown.delay(300)} layout={Layout.springify()}>
            <Text style={styles.sectionTitle}>{t('astraWingsX.antiAnxiety')}</Text>
            <View
              style={[
                styles.pillarCardBlur,
                {
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.45)' : 'rgba(16, 185, 129, 0.22)',
                  shadowColor: '#10B981',
                  shadowOpacity: isDark ? 0.35 : 0.12,
                }
              ]}
            >
              <View style={styles.pillarHeader}>
                <View style={[styles.iconBox, { backgroundColor: 'rgba(16,185,129,0.2)' }]}>
                  <Ionicons name="shield-checkmark" size={24} color="#10B981" />
                </View>
                <Text style={styles.pillarTitle}>{t('astraWingsX.radicalTransparency')}</Text>
              </View>
              
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>{t('astraWingsX.cleanSearchTitle')}</Text>
                  <Text style={styles.switchDesc}>{t('astraWingsX.cleanSearchDesc')}</Text>
                </View>
                <Switch 
                  value={cleanSearchActive} 
                  onValueChange={setCleanSearchActive}
                  trackColor={{ false: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)', true: '#10B981' }}
                  thumbColor="#FFF"
                />
              </View>

              <View style={styles.divider} />

              <View style={[
                  styles.fareDropBoxGlass, 
                  { 
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.03)',
                    borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.15)'
                  }
                ]}
              >
                
                <View style={styles.fareDropHeader}>
                  <Ionicons name="trending-down" size={20} color="#10B981" />
                  <Text style={styles.fareDropTitle}>{t('astraWingsX.fareDropActive')}</Text>
                </View>
                <Text style={styles.fareDropDesc}>{t('astraWingsX.fareDropDesc')}</Text>
                
                <View style={styles.savingsNeonContainer}>
                  <Text style={[styles.fareDropSavings, { color: isDark ? '#34D399' : '#059669' }]}>{t('astraWingsX.savings')}</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* PILLAR 4: Smart Copilot */}
          <Animated.View entering={FadeInDown.delay(400)} layout={Layout.springify()}>
            <Text style={styles.sectionTitle}>{t('astraWingsX.smartCopilot')}</Text>
            <View
              style={[
                styles.pillarCardBlur,
                {
                  borderColor: isDark ? 'rgba(168, 85, 247, 0.45)' : 'rgba(168, 85, 247, 0.22)',
                  shadowColor: '#A855F7',
                  shadowOpacity: isDark ? 0.35 : 0.12,
                }
              ]}
            >
              <View style={styles.pillarHeader}>
                <View style={[styles.iconBox, { backgroundColor: 'rgba(168,85,247,0.2)' }]}>
                  <Ionicons name="compass" size={24} color="#A855F7" />
                </View>
                <Text style={styles.pillarTitle}>{t('astraWingsX.copilotTitle')}</Text>
              </View>
              <Text style={styles.pillarDesc}>{t('astraWingsX.copilotDesc')}</Text>

              <View style={[
                  styles.copilotMockupGlass, 
                  { 
                    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.4)',
                    borderColor: isDark ? 'rgba(168, 85, 247, 0.3)' : 'rgba(168, 85, 247, 0.15)'
                  }
                ]}
              >
                
                <View style={styles.copilotTop}>
                  <View>
                    <Text style={styles.copilotLabel}>{t('astraWingsX.finalDestination')}</Text>
                    <Text style={styles.copilotGate}>{t('astraWingsX.gate')}</Text>
                  </View>
                  <View style={styles.copilotTimeBox}>
                    
                    <Ionicons name="walk" size={16} color="#FFF" />
                    <Text style={styles.copilotTime}>{t('astraWingsX.min')}</Text>
                  </View>
                </View>
                
                <View style={styles.progressContainer}>
                  <View style={styles.progressTrack}>
                    
                  </View>
                  <View style={styles.progressMarkers}>
                     <Ionicons name="location" size={16} color={colors.textSecondary} />
                     <Ionicons name="cafe" size={16} color="#A855F7" style={{ marginLeft: '30%' }} />
                     <Ionicons name="airplane" size={16} color={colors.textSecondary} style={{ marginLeft: 'auto' }} />
                  </View>
                </View>

                <View style={[
                    styles.copilotAlertBoxGlass, 
                    { 
                      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.06)' : 'rgba(254, 243, 199, 0.45)',
                      borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : 'rgba(253, 230, 138, 0.35)'
                    }
                  ]}
                >
                  
                  <View style={styles.copilotAlertIcon}>
                    <Ionicons name="bulb" size={20} color="#F59E0B" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.copilotSuggestionTitle}>Sugerencia en Ruta</Text>
                    <Text style={styles.copilotSuggestion}>Estás a 3 min de Starbucks. Tienes tiempo suficiente para un café antes de abordar.</Text>
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    </MainLayout>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean, tm: number) => StyleSheet.create({
  content: { padding: 20, paddingBottom: 50 },
  
  // Floating Backdrop Glow Orbs
  glowOrb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.85,
  },

  // Hero custom glass insignia & styles (Centered perfectly!)
  heroSection: { 
    width: '100%', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 40, 
    marginTop: 10, 
    alignSelf: 'center' 
  },
  heroGlassCapsule: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    shadowColor: '#A855F7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.2 : 0.04,
    shadowRadius: 10,
    elevation: 3,
  },
  heroBadgeText: {
    fontSize: 10 * tm,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center'
  },
  heroTitle: { fontSize: 32 * tm, fontWeight: '900', color: colors.text, marginBottom: 10, textAlign: 'center', alignSelf: 'center' },
  heroSubtitle: { fontSize: 16 * tm, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 * tm, paddingHorizontal: 10, alignSelf: 'center' },

  sectionTitle: { color: colors.textSecondary, fontSize: 14 * tm, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10, marginLeft: 5, marginTop: 20 },
  
  pillarCardBlur: {
    borderRadius: 24,
    padding: 25,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: Platform.OS === 'android' ? 0 : 8,
    marginBottom: 20,
  },
  pillarHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  iconBox: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  pillarTitle: { color: colors.text, fontSize: 22 * tm, fontWeight: '800' },
  pillarDesc: { color: colors.textSecondary, fontSize: 14 * tm, lineHeight: 22 * tm, marginBottom: 20 },

  // Inner glass panels
  innerGlassPanel: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.02,
    shadowRadius: 8,
    elevation: Platform.OS === 'android' ? 0 : 3,
  },
  mockAvatarRow: { flexDirection: 'row', alignItems: 'center' },
  mockAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 2 },
  mockText: { color: colors.textSecondary, fontSize: 13 * tm, marginLeft: 15, fontWeight: '700' },

  // Pulsing online indicator
  onlineIndicatorContainer: {
    position: 'relative',
    width: 12,
    height: 12,
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    zIndex: 2,
  },
  onlineDotPulse: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
    opacity: 0.45,
    zIndex: 1,
  },

  // Conversational Assistant Chat Styles
  chatAreaContainer: {
    height: 320,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.15 : 0.02,
    shadowRadius: 12,
    elevation: Platform.OS === 'android' ? 0 : 4,
  },
  chatScroll: {
    flex: 1,
  },
  chatEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  chatEmptyText: {
    fontSize: 13 * tm,
    textAlign: 'center',
    lineHeight: 18 * tm,
    opacity: 0.7,
  },
  chatMockupBlur: { 
    flexDirection: 'row', 
    alignItems: 'flex-end', 
    borderRadius: 24, 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    minHeight: 60, 
    borderWidth: 1, 
    shadowColor: '#F59E0B',
    shadowOpacity: isDark ? 0.25 : 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: Platform.OS === 'android' ? 0 : 4,
    overflow: 'hidden',
  },
  chatInput: { flex: 1, fontSize: 15 * tm, paddingVertical: 5, paddingRight: 10, minHeight: 40 },
  sendBtn: { 
    width: 40, 
    height: 40, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#F59E0B',
  },
  pdfDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 15,
  },
  pdfDownloadBtnText: {
    color: '#FFF',
    fontSize: 15 * tm,
    fontWeight: '800',
    marginLeft: 8,
  },
  
  aiLoadingBoxGlass: { 
    marginTop: 10, 
    alignSelf: 'flex-start', 
    borderRadius: 16, 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.25)',
  },
  aiLoadingBlur: {
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: 8, 
    paddingHorizontal: 12,
  },
  aiLoadingText: { color: '#F59E0B', fontSize: 12 * tm, fontWeight: '700' },

  aiResponseCard: { marginTop: 10, padding: 16, borderRadius: 20, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: isDark ? 0.2 : 0.02, shadowRadius: 6, elevation: Platform.OS === 'android' ? 0 : 2, maxWidth: '85%', alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  userMessageCard: { marginTop: 10, padding: 16, borderRadius: 20, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: isDark ? 0.2 : 0.02, shadowRadius: 6, elevation: Platform.OS === 'android' ? 0 : 2, maxWidth: '85%', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiResponseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)', paddingBottom: 8 },
  aiAvatar: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  userAvatar: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  aiResponseTitle: { fontSize: 13 * tm, fontWeight: '800' },
  aiResponseText: { fontSize: 14 * tm, lineHeight: 20 * tm },

  // Pillar 3 Mockup
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  switchTitle: { color: colors.text, fontSize: 16 * tm, fontWeight: 'bold', marginBottom: 4 },
  switchDesc: { color: colors.textSecondary, fontSize: 13 * tm, lineHeight: 18 * tm, paddingRight: 20 },
  divider: { height: 1, backgroundColor: colors.border, marginBottom: 20 },
  
  fareDropBoxGlass: { 
    padding: 20, 
    borderRadius: 20, 
    borderWidth: 1, 
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.02,
    shadowRadius: 8,
    elevation: Platform.OS === 'android' ? 0 : 3,
  },
  fareDropHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  fareDropTitle: { color: '#10B981', fontSize: 15 * tm, fontWeight: 'bold', marginLeft: 8 },
  fareDropDesc: { color: colors.textSecondary, fontSize: 13 * tm, lineHeight: 18 * tm },
  savingsNeonContainer: {
    alignSelf: 'flex-start',
    marginTop: 15,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.08)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(52, 211, 153, 0.3)' : 'rgba(5, 150, 105, 0.18)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.3 : 0.05,
    shadowRadius: 8,
    elevation: Platform.OS === 'android' ? 0 : 2,
  },
  fareDropSavings: { fontSize: 22 * tm, fontWeight: '900' },

  // Pillar 4 Mockup Glass Custom Styles
  copilotMockupGlass: { 
    padding: 24, 
    borderRadius: 24, 
    borderWidth: 1, 
    overflow: 'hidden', 
    shadowColor: '#A855F7', 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: isDark ? 0.25 : 0.08, 
    shadowRadius: 16, 
    elevation: Platform.OS === 'android' ? 0 : 6 
  },
  copilotTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 25 },
  copilotLabel: { color: colors.textSecondary, fontSize: 12 * tm, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  copilotGate: { color: colors.text, fontSize: 32 * tm, fontWeight: '900', letterSpacing: -1 },
  copilotTimeBox: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 16, 
    shadowColor: '#A855F7', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.4, 
    shadowRadius: 8, 
    elevation: Platform.OS === 'android' ? 0 : 4,
    overflow: 'hidden'
  },
  copilotTime: { color: '#FFF', fontWeight: 'bold', fontSize: 14 * tm, marginLeft: 6, zIndex: 2 },
  
  progressContainer: { marginBottom: 25 },
  progressTrack: { height: 8, backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  progressFill: { width: '40%', height: '100%', borderRadius: 4 },
  progressMarkers: { flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingHorizontal: 2 },
  
  copilotAlertBoxGlass: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    borderRadius: 20, 
    borderWidth: 1, 
    marginTop: 16, 
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.02,
    shadowRadius: 8,
    elevation: Platform.OS === 'android' ? 0 : 3,
  },
  copilotAlertIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#FCD34D', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  copilotSuggestionTitle: { color: isDark ? '#FCD34D' : '#D97706', fontSize: 14 * tm, fontWeight: 'bold', marginBottom: 2 },
  copilotSuggestion: { color: isDark ? 'rgba(255,255,255,0.85)' : '#92400E', fontSize: 13 * tm, lineHeight: 18 * tm }
});
