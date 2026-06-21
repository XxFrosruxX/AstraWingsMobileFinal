import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Dynamically resolve server IP to support physical devices on the local Wi-Fi network
export const getHostIp = () => {
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost || '';
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:3000`;
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};

// Configurado por defecto con tu servidor de Render
export const DEFAULT_SERVER_URL = 'https://astrawings-splitfly-server.onrender.com';
const SERVER_URL = DEFAULT_SERVER_URL;

export type Participant = {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'offline' | 'typing' | 'voting' | 'paid' | 'pending';
};

export type Proposal = {
  id: string;
  flightNumber: string;
  airline: string;
  price: number;
  departure: string;
  arrival: string;
  votes: string[]; 
  flightId?: number;
  originCity?: string;
  originCode?: string;
  originCountry?: string;
  destinationCity?: string;
  destinationCode?: string;
  destinationCountry?: string;
};

export type ChatMessage = {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  timestamp: string;
};

export const useSplitFly = (roomId?: string) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [activityFeed, setActivityFeed] = useState<string[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [timeLeft, setTimeLeft] = useState(24 * 60 * 60);
  const [userId, setUserId] = useState<string>('');
  
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!roomId) return;

    let isMounted = true;

    const setupConnection = async () => {
      // Get current user data or create a temporary one
      let userStr = await AsyncStorage.getItem('userData');
      let currentUser;
      
      if (userStr) {
        const data = JSON.parse(userStr);
        const name = data.name || data.firstName || 'Usuario';
        currentUser = {
          id: data.id?.toString() || data.userId?.toString() || Math.random().toString(36).substring(2, 8),
          name: name,
          avatar: data.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=38BDF8&color=fff`,
        };
      } else {
        // Fallback for guest users
        const guestId = Math.random().toString(36).substring(2, 6);
        currentUser = {
          id: guestId,
          name: `Viajero ${guestId}`,
          avatar: `https://ui-avatars.com/api/?name=Viajero&background=38BDF8&color=fff`,
        };
      }

      if (!isMounted) return;
      setUserId(currentUser.id);

      // Get saved server URL or fallback to dynamic host IP
      const savedUrl = await AsyncStorage.getItem('splitfly_server_url');
      const connectionUrl = savedUrl || SERVER_URL;

      console.log(`🌐 Connecting to Split & Fly Server at: ${connectionUrl}`);

      // Connect to Socket.IO server
      const socket = io(connectionUrl);
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('join_room', { roomId, user: currentUser });
      });

      socket.on('room_state', (state: any) => {
        setParticipants(state.participants);
        setProposals(state.proposals);
        setActivityFeed(state.activityFeed);
        setChatMessages(state.chatMessages || []);
        setTimeLeft(state.timeLeft);
      });

      socket.on('update_activity', (feed: string[]) => {
        setActivityFeed(feed);
      });

      socket.on('new_chat_message', (msg: ChatMessage) => {
        if (isMounted) {
          setChatMessages(prev => [...prev, msg]);
        }
      });
    };

    setupConnection();

    return () => {
      isMounted = false;
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId]);

  const vote = (proposalId: string) => {
    if (socketRef.current && userId) {
      socketRef.current.emit('vote', { roomId, userId, proposalId });
    }
  };

  const proposeFlight = (flight: Omit<Proposal, 'id' | 'votes'>) => {
    if (socketRef.current && userId) {
      socketRef.current.emit('propose_flight', { roomId, userId, flight });
    }
  };

  const payShare = (targetUserId?: string) => {
    if (socketRef.current) {
      socketRef.current.emit('pay_share', { roomId, userId: targetUserId || userId });
    }
  };

  const startPaymentSimulation = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('simulate_group_payments', { roomId });
    }
  }, [roomId]);

  const sendChatMessage = (message: string) => {
    if (socketRef.current && userId && message.trim()) {
      socketRef.current.emit('send_chat_message', { roomId, userId, message: message.trim() });
    }
  };

  return {
    participants,
    proposals,
    activityFeed,
    chatMessages,
    timeLeft,
    vote,
    proposeFlight,
    payShare,
    startPaymentSimulation,
    sendChatMessage,
    currentUserId: userId
  };
};
