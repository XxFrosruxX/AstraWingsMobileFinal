import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  SeatMapResponse, 
  SeatHoldResponse, 
  CreateSeatHoldRequest, 
  SeatDto, 
  SeatMapRow 
} from '../types/seat.types';

// ✅ URL ESPECÍFICA PARA EL MICROSERVICIO DE VUELOS (Basada en tu Swagger)
const FLIGHT_API_URL = 'https://apiflight.runasp.net/api/v1'; 

// Creamos una instancia dedicada para no afectar al apiClient de reservas
const flightClient = axios.create({
  baseURL: FLIGHT_API_URL,
  headers: { 
    'Content-Type': 'application/json',
    'User-Agent': 'AstraWingsMobile/1.0.0 (Android)'
  }
});

// Interceptor: Inyectar el Token automáticamente si existe
flightClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken'); // O 'authToken', revisa cómo lo guardas en Login
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const seatService = {
  
  /**
   * 1. OBTENER MAPA DE ASIENTOS
   * Endpoint: /api/v1/flights/{flightId}/seats
   */
  getSeatMap: async (flightId: number, aircraftModel: string = 'Boeing 737'): Promise<SeatMapResponse> => {
    try {
      console.log(`📤 [GET] Buscando asientos: ${FLIGHT_API_URL}/flights/${flightId}/seats`);
      
      const response = await flightClient.get(`/flights/${flightId}/seats`);
      
      // Manejo flexible: a veces viene en data.data, a veces directo
      const seats: SeatDto[] = response.data.data || response.data || [];

      // Lógica de Layout Visual (Idéntica a tu Angular)
      let layout = "3-3";
      const model = aircraftModel.toLowerCase();
      if (model.includes('787') || model.includes('dreamliner')) {
          layout = "3-3-3";
      } else if (model.includes('embraer') || model.includes('e190')) {
          layout = "2-2";
      }

      // Preparamos datos visuales (status, conversion de tipos)
      seats.forEach(s => {
          s.status = s.isAvailable ? 'Available' : 'Occupied';
          s.priceModifier = Number(s.priceModifier);
      });

      // Transformamos la lista plana en filas para el componente visual
      const rows = transformFlatListToRows(seats, layout);
      
      return { rows, cabinLayout: layout };

    } catch (error: any) {
      console.error("❌ Error API Asientos:", error.message);
      
      // Si el backend devuelve 404 (Vuelo no tiene mapa), devolvemos vacío para no romper la app
      if (error.response?.status === 404) {
          console.warn("⚠️ El vuelo no tiene asientos configurados aún.");
          return { rows: [], cabinLayout: "3-3" };
      }
      throw error;
    }
  },

  /**
   * 2. CREAR HOLD (Bloqueo Temporal)
   * Endpoint: /api/v1/Holds/flight/{flightId}
   */
  createHold: async (flightId: number, seatId: number, cabinClass: string, passengerCount: number = 1): Promise<SeatHoldResponse> => {
    const url = `/Holds/flight/${flightId}`;
    
    // Construimos el body aquí para cumplir con la firma simple de la función
    const body: CreateSeatHoldRequest = {
      seatId: seatId,
      passengerCount: passengerCount,
      cabinClass: cabinClass
    };

    console.log(`🔒 [POST] Bloqueando asiento: ${url}`, body);
    const response = await flightClient.post(url, body);
    
    // Retornamos la data mapeada
    return response.data.data || response.data;
  },

  /**
   * 3. CANCELAR HOLD
   * Endpoint: /api/v1/Holds/{holdUid}
   */
  cancelHold: async (holdUid: string): Promise<void> => {
    console.log(`🔓 [DELETE] Liberando hold: ${holdUid}`);
    await flightClient.delete(`/Holds/${holdUid}`);
  }
};

/**
 * LÓGICA DE TRANSFORMACIÓN (Portado exacto de tu código Angular)
 * Convierte un array plano [Seat1, Seat2...] en filas [[Seat1, Seat2], [Seat3, Seat4]...]
 */
function transformFlatListToRows(flatSeats: SeatDto[], layoutStr: string): SeatMapRow[] {
    const rowsMap = new Map<number, SeatDto[]>();
    
    flatSeats.forEach(seat => {
        if (!rowsMap.has(seat.rowNumber)) rowsMap.set(seat.rowNumber, []);
        rowsMap.get(seat.rowNumber)?.push(seat);
    });

    const finalRows: SeatMapRow[] = [];
    const sortedRowNumbers = Array.from(rowsMap.keys()).sort((a, b) => a - b);
    const layoutGroups = layoutStr.split('-').map(Number); // Ej: "3-3" -> [3, 3]

    sortedRowNumbers.forEach(rowNum => {
        const seatsInRow = rowsMap.get(rowNum) || [];
        // Ordenar por letra de columna (A, B, C...)
        seatsInRow.sort((a, b) => a.columnLetter.localeCompare(b.columnLetter));

        const visualizedSeats: (SeatDto | null)[] = [];
        let currentSeatIndex = 0;

        layoutGroups.forEach((groupSize, index) => {
            for (let i = 0; i < groupSize; i++) {
                if (currentSeatIndex < seatsInRow.length) {
                    visualizedSeats.push(seatsInRow[currentSeatIndex]);
                    currentSeatIndex++;
                } else {
                    // Relleno si faltan asientos en la estructura lógica
                    visualizedSeats.push(null); 
                }
            }
            // Agregar pasillo (null) si no es el último grupo
            if (index < layoutGroups.length - 1) visualizedSeats.push(null);
        });

        finalRows.push({ rowNumber: rowNum, seats: visualizedSeats });
    });

    return finalRows;
}