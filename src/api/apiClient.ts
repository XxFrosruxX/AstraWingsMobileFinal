import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../config/apiConfig';
import { applyCacheInterceptor } from './cacheInterceptor';

const apiClient = axios.create({
  // 🟢 Usamos el gateway configurado para AstraWings
  baseURL: API_CONFIG.gateway, 
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'AstraWingsMobile/1.0.0 (Android)',
  },
  timeout: 30000, // Aumentamos a 30s por si el servidor gratuito tarda en "despertar"
});

// Aplicar Caché Inteligente
applyCacheInterceptor(apiClient);

// 🔒 INTERCEPTOR DE SOLICITUD: Gestión de Tokens
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        // Log de depuración para verificar que el token viaja
        console.log(`LOG 📤 Enviando ${config.method?.toUpperCase()} a: ${config.url}`);
      } else {
        // Es normal no tener token si el usuario no ha iniciado sesión, así que evitamos hacer spam en la consola.
      }
    } catch (error) {
      console.error('LOG ❌ Error recuperando token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 🔍 INTERCEPTOR DE RESPUESTA: Diagnóstico de AstraWings
apiClient.interceptors.response.use(
  (response) => {
    console.log(`LOG ✅ Respuesta Exitosa [${response.status}] de: ${response.config.url}`);
    return response;
  },
  (error) => {
    if (error.response) {
      // El servidor respondió con un error (400, 401, 404, 500)
      console.log(`LOG ❌ Error de Servidor [${error.response.status}]:`, error.response.data);
      
      // Manejo específico para AstraWings
      if (error.response.status === 401) {
        console.error('LOG 🔐 Error de Autenticación: El token no es válido o expiró.');
        // Aquí podrías disparar un evento para cerrar sesión globalmente
      }
      
      if (error.response.status === 400) {
        console.error('LOG 📝 Error de Validación: Revisa si el backend espera nombres en español (idAsiento) o inglés (seatId).');
      }
    } else if (error.request) {
      // La solicitud se hizo pero no hubo respuesta (Network Error)
      console.log('LOG 🌐 Error de Red: No se recibió respuesta del servidor. Revisa tu conexión o el estado de runasp.net.');
    } else {
      console.log('LOG ⚙️ Error de Configuración:', error.message);
    }
    return Promise.reject(error);
  }
);

export { apiClient };