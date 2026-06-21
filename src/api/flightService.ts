import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { FlightDto, FlightFilterDto } from '../types/flight.types';

const BASE_URL = API_CONFIG.services.flights;

export const flightService = {
  search: async (filters: FlightFilterDto): Promise<{ data: FlightDto[], total: number }> => {
    try {
      // ⚠️ CAMBIO ESTRATÉGICO:
      // Ignoramos la búsqueda por Backend (/search) porque devuelve 0 resultados.
      // En su lugar, pedimos TODOS los vuelos (/flights) y filtramos en el componente (ExploreScreen).

      const url = `${BASE_URL}/flights`;
      const params = new URLSearchParams();

      const page = filters.page ? filters.page.toString() : '1';
      const limit = filters.limit ? filters.limit.toString() : '1000';

      params.append('page', page);
      params.append('limit', limit);

      console.log(`🚀 [REQ] URL: ${url}?${params.toString()}`);

      const response = await apiClient.get<any>(`${url}?${params.toString()}`);
      const resData = response.data;

      let flightsData: FlightDto[] = [];

      // Normalización de respuesta (Array vs Objeto)
      if (Array.isArray(resData)) {
        flightsData = resData;
      } else if (resData && typeof resData === 'object') {
        if (Array.isArray(resData.data)) {
          flightsData = resData.data;
        } else if (Array.isArray(resData.result)) {
          flightsData = resData.result;
        } else if (resData.data && resData.data.id) {
          flightsData = [resData.data];
        }
      }

      // Filtro de seguridad para datos corruptos
      flightsData = flightsData.filter(item => item && item.id);

      console.log(`✅ [RES] Vuelos descargados: ${flightsData.length}`);

      return {
        data: flightsData,
        total: flightsData.length
      };

    } catch (error: any) {
      if (error.response) {
        // El servidor respondió con un código (404, 500, etc)
        console.log("Data:", error.response.data);
        console.log("Status:", error.response.status);
      } else if (error.request) {
        // La petición se hizo pero no hubo respuesta (Problema de red/CORS)
        console.log("Request info:", error.request);
      } else {
        console.log("Error Message:", error.message);
      }
      throw error;
    }
  }
};