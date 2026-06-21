import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { ApiResponse } from '../types/auth.types';
import { AirportDto } from '../types/flight.types'; // 👈 Importamos el tipo real

const BASE_URL = API_CONFIG.services.flights; 

export const airportService = {
  // Retorna una Promesa de un Array de AirportDto
  getAll: async (): Promise<AirportDto[]> => {
    try {
      const response = await apiClient.get<ApiResponse<AirportDto[]>>(`${BASE_URL}/airports`);
      // Manejo de respuesta estándar de tu backend
      return response.data.data || (response.data as any);
    } catch (error) {
      console.error("Error fetching airports", error);
      return []; 
    }
  }
};