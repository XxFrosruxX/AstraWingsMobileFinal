import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';

export interface PromotionDto {
  id: number;
  uid: string;
  code: string;
  name: string;
  description: string;
  categoryName: string;
  discountType: 'Percentage' | 'FixedAmount';
  discountValue: number;
  maxDiscount: number;
  minPurchase: number;
  validUntil: string;
  status: string;
}

const API_URL = API_CONFIG.services.promotions || 'https://apipromotiona.runasp.net/api/v1';

export const promotionService = {
  getAllPromotions: async (): Promise<PromotionDto[]> => {
    try {
      const response = await apiClient.get(`${API_URL}/Promotions`);
      if (Array.isArray(response.data)) {
         return response.data as PromotionDto[];
      } else if (response.data && Array.isArray(response.data.data)) {
         return response.data.data as PromotionDto[];
      } else if (response.data && Array.isArray(response.data.Data)) {
         return response.data.Data as PromotionDto[];
      }
      return [];
    } catch (error) {
      console.error("Error fetching promotions", error);
      return [];
    }
  }
};
