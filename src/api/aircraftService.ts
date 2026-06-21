import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { AircraftDto } from '../types/fleet.types';
import { ApiResponse } from '../types/auth.types';

const BASE_URL = API_CONFIG.services.flights; 

export const aircraftService = {
  getAll: async (): Promise<AircraftDto[]> => {
    try {
      // ✅ CORRECCIÓN: Quitamos la 's' final. Ahora es '/aircraft'
      const response = await apiClient.get<ApiResponse<AircraftDto[]>>(`${BASE_URL}/aircraft`);
      
      // Axios envuelve la respuesta en .data, y tu backend (según el código Angular)
      // envuelve el array dentro de otra propiedad .data
      return response.data.data || []; 
      
    } catch (error) {
      console.error("Error fetching fleet:", error);
      
      // Si sigue fallando por conexión, devolvemos array vacío para no romper la app
      // o puedes descomentar la data dummy si necesitas probar diseño offline.
      return [];
    }
  }
};