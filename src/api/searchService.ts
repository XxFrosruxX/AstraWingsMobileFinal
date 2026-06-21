import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { PopularRouteDto, LogSearchDto } from '../types/flight.types'; // 👈 Importamos

const BASE_URL = API_CONFIG.services.search; 

export const searchService = {
  // Retorna Rutas Populares
  getFeaturedRoutes: async (): Promise<PopularRouteDto[]> => {
    try {
      const url = `${BASE_URL}/Search/routes/featured`;
      const response = await apiClient.get<any>(url);
      
      const resData = response.data;
      const data = resData.data || resData;
      
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Error fetching featured routes", error);
      return [];
    }
  },

  // Registrar búsqueda (Log)
  logSearch: async (data: LogSearchDto): Promise<void> => {
    try {
      await apiClient.post(`${BASE_URL}/Search/log`, data);
    } catch (error) {
      console.error("Error logging search", error); // Fire & Forget (no rompemos la app si falla)
    }
  }
};