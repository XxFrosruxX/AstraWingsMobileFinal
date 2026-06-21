// src/types/reservation.types.ts
export interface ReservationHistory {
  reservationId: number;
  reservationCode: string;
  status: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  origin: string;
  destination: string;
  travelDate: string;
  flightNumber: string;
  passengersCount: number;
  passengers: PassengerHistory[];
}

export interface PassengerHistory {
  firstName: string;
  lastName: string;
  documentNumber: string;
  seatNumber: string;
}