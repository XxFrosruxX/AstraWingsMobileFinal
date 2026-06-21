// src/types/flight.types.ts

// --- AEROPUERTOS ---
export interface AirportDto {
  id: number;
  iataCode: string; // OJO: Antes usábamos 'code', ahora es 'iataCode'
  name: string;
  city: string;
  country: string;
  timezone: string;
  isInternational: boolean;
  imageUri?: string;
}

// --- VUELOS (Para el futuro listado de resultados) ---
export interface FlightDto {
  id: number;
  flightNumber: string;
  origin: AirportDto;
  destination: AirportDto;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  duration: string;       // Ej: "2h 0m"
  priceEconomy: number;   // $ 165.00
  priceBusiness: number;  // $ 247.50
  availableSeatsEconomy: number;
  availableSeatsBusiness: number;
  baggageAllowanceKg: number;
  mealIncluded: boolean;
  status: string;
  gate: string;
  aircraftModel?: string;
}

// --- RUTAS POPULARES (Para el Carousel del Home) ---
export interface PopularRouteDto {
  routeId: number;
  originCity: string;
  originCode: string;
  destinationCity: string;
  destinationCode: string;
  minPrice: number;       // Antes usábamos 'price'
  imageUri: string;       // Antes usábamos 'imageUrl'
  isTrending: boolean;    // Antes usábamos 'tag'
}

// --- BÚSQUEDA ---
export interface LogSearchDto {
  userId?: number;
  originCity: string;
  destinationCity: string;
  departureDate: string;
  returnDate?: string;
}

// --- ADMIN / ANALYTICS ---
export interface SearchAnalyticsDto {
  date: string;
  searchCount: number;
  conversionRate: number;
}

export interface SearchHistoryDto {
  historyId: number;
  userId?: number;
  originCity: string;
  destinationCity: string;
  searchDate: string;
  departureDate: string;
}

export interface FlightFilterDto {
  origin?: string;
  destination?: string;
  maxPrice?: number;
  departureDate?: string;
  page: number;
  limit: number;
}

