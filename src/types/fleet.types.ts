// src/types/fleet.types.ts

export interface RouteSummaryDto {
  origin: string;
  destination: string;
}

export interface AircraftDto {
  // Mapeo desde 'aircraft_id'
  id: number; 
  
  // Datos básicos
  model: string;                // 'model'
  manufacturer: string;         // 'manufacturer' (Nuevo)
  registrationNumber: string;   // 'registration_number'
  
  // Capacidad y Distribución
  totalCapacity: number;        // 'total_capacity'
  economySeats: number;         // 'economy_seats'
  premiumEconomySeats: number;  // 'premium_economy_seats'
  businessSeats: number;        // 'business_seats'
  firstClassSeats: number;      // 'first_class_seats'

  // Fechas y Estado
  yearManufactured: number;     // 'year_manufactured'
  lastMaintenance?: string;     // 'last_maintenance'
  nextMaintenance?: string;     // 'next_maintenance'
  status: string;               // 'status'

  // Imagen
  imageUri?: string;            // 'image_uri'

  // Opcional: Rutas frecuentes
  frequentRoutes?: RouteSummaryDto[]; 
}