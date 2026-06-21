// src/types/booking.types.ts

export interface PassengerDto {
  id?: string;
  title: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: Date | null;
  gender: string;
  nationality: string;
  documentType: string;
  documentNumber: string;
  documentExpiryDate: Date | null;
  isPrimary: boolean;
}

// ✅ INTERFAZ EXACTA DE ANGULAR (PassengerRequest)
export interface ApiPassengerRequest {
  title: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  
  birthDate: string; // Angular envía string (ISO)
  gender: string;
  nationality: string;
  
  documentType: string;
  documentNumber: string;
  documentCountry: string;
  documentExpiry: string; // Angular envía string (ISO)
  
  mealPreference?: string;
  specialNeeds?: string;

  // --- CAMPOS EXTRA NECESARIOS PARA LÓGICA DE NEGOCIO (Backend C#) ---
  // Aunque no estén en la interfaz básica de Angular, el backend los usa
  // para calcular precios y asignar asientos.
  SeatPreference: string; 
  PassengerType: string;  
  Price: number;          
}

// ✅ INTERFAZ EXACTA DE ANGULAR (CreateReservationRequest)
export interface ApiCreateReservationRequest {
  flightId: number;      
  holdId: string;        
  contactEmail: string;  
  userId?: number | null;
  TotalAmount?: number;
  Correo?: string;       
  idVuelo?: string;      
  idHold?: string;       
  precioTotal?: number;
  passengers: ApiPassengerRequest[];
  pasajeros?: ApiPassengerRequest[];
  usuarioId?: number;
}

export interface ReservationResponse {
  success: boolean;
  message: string;
  data?: any;
  reservationId?: number;
  reservationCode?: string;
  reservationUid?: string; 
  totalAmount?: number;    
}