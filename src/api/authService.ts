import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { LoginResponse, ApiResponse, RegisterRequest } from '../types/auth.types'; 
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = API_CONFIG.services.auth;

export const authService = {
  
  // --- LOGIN ---
  login: async (email: string, password: string): Promise<LoginResponse> => {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(`${BASE_URL}/login`, { 
        email, 
        password 
      });

      const backendResponse = response.data;

      if (!backendResponse.success && backendResponse.message) {
          throw new Error(backendResponse.message);
      }

      const loginData = backendResponse.data;

      if (loginData && loginData.accessToken) {
        // 1. Guardar Token
        await AsyncStorage.setItem('userToken', loginData.accessToken);
        
        // 2. ✅ GUARDA EL ID POR SEPARADO (SOLUCIÓN AL WARNING DE MYTRIPS)
        if (loginData.userId) {
            await AsyncStorage.setItem('userId', loginData.userId.toString());
        }

        // 3. Guardar Datos del Usuario (Para el Sidebar)
        await AsyncStorage.setItem('userData', JSON.stringify({
            id: loginData.userId,
            name: loginData.fullName,
            role: loginData.role,
            email: loginData.email
        }));
      }

      return loginData;
    } catch (error) {
      console.error("AuthService Login Error:", error);
      throw error;
    }
  },

  // --- LOGOUT ---
  logout: async () => {
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('userData');
    await AsyncStorage.removeItem('userId'); // ✅ Limpiamos el ID también
  },

  // --- REGISTRO ---
  register: async (data: RegisterRequest): Promise<any> => {
    try {
      const response = await apiClient.post<ApiResponse<any>>(`${BASE_URL}/register`, data);
      const backendResponse = response.data;

      if (!backendResponse.success && backendResponse.message) {
        throw new Error(backendResponse.message);
      }

      return backendResponse.data;
      
    } catch (error) {
      console.error("AuthService Register Error:", error);
      throw error;
    }
  }
};