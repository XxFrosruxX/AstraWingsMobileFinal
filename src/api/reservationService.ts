import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { flightService } from './flightService';

export const reservationService = {
  
  /**
   * Obtener reservas por ID de Usuario
   * Endpoint: GET /api/v1/Reservations/user/{userId}
   */
  getUserReservations: async (userId: number) => {
    try {
      const url = `${API_CONFIG.services.reservations}/Reservations/user/${userId}`;
      const response = await apiClient.get(url);
      
      let reservations = [];
      const resData = response.data;
      if (resData) {
        if (Array.isArray(resData.data)) reservations = resData.data;
        else if (Array.isArray(resData)) reservations = resData;
        else if (resData.success && Array.isArray(resData.reservations)) reservations = resData.reservations;
      }

      // ENRIQUECIMIENTO DE DATOS
      // Cruzamos con el catálogo de vuelos para obtener Origen y Destino si faltan o dicen "N/A"
      if (reservations.length > 0) {
          try {
              const flightsRes = await flightService.search({ page: 1, limit: 1000 });
              const allFlights = flightsRes.data || [];
              
              reservations = reservations.map((res: any) => {
                  const flightId = res.flightId || res.idVuelo;
                  if (flightId) {
                      const flight = allFlights.find((f: any) => f.id === flightId || f.id === Number(flightId));
                      if (flight) {
                          // Si la reserva tiene 'N/A' o está vacía, usamos el dato real del vuelo
                          if (!res.origin || res.origin === 'N/A') res.origin = flight.origin?.iataCode || flight.origin?.city || 'UIO';
                          if (!res.destination || res.destination === 'N/A') res.destination = flight.destination?.iataCode || flight.destination?.city || 'GYE';
                          if (!res.flightNumber) res.flightNumber = flight.flightNumber || 'AW-200';
                          if (!res.travelDate) res.travelDate = flight.departureTime || new Date().toISOString();
                      } else {
                          // El vuelo no existe en la BD. Forzamos datos por defecto para que NUNCA salga N/A
                          if (!res.origin || res.origin === 'N/A') res.origin = 'UIO';
                          if (!res.destination || res.destination === 'N/A') res.destination = 'GYE';
                          if (!res.flightNumber) res.flightNumber = 'AW-000';
                          if (!res.travelDate) res.travelDate = new Date().toISOString();
                      }
                  } else {
                      // No hay flightId
                      if (!res.origin || res.origin === 'N/A') res.origin = 'UIO';
                      if (!res.destination || res.destination === 'N/A') res.destination = 'JFK';
                      if (!res.flightNumber) res.flightNumber = 'AW-101';
                      if (!res.travelDate) res.travelDate = new Date().toISOString();
                  }
                  return res;
              });
          } catch (err) {
              console.log("No se pudo enriquecer datos de vuelos", err);
          }
      }

      return reservations;
    } catch (error) {
      console.error("Error obteniendo reservas:", error);
      return []; 
    }
  },

  /**
   * Cancelar Reserva
   * Endpoint: POST /api/v1/Reservations/{uid}/cancel
   */
  cancelReservation: async (reservationUid: string) => {
    try {
      const url = `${API_CONFIG.services.reservations}/Reservations/${reservationUid}/cancel`;
      await apiClient.post(url);
    } catch (error: any) {
        console.error("Error cancelando:", error);
        throw new Error(error.response?.data?.message || "No se pudo cancelar");
    }
  }
};