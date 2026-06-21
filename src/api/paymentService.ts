import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';

// Cuenta de la Aerolínea
const AIRLINE_ACCOUNT = 192; 

export const paymentService = {
  
  // 1. TRANSFERENCIA BANCARIA
  processTransfer: async (originAccount: number, amount: number) => {
    try {
      const payload = {
        transaccion_id: 0,
        cuenta_origen: originAccount,
        cuenta_destino: AIRLINE_ACCOUNT,
        monto: amount,
        tipo_transaccion: "PAGO_RESERVA",
        fecha_transaccion: new Date().toISOString()
      };

      // Nota: paymentServices apunta a 'http://mibanca.runasp.net/api/Transacciones'
      const response = await apiClient.post(API_CONFIG.services.paymentServices, payload);
      
      // LOG PARA DEPURAR (Míralo en tu consola)
      console.log("🏦 Respuesta Banco RAW:", response.data);
      
      return response.data; 
    } catch (error: any) {
      console.error("Error Banco:", error.response?.data || error.message);
      // Si el error es de red pero el banco procesó, esto es delicado.
      // Por ahora asumimos que si falló aquí, no se cobró.
      throw new Error(error.response?.data?.mensaje || "Error procesando la transferencia.");
    }
  },

  // 2. VALIDAR PROMOCIÓN (Corregido según tu Swagger)
  validatePromo: async (code: string) => {
    try {
      // ⚠️ CORRECCIÓN: La imagen muestra que el endpoint es /api/v1/Promotions/code/{code}
      // Asegúrate que API_CONFIG.services.promotions sea 'https://apipromotiona.runasp.net/api/v1'
      const url = `${API_CONFIG.services.promotions}/Promotions/code/${code}`;
      
      const response = await apiClient.get(url);
      return response.data; // { id: 1, discountAmount: 10, ... }
    } catch (error: any) {
      // Si es 404, el código no existe.
      return null;
    }
  },

  // 3. CONFIRMAR PAGO
  confirmPayment: async (reservationId: number, transactionId: number) => {
    try {
      const url = `${API_CONFIG.services.reservations}/Reservations/ConfirmPayment`;
      const payload = {
        reservationId: reservationId,
        transactionId: transactionId
      };
      
      const response = await apiClient.post(url, payload);
      return response.data;
    } catch (error: any) {
      console.error("Error Confirmación:", error.response?.data);
      // No lanzamos error aquí para no asustar al usuario si el dinero ya se fue.
      // Simplemente retornamos null o un estado de advertencia.
      return { warning: true }; 
    }
  }
};