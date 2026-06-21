import { PassengerDto, ApiCreateReservationRequest } from '../types/booking.types';
import { BookingState } from '../context/BookingContext';

export const mapBookingToApiRequest = (
  state: BookingState, 
  passengers: PassengerDto[], 
  contactEmail: string,
  userId: number // 👈 1. AÑADIMOS EL PARÁMETRO AQUÍ
): ApiCreateReservationRequest => {
  
  if (!state.selectedOutboundFlight) {
    throw new Error("Datos incompletos de vuelo.");
  }

  // Cálculos
  const precioBaseVuelo = state.selectedOutboundFlight.priceEconomy || 0;
  const asientosMemoria = state.selectedSeatsOutbound || [];
  let sumaTotal = 0;

  // Lista Híbrida de Pasajeros
  const listaPasajerosHibrida = passengers.map((p, index) => {
    const tipoDoc = p.documentType === 'NationalId' ? 'DNI' : 'Passport';
    const genero = p.gender === 'Female' ? 'Female' : 'Male';
    const titulo = p.title || "Mr";
    const birthDateISO = p.dateOfBirth ? new Date(p.dateOfBirth).toISOString() : new Date().toISOString();
    const expiryISO = p.documentExpiryDate ? new Date(p.documentExpiryDate).toISOString() : new Date().toISOString();

    const asientoAsignado = asientosMemoria[index];
    const modificador = asientoAsignado ? asientoAsignado.priceModifier : 1;
    const numeroAsiento = asientoAsignado ? asientoAsignado.seatNumber : "Any"; 
    
    const precioFinalPasajero = precioBaseVuelo * modificador;
    sumaTotal += precioFinalPasajero;

    return {
      // INGLÉS (Angular)
      title: titulo,
      firstName: p.firstName,
      middleName: p.middleName || "",
      lastName: p.lastName,
      birthDate: birthDateISO,
      gender: genero,
      nationality: p.nationality || "Ecuador",
      documentType: tipoDoc,
      documentNumber: p.documentNumber,
      documentCountry: p.nationality || "Ecuador",
      documentExpiry: expiryISO,
      mealPreference: "Standard",
      specialNeeds: "None",
      SeatPreference: numeroAsiento, 
      PassengerType: "Adult",        
      Price: precioFinalPasajero,

      // ESPAÑOL (Backend Legacy)
      titulo: titulo,
      nombre: p.firstName,
      segundoNombre: p.middleName || "",
      apellido: p.lastName,
      fechaNacimiento: birthDateISO,
      genero: genero,
      nacionalidad: p.nationality || "Ecuador",
      tipoIdentificacion: tipoDoc,
      identificacion: p.documentNumber,
      paisDocumento: p.nationality || "Ecuador",
      expiracionDocumento: expiryISO,
      preferenciaComida: "Standard",
      necesidadesEspeciales: "None",
      preferenciaAsiento: numeroAsiento,
      tipoPasajero: "Adult",
      precio: precioFinalPasajero
    };
  });

  return {
    // Cabecera Inglés
    flightId: Number(state.selectedOutboundFlight.id),
    holdId: state.holdUid || "",
    contactEmail: contactEmail,
    userId: userId, // 👈 2. USAMOS EL ID REAL AQUÍ (Antes era 0)
    TotalAmount: sumaTotal, 
    
    // Cabecera Español
    Correo: contactEmail,
    idVuelo: String(state.selectedOutboundFlight.id),
    idHold: state.holdUid || "",
    precioTotal: sumaTotal,
    usuarioId: userId, // 👈 3. AÑADIDO POR SEGURIDAD (Si el backend lee español)

    // ✅ DOBLE LISTA: Esto asegura que los pasajeros se guarden en la BD
    passengers: listaPasajerosHibrida, 
    pasajeros: listaPasajerosHibrida   
  };
};