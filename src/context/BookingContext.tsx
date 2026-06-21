import React, { createContext, useContext, useState, ReactNode } from 'react';
// Asegúrate de que las rutas sean correctas según tu estructura de carpetas
import { FlightDto } from '../types/flight.types'; 
import {  SeatDto } from '../types/seat.types'; 
import {  PassengerDto } from '../types/booking.types';

// Tipos de datos para el flujo de reserva
export type TripType = 'oneWay' | 'roundTrip';

export interface PassengerCounts {
  adults: number;
  children: number;
  infants: number;
}

// ⚠️ ES VITAL QUE ESTA INTERFAZ ESTÉ EXPORTADA
export interface BookingState { 
  selectedOutboundFlight: FlightDto | null;
  selectedInboundFlight: FlightDto | null;
  tripType: TripType;
  passengers: PassengerCounts;
  returnDate: Date | null;
  
  // === ASIENTOS Y RESERVA ===
  selectedSeatsOutbound: SeatDto[];
  selectedSeatsInbound: SeatDto[];
  holdUid: string | null;      // ID Temporal de bloqueo (Vital para el Backend)
  reservationId: string | null; // ID Final de la reserva

  // === DETALLE DE PASAJEROS ===
  contactInfo: { email: string; phone: string };
  passengersDetails: PassengerDto[];
}

interface BookingContextType {
  bookingState: BookingState;
  
  setOutboundFlight: (flight: FlightDto) => void;
  setInboundFlight: (flight: FlightDto) => void;
  setPassengers: (counts: PassengerCounts) => void;
  setTripType: (type: TripType, returnDate?: Date | null) => void;
  
  // Actualizado para aceptar null explícito en inbound
  setSeats: (outbound: SeatDto[], inbound?: SeatDto[] | null) => void;
  
  setHoldUid: (uid: string | null) => void;
  setReservationId: (id: string | null) => void;
  
  setContactInfo: (email: string, phone: string) => void;
  setPassengersDetails: (details: PassengerDto[]) => void;

  resetBooking: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<BookingState>({
    selectedOutboundFlight: null,
    selectedInboundFlight: null,
    tripType: 'oneWay',
    passengers: { adults: 1, children: 0, infants: 0 },
    returnDate: null,
    
    selectedSeatsOutbound: [],
    selectedSeatsInbound: [],
    holdUid: null,
    reservationId: null,
    
    contactInfo: { email: '', phone: '' },
    passengersDetails: [],
  });

  const setOutboundFlight = (flight: FlightDto) => {
    setState(prev => ({ 
      ...prev, 
      selectedOutboundFlight: flight,
      selectedSeatsOutbound: [], // Resetear asientos si cambia el vuelo
      holdUid: null              // Resetear hold si cambia el vuelo
    }));
  };

  const setInboundFlight = (flight: FlightDto) => {
    setState(prev => ({ 
      ...prev, 
      selectedInboundFlight: flight,
      selectedSeatsInbound: [],
      holdUid: null
    }));
  };

  const setPassengers = (counts: PassengerCounts) => {
    setState(prev => ({ ...prev, passengers: counts }));
  };

  const setTripType = (type: TripType, returnDate: Date | null = null) => {
    setState(prev => ({ ...prev, tripType: type, returnDate }));
  };

  // ✅ CORREGIDO: Manejo robusto de array vacío o null
  const setSeats = (outbound: SeatDto[], inbound: SeatDto[] | null = []) => {
    setState(prev => ({ 
      ...prev, 
      selectedSeatsOutbound: outbound, 
      selectedSeatsInbound: inbound || [] // Aseguramos que siempre sea array
    }));
  };

  // ✅ CRÍTICO: Esta función es la que guarda el token del mapa de asientos
  const setHoldUid = (uid: string | null) => {
    console.log("💾 Contexto: Guardando Hold UID:", uid);
    setState(prev => ({ ...prev, holdUid: uid }));
  };

  const setReservationId = (id: string | null) => {
    setState(prev => ({ ...prev, reservationId: id }));
  };

  const setContactInfo = (email: string, phone: string) => {
    setState(prev => ({ ...prev, contactInfo: { email, phone } }));
  };

  const setPassengersDetails = (details: PassengerDto[]) => {
    setState(prev => ({ ...prev, passengersDetails: details }));
  };

  const resetBooking = () => {
    setState({
      selectedOutboundFlight: null,
      selectedInboundFlight: null,
      tripType: 'oneWay',
      passengers: { adults: 1, children: 0, infants: 0 },
      returnDate: null,
      selectedSeatsOutbound: [],
      selectedSeatsInbound: [],
      holdUid: null,
      reservationId: null,
      contactInfo: { email: '', phone: '' },
      passengersDetails: [],
    });
  };

  return (
    <BookingContext.Provider value={{ 
      bookingState: state, 
      setOutboundFlight, 
      setInboundFlight,
      setPassengers, 
      setTripType,
      setSeats,
      setHoldUid,
      setReservationId,
      setContactInfo, 
      setPassengersDetails,
      resetBooking
    }}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) throw new Error('useBooking debe usarse dentro de BookingProvider');
  return context;
};