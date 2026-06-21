import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  DeviceEventEmitter
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aircraftService } from '../../api/aircraftService';
import { airportService } from '../../api/airportService';
import { flightService } from '../../api/flightService';
import { promotionService } from '../../api/promotionService';
import { searchService } from '../../api/searchService';
import { ThemeColors, useTheme } from '../../context/ThemeContext';
import { aiChatService, ChatMessage } from '../../services/aiChatService';
import BlurView from '../AndroidSafeBlurView';

interface Message {
  id: string;
  text: string;
  isBot: boolean;
}

export default function FloatingChatbot() {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [appContext, setAppContext] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  const initialGreeting: Message = { id: '1', text: '¡Hola! Soy AstraBot 🤖. ¿En qué puedo ayudarte hoy?', isBot: true };
  const [messages, setMessages] = useState<Message[]>([initialGreeting]);

  // Sincronizar visibilidad del chatbot
  useEffect(() => {
    const loadChatbotVisibility = async () => {
      try {
        const stored = await AsyncStorage.getItem('chatbot_visible');
        if (stored !== null) {
          setIsVisible(stored === 'true');
        }
      } catch (e) {
        console.error("Error cargando visibilidad del chatbot", e);
      }
    };
    loadChatbotVisibility();

    const toggleSub = DeviceEventEmitter.addListener('toggle_chatbot', (visible: boolean) => {
      setIsVisible(visible);
    });

    const statusSub = DeviceEventEmitter.addListener('chatbot_status_changed', (status: boolean) => {
      setIsVisible(status);
    });

    return () => {
      toggleSub.remove();
      statusSub.remove();
    };
  }, []);

  const handleDismiss = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsVisible(false);
    try {
      await AsyncStorage.setItem('chatbot_visible', 'false');
      DeviceEventEmitter.emit('chatbot_status_changed', false);
    } catch (e) {
      console.error("Error guardando visibilidad del chatbot", e);
    }
  };

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      // Borrar caché de la conversación al minimizar/cerrar
      setMessages([initialGreeting]);
      setInputText('');
    }
  }, [isOpen]);

  // Obtener contexto de la app la primera vez que se abre
  useEffect(() => {
    if (isOpen && !appContext) {
      const fetchContext = async () => {
        try {
          // Ejecutamos todas las promesas en paralelo para no bloquear
          const [routesRes, flightRes, airportRes, aircraftRes, promoRes] = await Promise.allSettled([
            searchService.getFeaturedRoutes(),
            flightService.search({ page: 1, limit: 10 }),
            airportService.getAll(),
            aircraftService.getAll(),
            promotionService.getAllPromotions()
          ]);

          let contextString = '';

          // 1. Promociones
          if (promoRes.status === 'fulfilled' && promoRes.value.length > 0) {
            contextString += 'OFERTAS Y PROMOCIONES ACTUALES:\n';
            promoRes.value.forEach(p => {
              contextString += `- Código: ${p.code} | Descuento: ${p.discountValue}${p.discountType === 'Percentage' ? '%' : '$'} | Expira: ${new Date(p.validUntil).toLocaleDateString()}\n`;
            });
            contextString += '\n';
          }

          // 2. Rutas Populares
          if (routesRes.status === 'fulfilled' && routesRes.value.length > 0) {
            contextString += 'RUTAS POPULARES:\n';
            routesRes.value.forEach(r => {
              contextString += `- Desde ${r.originCity} hacia ${r.destinationCity}: precio desde $${r.minPrice}\n`;
            });
            contextString += '\n';
          }

          // 3. Próximos Vuelos y Asientos
          if (flightRes.status === 'fulfilled' && flightRes.value.data && flightRes.value.data.length > 0) {
            contextString += 'PRÓXIMOS VUELOS PROGRAMADOS:\n';
            flightRes.value.data.slice(0, 5).forEach(f => {
              contextString += `- Vuelo ${f.flightNumber}: ${f.origin?.city} a ${f.destination?.city} | Salida: ${new Date(f.departureTime).toLocaleString()} | Precio Económico: $${f.priceEconomy} | Asientos Libres: ${f.availableSeatsEconomy} (Econ) y ${f.availableSeatsBusiness} (Business)\n`;
            });
            contextString += '\n';
          }

          // 4. Aeropuertos Disponibles
          if (airportRes.status === 'fulfilled' && airportRes.value.length > 0) {
            contextString += 'AEROPUERTOS DISPONIBLES (DESTINOS):\n';
            contextString += airportRes.value.map(a => `${a.city} (${a.iataCode})`).join(', ') + '\n\n';
          }

          // 5. Flota de Aviones
          if (aircraftRes.status === 'fulfilled' && aircraftRes.value.length > 0) {
            contextString += 'NUESTRA FLOTA DE AVIONES:\n';
            aircraftRes.value.forEach(a => {
              // Cast template representation to any to prevent static typing property mismatches
              contextString += `- ${(a as any).model} (Pasajeros: ${(a as any).capacity})\n`;
            });
          }

          setAppContext(contextString);
        } catch (error) {
          console.log("No se pudo cargar el contexto completo para el chatbot", error);
        }
      };
      fetchContext();
    }
  }, [isOpen, appContext]);

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userText = inputText.trim();
    const userMessage: Message = {
      id: Date.now().toString(),
      text: userText,
      isBot: false,
    };

    // Preparar historial para Gemini (omitiendo el saludo inicial si se desea, o mapeándolo)
    const history: ChatMessage[] = messages
      .filter(m => m.id !== '1') // Omitir el saludo inicial en el historial
      .map(m => ({
        role: m.isBot ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const responseText = await aiChatService.sendMessage(userText, history, appContext);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        isBot: true,
      };

      setMessages(prev => [...prev, botMessage]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Lo siento, tuve un problema al procesar tu solicitud. Intenta de nuevo.",
        isBot: true,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    return (
      <View style={[styles.messageBubble, item.isBot ? styles.botBubble : styles.userBubble]}>
        <Text style={[styles.messageText, item.isBot ? styles.botText : styles.userText]}>
          {item.text}
        </Text>
      </View>
    );
  };

  return (
    <>
      {/* Botón Flotante */}
      {isVisible && !isOpen && (
        <View style={styles.fabContainer}>
          <TouchableOpacity
            style={styles.fab}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setIsOpen(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="chatbubbles" size={28} color="#FFF" />
            <View style={styles.badge} />
          </TouchableOpacity>
        </View>
      )}

      {/* Modal de Chat */}
      <Modal visible={isOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <BlurView
            intensity={95}
            tint={isDark ? "dark" : "light"}
            style={styles.chatContainer}
          >
            <SafeAreaView style={{ flex: 1 }}>

              {/* Header del Chat */}
              <View style={[styles.chatHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.headerInfo}>
                  <View style={styles.avatar}>
                    <Ionicons name="planet" size={24} color="#FFF" />
                  </View>
                  <View>
                    <Text style={styles.headerTitle}>AstraBot</Text>
                    <Text style={styles.headerSubtitle}>En línea</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setIsOpen(false)} style={styles.closeBtn}>
                  <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Lista de Mensajes */}
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={item => item.id}
                renderItem={renderMessage}
                contentContainerStyle={styles.messageList}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={isLoading ? (
                  <View style={[styles.messageBubble, styles.botBubble, { opacity: 0.7 }]}>
                    <Text style={[styles.messageText, styles.botText]}>Escribiendo...</Text>
                  </View>
                ) : null}
              />

              {/* Input Area */}
              <View style={[styles.inputArea, { borderTopColor: colors.border }]}>
                <TextInput
                  style={[styles.input, { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.5)', borderColor: colors.border }]}
                  placeholder="Escribe tu mensaje..."
                  placeholderTextColor={colors.textSecondary}
                  value={inputText}
                  onChangeText={setInputText}
                  onSubmitEditing={handleSend}
                  returnKeyType="send"
                  editable={!isLoading}
                />
                <TouchableOpacity
                  style={[styles.sendBtn, (!inputText.trim() || isLoading) && { opacity: 0.5 }]}
                  onPress={handleSend}
                  disabled={!inputText.trim() || isLoading}
                >
                  <Ionicons name="send" size={20} color="#FFF" />
                </TouchableOpacity>
              </View>

            </SafeAreaView>
          </BlurView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  // FAB
  fabContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 110 : 100,
    right: 20,
    width: 60,
    height: 60,
    zIndex: 9999,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  fabClose: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(30, 41, 59, 0.95)',
    borderWidth: 1.5,
    borderColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.primary
  },

  // Modal Structure
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  chatContainer: {
    backgroundColor: isDark ? 'rgba(18, 18, 18, 0.72)' : 'rgba(248, 250, 252, 0.72)',
    height: '80%', // Ocupa el 80% de la pantalla inferior
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: isDark ? 0.35 : 0.08,
    shadowRadius: 24,
    elevation: 25,
  },

  // Header
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    backgroundColor: 'transparent',
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.success,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 8,
    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
    borderRadius: 20,
  },

  // Messages
  messageList: {
    padding: 20,
    paddingBottom: 40,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 14,
    borderRadius: 20,
    marginBottom: 15,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.7)',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userText: {
    color: '#FFF',
    fontWeight: '500',
  },
  botText: {
    color: colors.text,
  },

  // Input Area
  inputArea: {
    flexDirection: 'row',
    padding: 15,
    paddingBottom: Platform.OS === 'ios' ? 10 : 15, // Safe area compensation
    backgroundColor: 'transparent',
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 14,
    color: colors.text,
    maxHeight: 100,
    borderWidth: 1,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
    marginBottom: 1,
  }
});
