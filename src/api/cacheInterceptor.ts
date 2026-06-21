import { AxiosInstance } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Tiempo de vida de la caché: 5 minutos (300,000 milisegundos)
const CACHE_TTL = 5 * 60 * 1000;

export const applyCacheInterceptor = (apiClient: AxiosInstance) => {
  apiClient.interceptors.request.use(async (config) => {
    // Solo cacheamos peticiones GET
    if (config.method?.toLowerCase() === 'get') {
      const url = config.url || '';
      
      // ⚠️ EXCLUSIÓN: No cachear vuelos, asientos ni reservas para garantizar datos en tiempo real
      if (url.includes('/flights') || url.includes('/Reservations') || url.includes('/Holds')) {
        return config;
      }

      const cacheKey = `http_cache_${config.url}`;
      try {
        const cachedStr = await AsyncStorage.getItem(cacheKey);
        if (cachedStr) {
          const cachedData = JSON.parse(cachedStr);
          const now = new Date().getTime();
          // Verificar si no ha expirado
          if (now - cachedData.timestamp < CACHE_TTL) {
            console.log(`LOG ⚡ Servido desde Caché Inteligente: ${config.url}`);
            
            // Adjuntamos un adapter falso que simplemente devuelve la data cacheada
            config.adapter = (async () => {
              return {
                data: cachedData.data,
                status: 200,
                statusText: 'OK',
                headers: {},
                config: config,
                request: {}
              };
            }) as any;
          } else {
             // Limpiar si expiró
             await AsyncStorage.removeItem(cacheKey);
          }
        }
      } catch (e) {
        console.error('Error reading cache:', e);
      }
    }
    return config;
  });

  apiClient.interceptors.response.use(async (response) => {
    const url = response.config.url || '';
    
    // ⚠️ EXCLUSIÓN: No guardar en caché vuelos, asientos ni reservas
    if (url.includes('/flights') || url.includes('/Reservations') || url.includes('/Holds')) {
      return response;
    }

    if (response.config.method?.toLowerCase() === 'get' && response.status === 200) {
      const cacheKey = `http_cache_${response.config.url}`;
      try {
        const cacheData = {
          data: response.data,
          timestamp: new Date().getTime(),
        };
        await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
      } catch (e) {
        console.error('Error saving cache:', e);
      }
    }
    return response;
  });
};
