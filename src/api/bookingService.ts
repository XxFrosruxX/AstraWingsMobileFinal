import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiCreateReservationRequest, ReservationResponse } from '../types/booking.types';

// ✅ 1. URL ESPECÍFICA DE RESERVAS
const RESERVATION_API_URL = 'https://apireservationa.runasp.net/api/v1';

const reservationClient = axios.create({
  baseURL: RESERVATION_API_URL,
  timeout: 30000,
  headers: { 
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'AstraWingsMobile/1.0.0 (Android)'
  }
});

// ✅ 2. INTERCEPTOR (Token de Seguridad)
reservationClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const bookingService = {
  createReservation: async (request: ApiCreateReservationRequest): Promise<ReservationResponse> => {
    const endpoint = '/Reservations'; 

    try {
      // ✅ 3. OBTENER EL USUARIO LOGUEADO (Usando las claves correctas)
      let userIdStr = await AsyncStorage.getItem('userId');
      let safeUserId = 0;
      
      if (userIdStr) {
          safeUserId = parseInt(userIdStr, 10);
      } else {
          const userDataStr = await AsyncStorage.getItem('userData'); 
          const userData = userDataStr ? JSON.parse(userDataStr) : null;
          safeUserId = userData?.id || userData?.userId || userData?.Id || 0;
      }

      console.log(`👤 Usuario detectado ID: ${safeUserId}`);

      // ✅ 4. INYECTAR EL ID EN TODOS LOS FORMATOS
      // Al usar spread (...request), traemos todo lo del mapper.
      // Luego sobrescribimos el ID del usuario.
      const payload = {
        ...request,
        
        // Formato Angular / Frontend
        userId: safeUserId,
        
        // Formato C# PascalCase
        UserId: safeUserId,
        
        // Formato Base de Datos (Español)
        idUsuario: safeUserId
      };

      console.log(`🚀 [POST] Enviando a RESERVAS (${RESERVATION_API_URL}):`, JSON.stringify(payload, null, 2));

      // 5. ENVIAR
      const response = await reservationClient.post<any>(endpoint, payload);
      const serverData = response.data; 

      // 6. MAPEAR RESPUESTA
      const mappedResponse: ReservationResponse = {
        success: serverData.success,
        message: serverData.message,
        data: serverData.data,
        
        reservationId: serverData.data?.id || serverData.reservationId, 
        reservationCode: serverData.data?.reservationCode || serverData.reservationCode,
        reservationUid: serverData.data?.reservationUid,
        totalAmount: serverData.data?.totalAmount
      };

      return mappedResponse;

    } catch (error: any) {
      console.error("❌ Error API Reservas:", error.response?.data || error.message);
      throw error;
    }
  }
};