import { paymentService } from "../api/paymentService";

export const API_CONFIG = {
  production: true, // Cambiamos a true ya que se está generando el APK de producción

  // Ya no usaremos 'gateway' como base, pero lo dejamos por si acaso con https
  gateway: 'https://apigatewaya.runasp.net/api/v1',

  // ✅ FUENTE DE LA VERDAD: Direcciones individuales
  services: {
    // Auth (Identity)
    auth: 'https://apiidentitya.runasp.net/api/v1/auth',
    
    // Vuelos y Reservas
    flights: 'https://apiflight.runasp.net/api/v1',
    reservations: 'https://apireservationa.runasp.net/api/v1',
    
    // Otros servicios
    promotions: 'https://apipromotiona.runasp.net/api/v1',
    search: 'https://apisearcha.runasp.net/api/v1',
    billing: 'https://apibillinga.runasp.net/api/v1',
    carta: 'https://apicarta.runasp.net/api/v1',
    paymentServices:'http://mibanca.runasp.net/api/Transacciones'
  }
};