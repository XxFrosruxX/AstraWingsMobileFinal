import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Modal, TextInput, ActivityIndicator, Dimensions } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../../App';
import { useSplitFly } from '../../../hooks/useSplitFly';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, SlideInDown, useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { flightService } from '../../../api/flightService';
import { useTheme } from '../../../context/ThemeContext';
import MainLayout from '../../../components/MainLayout';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { addOpacity } from '../../../utils/colorUtils';
import { useTranslation } from 'react-i18next';

export default function SplitFlyRoomScreen() {
  const route = useRoute<any>();
  const { roomId } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  
  const { participants, proposals, activityFeed, chatMessages, vote, proposeFlight, sendChatMessage, currentUserId } = useSplitFly(roomId);

  const [mapMode, setMapMode] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [allFlights, setAllFlights] = useState<any[]>([]);
  const [filteredFlights, setFilteredFlights] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingFlights, setIsLoadingFlights] = useState(false);
  const [selectedMapIdx, setSelectedMapIdx] = useState(0);
  const [chatInput, setChatInput] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreFlights, setHasMoreFlights] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const planeProgress = useSharedValue(0);

  useEffect(() => {
    if (mapMode) {
      planeProgress.value = 0;
      planeProgress.value = withRepeat(
        withTiming(1, {
          duration: 3500,
          easing: Easing.linear,
        }),
        -1,
        false
      );
    }
  }, [selectedMapIdx, mapMode]);

  const animatedPlaneStyle = useAnimatedStyle(() => {
    return {
      left: `${planeProgress.value * 90}%`,
      opacity: planeProgress.value < 0.05 || planeProgress.value > 0.95 ? 0 : 1,
    };
  });

  const getFlightDistance = (from: string = 'BOG', to: string = 'JFK') => {
    const coords: Record<string, { lat: number; lon: number }> = {
      BOG: { lat: 4.7016, lon: -74.1469 },
      JFK: { lat: 40.6398, lon: -73.7789 },
      MIA: { lat: 25.7959, lon: -80.2870 },
      LAX: { lat: 33.9416, lon: -118.4085 },
      MAD: { lat: 40.4902, lon: -3.5672 },
      CDG: { lat: 49.0097, lon: 2.5479 },
      MDE: { lat: 6.1645, lon: -75.4231 },
      CLO: { lat: 3.5432, lon: -76.3816 },
    };
    
    const c1 = coords[from.toUpperCase()] || { lat: 4.7016, lon: -74.1469 };
    const c2 = coords[to.toUpperCase()] || { lat: 25.7959, lon: -80.2870 };
    
    const R = 6371; // Radius in km
    const dLat = (c2.lat - c1.lat) * Math.PI / 180;
    const dLon = (c2.lon - c1.lon) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(c1.lat * Math.PI / 180) * Math.cos(c2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c;
    return `${Math.round(d).toLocaleString()} km`;
  };

  const getWinningProposal = () => {
    if (proposals.length === 0) return null;
    const sorted = [...proposals].sort((a, b) => b.votes.length - a.votes.length);
    return sorted[0];
  };

  const winningProposal = getWinningProposal();

  // Search Modal Initialization (Page 1)
  const openSearchModal = async () => {
    setShowSearchModal(true);
    setIsLoadingFlights(true);
    setCurrentPage(1);
    setHasMoreFlights(true);
    try {
      const res = await flightService.search({ page: 1, limit: 15 });
      const flightsList = Array.isArray(res.data) ? res.data : [];
      setAllFlights(flightsList);
      setFilteredFlights(flightsList);
      if (flightsList.length < 15) {
        setHasMoreFlights(false);
      }
    } catch (e) {
      console.error("Error fetching flights in Split & Fly room:", e);
    } finally {
      setIsLoadingFlights(false);
    }
  };

  // Load More Flights Pagination (Incremental Pages)
  const loadMoreFlights = async () => {
    if (isLoadingMore || !hasMoreFlights) return;
    setIsLoadingMore(true);
    const nextPage = currentPage + 1;
    try {
      const res = await flightService.search({ page: nextPage, limit: 15 });
      const newFlights = Array.isArray(res.data) ? res.data : [];
      
      if (newFlights.length === 0) {
        setHasMoreFlights(false);
      } else {
        setAllFlights(prev => {
          const combined = [...prev, ...newFlights];
          // Filter unique flights by flightNumber to avoid double renders
          const seen = new Set();
          return combined.filter(item => {
            const isDuplicate = seen.has(item.flightNumber);
            seen.add(item.flightNumber);
            return !isDuplicate;
          });
        });
        setCurrentPage(nextPage);
        if (newFlights.length < 15) {
          setHasMoreFlights(false);
        }
      }
    } catch (e) {
      console.error("Error loading more flights:", e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredFlights(allFlights);
    } else {
      const q = searchQuery.toLowerCase();
      const filtered = allFlights.filter(f => 
        f.flightNumber?.toLowerCase().includes(q) ||
        f.origin?.city?.toLowerCase().includes(q) ||
        f.origin?.iataCode?.toLowerCase().includes(q) ||
        f.destination?.city?.toLowerCase().includes(q) ||
        f.destination?.iataCode?.toLowerCase().includes(q) ||
        (f.aircraftModel && f.aircraftModel.toLowerCase().includes(q))
      );
      setFilteredFlights(filtered);
    }
  }, [searchQuery, allFlights]);

  const handleCheckout = () => {
    navigation.navigate('SplitFlyPassengers', { roomId });
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendChatMessage(chatInput);
    setChatInput('');
  };

  return (
    <MainLayout title={`${t('splitFly.roomPrefix')} ${roomId}`}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        {/* Modern Pill Capsule Selector Subheader */}
        <View style={[styles.subHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity style={[styles.subHeaderBackBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={16} color={colors.text} />
            <Text style={[styles.subHeaderBackText, { color: colors.text }]}>{t('splitFly.back')}</Text>
          </TouchableOpacity>

          <View style={styles.roomBadge}>
            <View style={[styles.statusIndicatorSmall, { backgroundColor: colors.success }]} />
            <Text style={[styles.roomBadgeText, { color: colors.textSecondary }]}>
              {participants.length} {t('splitFly.connected')}
            </Text>
          </View>

          <View style={[styles.capsuleToggle, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
            <TouchableOpacity 
              style={[
                styles.toggleBtn, 
                !mapMode ? styles.toggleBtnActive : null, 
                !mapMode ? { backgroundColor: colors.card } : null
              ]}
              onPress={() => setMapMode(false)}
            >
              <Ionicons name="list" size={13} color={!mapMode ? colors.primary : colors.textSecondary} />
              <Text style={[styles.toggleBtnText, { color: !mapMode ? colors.text : colors.textSecondary }]}>{t('splitFly.flights')}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[
                styles.toggleBtn, 
                mapMode ? styles.toggleBtnActive : null, 
                mapMode ? { backgroundColor: colors.card } : null
              ]}
              onPress={() => setMapMode(true)}
            >
              <Ionicons name="earth" size={13} color={mapMode ? colors.primary : colors.textSecondary} />
              <Text style={[styles.toggleBtnText, { color: mapMode ? colors.text : colors.textSecondary }]}>{t('splitFly.3d')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Participants Profile Bar */}
        <View style={[styles.participantsContainer, { borderBottomColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)' }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {participants.map((p, index) => (
              <Animated.View entering={FadeIn.delay(index * 100)} key={p.id} style={styles.participantWrapper}>
                <View style={[styles.avatarContainer, p.status === 'typing' && styles.typingAvatar]}>
                  <Image source={{ uri: p.avatar }} style={styles.avatar} />
                  <View style={[
                    styles.statusIndicator, 
                    { 
                      backgroundColor: p.status === 'online' ? colors.success : p.status === 'typing' ? '#F59E0B' : colors.textSecondary,
                      borderColor: colors.card
                    }
                  ]} />
                </View>
                <Text style={[styles.participantName, { color: colors.textSecondary }]}>{p.name}</Text>
              </Animated.View>
            ))}
          </ScrollView>
        </View>

        <ScrollView style={styles.contentArea} contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
          {mapMode ? (
            <Animated.View entering={FadeIn} style={styles.mapSectionContainer}>
              <View style={[styles.mapContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {winningProposal ? (
                  <View style={styles.mapInner}>
                    {/* Neon Holographic Globe Visual */}
                    <View style={styles.globeVisualContainer}>
                      <View style={styles.globeRouteRow}>
                        <View style={styles.globeRouteIndicator}>
                          <Text style={[styles.globeRouteCode, { color: colors.text }]}>{winningProposal.originCode || 'BOG'}</Text>
                          <Text style={[styles.globeRouteCountry, { color: colors.primary }]} numberOfLines={1}>{winningProposal.originCountry || 'Colombia'}</Text>
                        </View>
                        
                        <View style={[styles.globeSphere, { backgroundColor: colors.primaryLight, borderColor: isDark ? addOpacity(colors.primary, 0.2) : addOpacity(colors.primary, 0.12) }]}>
                          <Ionicons name="earth" size={100} color={isDark ? addOpacity(colors.primary, 0.15) : addOpacity(colors.primary, 0.08)} style={styles.globeIcon} />
                          <View style={[styles.globePulseRing, { borderColor: isDark ? addOpacity(colors.primary, 0.08) : addOpacity(colors.primary, 0.04) }]} />
                          <View style={[styles.globeTrackLine, { borderTopColor: isDark ? addOpacity(colors.primary, 0.4) : addOpacity(colors.primary, 0.25) }]} />
                          <Animated.View style={[styles.globePlaneWrapper, animatedPlaneStyle]}>
                            <Ionicons name="airplane" size={16} color={colors.primary} style={{ transform: [{ rotate: '45deg' }] }} />
                          </Animated.View>
                        </View>

                        <View style={[styles.globeRouteIndicator, { alignItems: 'flex-end' }]}>
                          <Text style={[styles.globeRouteCode, { color: colors.text }]}>{winningProposal.destinationCode || 'JFK'}</Text>
                          <Text style={[styles.globeRouteCountry, { color: colors.primary }]} numberOfLines={1}>{winningProposal.destinationCountry || 'Estados Unidos'}</Text>
                        </View>
                      </View>
                      
                      <View style={[styles.globeOverlayBadge, { backgroundColor: colors.primary }]}>
                        <Ionicons name="star" size={10} color="#FFF" />
                        <Text style={[styles.globeOverlayText, { color: '#FFF' }]}>{t('splitFly.groupLeader')}</Text>
                      </View>
                    </View>

                    {/* Winner Flight Details Card */}
                    <View style={[styles.mapDetailsCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)', borderColor: colors.border }]}>
                      <View style={[styles.mapDetailsHeader, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.mapDetailsFlightNum, { color: colors.text }]}>{winningProposal.airline || 'AstraWings'} {winningProposal.flightNumber}</Text>
                        <Text style={[styles.mapDetailsPrice, { color: colors.primary }]}>${winningProposal.price}</Text>
                      </View>

                      <View style={styles.mapDetailsRoute}>
                        <View style={{ alignItems: 'flex-end', width: '40%' }}>
                          <Text style={[styles.mapRouteText, { color: colors.text }]}>{winningProposal.originCity}</Text>
                          <Text style={[styles.mapRouteCountryText, { color: colors.textSecondary }]}>{winningProposal.originCountry || 'Colombia'}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={16} color={colors.primary} style={{ marginHorizontal: 12 }} />
                        <View style={{ alignItems: 'flex-start', width: '40%' }}>
                          <Text style={[styles.mapRouteText, { color: colors.text }]}>{winningProposal.destinationCity}</Text>
                          <Text style={[styles.mapRouteCountryText, { color: colors.textSecondary }]}>{winningProposal.destinationCountry || 'Estados Unidos'}</Text>
                        </View>
                      </View>

                      <View style={[styles.mapDetailsGrid, { borderTopColor: colors.border }]}>
                        <View style={[styles.gridItemCol, { borderRightColor: colors.border }]}>
                          <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>DURACIÓN</Text>
                          <Text style={[styles.gridItemValue, { color: colors.text }]}>2h 30m</Text>
                        </View>
                        <View style={[styles.gridItemCol, { borderRightColor: colors.border }]}>
                          <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>DISTANCIA</Text>
                          <Text style={[styles.gridItemValue, { color: colors.text }]}>
                            {getFlightDistance(winningProposal.originCode, winningProposal.destinationCode)}
                          </Text>
                        </View>
                        <View style={[styles.gridItemCol, { borderRightWidth: 0 }]}>
                          <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>ESCALAS</Text>
                          <Text style={[styles.gridItemValue, { color: colors.success }]}>
                            Directo
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={[styles.mapMockup, { backgroundColor: colors.card }]}>
                    <Ionicons name="earth" size={100} color={colors.border} />
                    <Text style={[styles.mapText, { color: colors.textSecondary }]}>No hay propuestas con votos en la sala</Text>
                  </View>
                )}
              </View>
            </Animated.View>
          ) : (
            <View style={styles.proposalsContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Vuelos Propuestos</Text>
              {proposals.length === 0 ? (
                <View style={[styles.emptyProposalsBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="airplane-outline" size={40} color={colors.textSecondary} style={{ marginBottom: 12, opacity: 0.5 }} />
                  <Text style={[styles.emptyProposalsText, { color: colors.textSecondary }]}>No hay vuelos propuestos en esta sala.</Text>
                  <Text style={[styles.emptyProposalsSub, { color: colors.textSecondary }]}>Sé el primero en proponer un vuelo real para viajar con tu grupo.</Text>
                </View>
              ) : (
                proposals.map((prop, index) => {
                  const hasVoted = prop.votes.includes(currentUserId);
                  const voteCount = prop.votes.length;
                  const isWinning = voteCount === participants.length;

                  return (
                    <Animated.View 
                      entering={FadeInDown.delay(index * 150)} 
                      key={prop.id} 
                      style={[
                        styles.proposalCard, 
                        { 
                          backgroundColor: colors.card, 
                          borderColor: isWinning ? colors.success : colors.border,
                          }
                      ]}
                    >
                      <View style={styles.proposalInner}>
                        {isWinning && (
                          <View style={[styles.winningBadge, { backgroundColor: colors.success }]}>
                            <Ionicons name="star" size={12} color="#FFF" />
                            <Text style={styles.winningText}>Elegido</Text>
                          </View>
                        )}
                        <View style={styles.proposalHeader}>
                          <Text style={[styles.flightNumber, { color: colors.text }]}>{prop.airline} {prop.flightNumber}</Text>
                          <Text style={[styles.price, { color: colors.primary }]}>${prop.price}</Text>
                        </View>
                        <View style={styles.proposalTimes}>
                          <Text style={[styles.timeText, { color: colors.textSecondary }]}>
                            {prop.originCode ? `${prop.originCode} (${prop.departure})` : prop.departure}
                          </Text>
                          <Ionicons name="arrow-forward" size={16} color={colors.icon} style={{ marginHorizontal: 10 }} />
                          <Text style={[styles.timeText, { color: colors.textSecondary }]}>
                            {prop.destinationCode ? `${prop.destinationCode} (${prop.arrival})` : prop.arrival}
                          </Text>
                        </View>
                        <View style={[styles.proposalFooter, { borderTopColor: colors.border }]}>
                          <View style={styles.votersContainer}>
                            {prop.votes.map((voterId, vIdx) => {
                              const voter = participants.find(p => p.id === voterId);
                              return voter ? (
                                <Image key={vIdx} source={{ uri: voter.avatar }} style={[styles.voterAvatar, { marginLeft: vIdx === 0 ? 0 : -10, borderColor: colors.card }]} />
                              ) : null;
                            })}
                            <Text style={[styles.voteCountText, { color: colors.textSecondary }]}>{voteCount} {voteCount === 1 ? 'voto' : 'votos'}</Text>
                          </View>
                          <TouchableOpacity 
                            style={[
                              styles.voteBtn, 
                              { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderColor: colors.border }, 
                              hasVoted ? styles.votedBtn : null,
                              hasVoted ? { backgroundColor: colors.primary, borderColor: colors.primary } : null
                            ]}
                            onPress={() => vote(prop.id)}
                          >
                            <Ionicons name={hasVoted ? "checkmark" : "thumbs-up"} size={16} color={hasVoted ? "#FFF" : colors.primary} />
                            <Text style={[styles.voteBtnText, { color: hasVoted ? '#FFF' : colors.text }]}>{hasVoted ? 'Votado' : 'Votar'}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </Animated.View>
                  );
                })
              )}

              <TouchableOpacity 
                style={[styles.addProposalBtn, { borderColor: colors.primary, backgroundColor: isDark ? addOpacity(colors.primary, 0.02) : addOpacity(colors.primary, 0.01) }]}
                onPress={openSearchModal}
              >
                <Ionicons name="add-circle-outline" size={22} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={[styles.addProposalBtnText, { color: colors.primary }]}>Proponer Vuelo Real</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Chat de la Sala en Vivo */}
          {!mapMode && (
            <View style={styles.chatSectionContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Chat de la Sala</Text>
              <View style={[styles.chatBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                
                {/* Scrollable message area */}
                <View style={styles.chatMessagesArea}>
                  {chatMessages.length === 0 ? (
                    <View style={styles.chatEmptyState}>
                      <Ionicons name="chatbubbles-outline" size={24} color={colors.textSecondary} style={{ opacity: 0.5, marginBottom: 6 }} />
                      <Text style={[styles.chatEmptyText, { color: colors.textSecondary }]}>No hay mensajes en esta sala aún.</Text>
                      <Text style={[styles.chatEmptySubText, { color: colors.textSecondary }]}>¡Escribe un saludo para tus compañeros de viaje!</Text>
                    </View>
                  ) : (
                    chatMessages.slice(-8).map((msg, index) => {
                      const isMe = msg.userId === currentUserId;
                      return (
                        <View key={msg.id || index} style={[styles.chatMessageRow, isMe ? styles.chatMessageRowMe : styles.chatMessageRowOther]}>
                          {!isMe && <Image source={{ uri: msg.userAvatar }} style={styles.chatAvatar} />}
                          <View style={[
                            styles.chatMessageBubble,
                            isMe 
                              ? [styles.chatBubbleMe, { backgroundColor: colors.primary }]
                              : [styles.chatBubbleOther, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderColor: colors.border }]
                          ]}>
                            {!isMe && <Text style={[styles.chatSenderName, { color: colors.primary }]}>{msg.userName}</Text>}
                            <Text style={[styles.chatMessageText, { color: isMe ? '#FFF' : colors.text }]}>{msg.text}</Text>
                            <Text style={[styles.chatMessageTime, { color: isMe ? 'rgba(255,255,255,0.7)' : colors.textSecondary }]}>{msg.timestamp}</Text>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Input Row */}
                <View style={[styles.chatInputRow, { borderTopColor: colors.border }]}>
                  <TextInput
                    style={[styles.chatTextInput, { color: colors.text }]}
                    placeholder={t('splitFly.chatPlaceholder')}
                    placeholderTextColor={colors.textSecondary}
                    value={chatInput}
                    onChangeText={setChatInput}
                    onSubmitEditing={handleSendChat}
                  />
                  <TouchableOpacity style={[styles.chatSendBtn, { backgroundColor: colors.primary }]} onPress={handleSendChat}>
                    <Ionicons name="send" size={14} color="#FFF" />
                  </TouchableOpacity>
                </View>

              </View>
            </View>
          )}

          {/* Live Activity Box */}
          <View style={styles.activityContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('splitFly.liveActivity')}</Text>
            <View style={[styles.activityBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {activityFeed.map((feed, idx) => (
                <Animated.Text entering={FadeIn} key={idx} style={[styles.activityText, { color: colors.textSecondary, opacity: 1 - idx * 0.15 }]}>
                  {idx === 0 && <Text style={{ color: colors.primary }}>• </Text>}
                  {feed}
                </Animated.Text>
              ))}
            </View>
          </View>

        </ScrollView>

        {/* Floating Action Button for Checkout */}
        <Animated.View entering={SlideInDown.delay(500)} style={[styles.fabContainer, { paddingBottom: insets.bottom + 20 }]}>
          <BlurView intensity={80} tint={isDark ? "dark" : "light"} style={[styles.fabBlur, { borderColor: colors.border }]}>
            <View style={styles.fabContent}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={[styles.fabTitle, { color: colors.text }]}>{t('splitFly.readyToBook')}</Text>
                <Text style={[styles.fabSubtitle, { color: colors.textSecondary }]}>{t('splitFly.proceedToSplitPayment')}</Text>
              </View>
              <TouchableOpacity style={[styles.checkoutBtn, { backgroundColor: colors.primary }]} onPress={handleCheckout}>
                <Text style={[styles.checkoutBtnText, { color: '#FFF' }]}>{t('splitFly.pay')}</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            </View>
          </BlurView>
        </Animated.View>

        {/* Search and Propose Flight Modal */}
        <Modal
          visible={showSearchModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowSearchModal(false)}
        >
          <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.5)' }]}>
            <View style={[
                styles.modalBlurContainer, 
                { 
                  borderColor: colors.border,
                  backgroundColor: colors.background
                }
              ]}
            >
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <TouchableOpacity 
                  style={[
                    styles.modalCloseBtn, 
                    { 
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)', 
                      borderColor: 'rgba(239, 68, 68, 0.3)' 
                    }
                  ]} 
                  onPress={() => setShowSearchModal(false)}
                >
                  <Ionicons name="close" size={24} color="#EF4444" />
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.text, fontWeight: '800' }]}>{t('splitFly.proposeRealFlight')}</Text>
                <View style={{ width: 44 }} />
              </View>

              <View 
                style={[
                  styles.searchBarContainer, 
                  { 
                    backgroundColor: colors.card, 
                    borderColor: colors.border,
                  }
                ]}
              >
                <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder={t('splitFly.searchFlightPlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {isLoadingFlights ? (
                <View style={styles.modalLoaderContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={[styles.modalLoaderText, { color: colors.textSecondary }]}>{t('splitFly.searchingRealTime')}</Text>
                </View>
              ) : (
                <ScrollView 
                  style={styles.modalScroll} 
                  contentContainerStyle={{ paddingBottom: 50, paddingHorizontal: 20 }}
                  showsVerticalScrollIndicator={false}
                >
                  {filteredFlights.length === 0 ? (
                    <View style={styles.noFlightsContainer}>
                      <Ionicons name="airplane-outline" size={60} color={colors.border} />
                      <Text style={[styles.noFlightsText, { color: colors.textSecondary }]}>{t('splitFly.noMatchingFlights')}</Text>
                    </View>
                  ) : (
                    filteredFlights.map((flight, idx) => {
                      const price = flight.priceEconomy ?? 150;
                      const durationStr = flight.duration || '2h 30m';
                      const aircraft = flight.aircraftModel || 'Boeing 787';
                      
                      const originCity = flight.origin?.city || 'Bogotá';
                      const originCode = flight.origin?.iataCode || 'BOG';
                      const originCountry = flight.origin?.country || 'Colombia';
                      const destCity = flight.destination?.city || 'New York';
                      const destCode = flight.destination?.iataCode || 'JFK';
                      const destCountry = flight.destination?.country || 'Estados Unidos';

                      const depTime = flight.departureTime ? new Date(flight.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00 AM';
                      const arrTime = flight.arrivalTime ? new Date(flight.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '12:30 PM';

                      return (
                        <Animated.View 
                          entering={FadeInDown.delay(idx * 50)} 
                          key={flight.id || idx} 
                          style={[
                            styles.flightResultCard, 
                            { 
                              backgroundColor: colors.card, 
                              borderColor: colors.border,
                              borderLeftColor: colors.primary,
                            }
                          ]}
                        >
                          <View style={[styles.flightResultHeader, { borderBottomColor: colors.border }]}>
                            <View>
                              <Text style={[styles.flightResultNumber, { color: colors.text }]}>{flight.flightNumber}</Text>
                              <Text style={[styles.flightResultModel, { color: colors.textSecondary }]}>{aircraft}</Text>
                            </View>
                            <Text style={[styles.flightResultPrice, { color: colors.primary }]}>${price}</Text>
                          </View>

                          <View style={styles.flightResultRouteRow}>
                            <View style={styles.routeCol}>
                              <Text style={[styles.routeCodeText, { color: colors.text }]}>{originCode}</Text>
                              <Text style={[styles.routeCityText, { color: colors.textSecondary }]}>{originCity}</Text>
                              <Text style={[styles.routeTimeText, { color: colors.text }]}>{depTime}</Text>
                            </View>

                            <View style={styles.routeMiddleCol}>
                              <Text style={[styles.durationText, { color: colors.textSecondary }]}>{durationStr}</Text>
                              <View style={[styles.routeLineSeparator, { backgroundColor: colors.border }]} />
                              <Ionicons name="airplane" size={14} color={colors.primary} style={{ marginTop: -8 }} />
                            </View>

                            <View style={[styles.routeCol, { alignItems: 'flex-end' }]}>
                              <Text style={[styles.routeCodeText, { color: colors.text }]}>{destCode}</Text>
                              <Text style={[styles.routeCityText, { color: colors.textSecondary }]}>{destCity}</Text>
                              <Text style={[styles.routeTimeText, { color: colors.text }]}>{arrTime}</Text>
                            </View>
                          </View>

                          <TouchableOpacity
                            style={[styles.proposeBtn, { backgroundColor: colors.primary }]}
                            onPress={() => {
                              proposeFlight({
                                flightNumber: flight.flightNumber,
                                airline: 'AstraWings',
                                price: price,
                                departure: depTime,
                                arrival: arrTime,
                                flightId: flight.id,
                                originCity: originCity,
                                originCode: originCode,
                                originCountry: originCountry,
                                destinationCity: destCity,
                                destinationCode: destCode,
                                destinationCountry: destCountry,
                              });
                              setShowSearchModal(false);
                              setSearchQuery('');
                            }}
                          >
                            <Text style={[styles.proposeBtnText, { color: '#FFF' }]}>Proponer a la Sala</Text>
                            <Ionicons name="arrow-forward" size={16} color="#FFF" />
                          </TouchableOpacity>
                        </Animated.View>
                      );
                    })
                  )}

                  {/* Paginated Lazy Loading Button */}
                  {hasMoreFlights && !searchQuery.trim() && (
                    <TouchableOpacity 
                      style={[styles.loadMoreBtn, { borderColor: colors.primary, backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }]}
                      onPress={loadMoreFlights}
                      disabled={isLoadingMore}
                    >
                      {isLoadingMore ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <>
                          <Text style={[styles.loadMoreText, { color: colors.primary }]}>Cargar más vuelos</Text>
                          <Ionicons name="chevron-down" size={15} color={colors.primary} style={{ marginLeft: 6 }} />
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>

      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  
  subHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderBottomWidth: 1, 
  },
  subHeaderBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  subHeaderBackText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  roomBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 8, 
    paddingVertical: 6, 
    borderRadius: 12, 
  },
  statusIndicatorSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  roomBadgeText: { 
    fontSize: 12, 
    fontWeight: '600', 
  },
  capsuleToggle: { 
    flexDirection: 'row', 
    borderRadius: 16, 
    padding: 3, 
  },
  toggleBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12, 
    gap: 4,
  },
  toggleBtnActive: { 
    },
  toggleBtnText: { 
    fontSize: 12, 
    fontWeight: '700', 
  },

  participantsContainer: { 
    paddingVertical: 14, 
    borderBottomWidth: 1, 
  },
  participantWrapper: { alignItems: 'center', marginRight: 16 },
  avatarContainer: { position: 'relative', marginBottom: 5 },
  typingAvatar: { borderWidth: 1.5, borderColor: '#F59E0B', borderRadius: 25, padding: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  statusIndicator: { 
    position: 'absolute', 
    bottom: -1, 
    right: -1, 
    width: 11, 
    height: 11, 
    borderRadius: 5.5, 
    borderWidth: 2, 
  },
  participantName: { fontSize: 11, fontWeight: '600' },

  contentArea: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: { 
    fontSize: 13, 
    fontWeight: '800', 
    letterSpacing: 1, 
    textTransform: 'uppercase', 
    marginBottom: 14,
    opacity: 0.8
  },
  
  proposalsContainer: { marginBottom: 28 },
  emptyProposalsBox: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderStyle: 'dashed',
  },
  emptyProposalsText: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyProposalsSub: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
    paddingHorizontal: 20,
  },
  proposalCard: { 
    borderRadius: 24, 
    marginBottom: 16, 
    borderWidth: 1, 
    },
  proposalInner: { padding: 20 },
  winningBadge: { 
    position: 'absolute', 
    top: 0, 
    right: 0, 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderBottomLeftRadius: 16 
  },
  winningText: { color: '#FFF', fontSize: 10, fontWeight: 'bold', marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  proposalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  flightNumber: { fontSize: 17, fontWeight: '700', letterSpacing: 0.5 },
  price: { fontSize: 24, fontWeight: '300' },
  proposalTimes: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  timeText: { fontSize: 13, fontWeight: '500' },
  proposalFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    borderTopWidth: 1, 
    paddingTop: 16 
  },
  votersContainer: { flexDirection: 'row', alignItems: 'center' },
  voterAvatar: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5 },
  voteCountText: { fontSize: 12, marginLeft: 8, fontWeight: '500' },
  voteBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 15, 
    paddingVertical: 8, 
    borderRadius: 14, 
    borderWidth: 1, 
  },
  votedBtn: {},
  voteBtnText: { fontSize: 13, fontWeight: '600', marginLeft: 6 },

  addProposalBtn: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    height: 52, 
    borderRadius: 20, 
    borderStyle: 'dashed', 
    borderWidth: 1.5, 
    marginTop: 8 
  },
  addProposalBtnText: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },

  // Live Chat UI Styles
  chatSectionContainer: { marginBottom: 28 },
  chatBox: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chatMessagesArea: {
    padding: 16,
    maxHeight: 300,
    minHeight: 120,
    gap: 12,
  },
  chatEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  chatEmptyText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  chatEmptySubText: {
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 2,
  },
  chatMessageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  chatMessageRowMe: {
    justifyContent: 'flex-end',
  },
  chatMessageRowOther: {
    justifyContent: 'flex-start',
  },
  chatAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
    marginBottom: 2,
  },
  chatMessageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    maxWidth: '75%',
  },
  chatBubbleMe: {
    borderBottomRightRadius: 4,
  },
  chatBubbleOther: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  chatSenderName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  chatMessageText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  chatMessageTime: {
    fontSize: 9,
    alignSelf: 'flex-end',
    marginTop: 4,
    fontWeight: '600',
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
  },
  chatTextInput: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 13,
    fontWeight: '500',
  },
  chatSendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  activityContainer: { marginBottom: 28 },
  activityBox: { 
    borderRadius: 20, 
    padding: 18,
    borderWidth: 1,
  },
  activityText: { fontSize: 13, marginBottom: 8, fontWeight: '500' },

  // Map Mode Styles (Estilo Holográfico de Globo Terráqueo)
  mapSectionContainer: { marginBottom: 28 },
  mapContainer: { 
    height: 480, 
    borderRadius: 32, 
    overflow: 'hidden', 
    borderWidth: 1, 
    marginBottom: 20,
  },
  mapMockup: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  mapText: { marginTop: 16, fontSize: 13, fontWeight: '500' },
  mapInner: { flex: 1, padding: 20, justifyContent: 'space-between', alignItems: 'center' },

  // Sci-fi Globe Styling
  globeVisualContainer: { 
    width: '100%', 
    height: 200, 
    justifyContent: 'center', 
    alignItems: 'center', 
    position: 'relative',
    marginVertical: 10
  },
  globeRouteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 10
  },
  globeRouteIndicator: {
    width: '25%',
    alignItems: 'flex-start'
  },
  globeRouteCode: {
    fontSize: 22,
    fontWeight: '300',
    letterSpacing: -0.5
  },
  globeRouteCountry: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 2,
    letterSpacing: 0.5
  },
  globeSphere: { 
    width: 150, 
    height: 150, 
    borderRadius: 75, 
    borderWidth: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  globeIcon: { opacity: 0.6 },
  globePulseRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    transform: [{ scale: 1.1 }]
  },
  globeTrackLine: { 
    position: 'absolute', 
    width: '120%', 
    height: 80, 
    borderTopWidth: 1.5,
    borderStyle: 'dashed', 
    borderRadius: 50,
    top: 35,
    left: -20,
    opacity: 0.7,
    transform: [{ rotate: '-15deg' }]
  },
  globePlaneWrapper: { 
    position: 'absolute', 
    top: 25,
    transform: [{ rotate: '15deg' }] 
  },
  globeOverlayBadge: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  globeOverlayText: { fontSize: 10, fontWeight: '800', marginLeft: 4, letterSpacing: 0.5, textTransform: 'uppercase' },

  // Flight Details Card Inside Map Mode
  mapDetailsCard: { 
    width: '100%', 
    borderRadius: 24, 
    padding: 16, 
    borderWidth: 1, 
    marginTop: 10
  },
  mapDetailsHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    borderBottomWidth: 1, 
    paddingBottom: 10,
    marginBottom: 10
  },
  mapDetailsFlightNum: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },
  mapDetailsPrice: { fontSize: 20, fontWeight: '300' },
  mapDetailsRoute: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 14
  },
  mapRouteText: { fontSize: 13, fontWeight: '600' },
  mapRouteCountryText: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  mapDetailsGrid: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    borderTopWidth: 1, 
    paddingTop: 12
  },
  gridItemCol: { 
    width: '33.3%', 
    alignItems: 'center',
    borderRightWidth: 1,
  },
  gridItemLabel: { fontSize: 8, fontWeight: '700', letterSpacing: 0.5, marginBottom: 4 },
  gridItemValue: { fontSize: 11, fontWeight: '600' },

  // Modal Styles (Rediseño Estilo Ultra-Minimalista)
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalBlurContainer: { 
    height: Dimensions.get('window').height * 0.85, 
    borderTopLeftRadius: 32, 
    borderTopRightRadius: 32, 
    overflow: 'hidden', 
    borderWidth: 1, 
  },
  modalHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingVertical: 18, 
    borderBottomWidth: 1, 
  },
  modalCloseBtn: { 
    width: 38, 
    height: 38, 
    borderRadius: 19, 
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
  searchBarContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    margin: 20, 
    borderRadius: 18, 
    height: 48, 
    paddingHorizontal: 16, 
    borderWidth: 1, 
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '500' },
  modalLoaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalLoaderText: { marginTop: 12, fontSize: 13, fontWeight: '500' },
  modalScroll: { flex: 1 },
  noFlightsContainer: { alignItems: 'center', marginTop: 50 },
  noFlightsText: { marginTop: 12, fontSize: 13, fontWeight: '500' },
  
  flightResultCard: { 
    borderRadius: 24, 
    padding: 18, 
    marginBottom: 14, 
    borderWidth: 1, 
    borderLeftWidth: 4,
    },
  flightResultHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    borderBottomWidth: 1, 
    paddingBottom: 12, 
    marginBottom: 12 
  },
  flightResultNumber: { fontSize: 15, fontWeight: '700', letterSpacing: 0.5 },
  flightResultModel: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  flightResultPrice: { fontSize: 22, fontWeight: '300' },
  flightResultRouteRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  routeCol: { width: '30%' },
  routeCodeText: { fontSize: 20, fontWeight: '300' },
  routeCityText: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  routeTimeText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  routeMiddleCol: { width: '40%', alignItems: 'center' },
  durationText: { fontSize: 10, marginBottom: 4, fontWeight: '600' },
  routeLineSeparator: { width: '100%', height: 1, },
  proposeBtn: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    height: 44, 
    borderRadius: 14 
  },
  proposeBtnText: { fontSize: 13, fontWeight: '700', marginRight: 6 },

  fabContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20 },
  fabBlur: { borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  fabContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  fabTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },
  fabSubtitle: { fontSize: 11, marginTop: 1, fontWeight: '500' },
  checkoutBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 18, 
    paddingVertical: 10, 
    borderRadius: 14 
  },
  checkoutBtnText: { fontSize: 14, fontWeight: '700' },

  // Paginated Button
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginTop: 10,
    marginBottom: 20,
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
