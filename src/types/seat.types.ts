export type CabinClass = 'Economy' | 'PremiumEconomy' | 'Business' | 'First';
export type SeatStatus = 'Available' | 'Occupied' | 'Selected' | 'Blocked';

export interface SeatDto {
  id: number;              // ID único del asiento en la BD
  seatNumber: string;      // Ejemplo: "12A"
  rowNumber: number;       // Fila (ej: 12)
  columnLetter: string;    // Columna (ej: "A")
  
  // Usamos el tipo específico para evitar errores de escritura
  cabinClass: CabinClass;  
  
  seatType: string;        // Window, Aisle, Middle
  isExitRow: boolean;      // ¿Es fila de emergencia?
  isExtraLegroom: boolean; // ¿Tiene espacio extra para las piernas?
  isAvailable: boolean;    // Estado real en la base de datos
  priceModifier: number;   // Multiplicador de precio (ej: 1.5 para Business)
  
  // Propiedad auxiliar opcional para manejar el estado visual en el teléfono
  status?: SeatStatus; 
}

// Interfaces adicionales para el mapa de asientos (Seat Map)
export interface SeatMapRow {
  rowNumber: number;
  seats: (SeatDto | null)[]; // Permite nulos para representar el pasillo (Aisle)
}

export interface SeatMapResponse {
  rows: SeatMapRow[];
  cabinLayout: string;       // Ejemplo: "3-3" o "2-2"
}

export interface CreateSeatHoldRequest {
  seatId: number;
  passengerCount: number;
  cabinClass: string; // Enviamos la clase (Economy, Business, etc.)
}

export interface SeatHoldResponse {
  holdUid: string;     // El token único para identificar el bloqueo
  flightId: number;
  seatsHeld: number;
  totalPrice: number;
  expiresAt: string;   // Fecha de expiración del bloqueo temporal
}