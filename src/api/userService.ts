import { apiClient } from './apiClient';
import { API_CONFIG } from '../config/apiConfig';
import { User } from '../types/user.types';
import { ApiResponse } from '../types/auth.types';

// URLs base
const USERS_URL = 'https://apiidentitya.runasp.net/api/v1/Users'; // Para GET, PUT, DELETE
const AUTH_URL = `${API_CONFIG.services.auth}`;   // Para Register (Crear)

export const userService = {
  // 1. LISTAR USUARIOS (GET /api/v1/Users)
  getAllUsers: async (): Promise<User[]> => {
    const response = await apiClient.get<ApiResponse<User[]>>(USERS_URL);
    // Tu backend devuelve la lista dentro de 'data'
    return response.data.data; 
  },

  // 2. CREAR USUARIO (POST /api/v1/Auth/register)
  // Usamos el endpoint de Auth porque el de Users no tiene POST de creación
  createUser: async (userData: any): Promise<void> => {
    // Aseguramos que la fecha sea string ISO si viene como objeto Date
    const payload = {
      ...userData,
      birthDate: new Date(userData.birthDate).toISOString()
    };
    await apiClient.post(`${AUTH_URL}/register`, payload);
  },

  // 3. ACTUALIZAR USUARIO (PUT /api/v1/Users/{id})
  updateUser: async (id: number, userData: any): Promise<void> => {
    await apiClient.put(`${USERS_URL}/${id}`, userData);
  },

  // 4. ELIMINAR USUARIO (DELETE /api/v1/Users/{id})
  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`${USERS_URL}/${id}`);
  },

  // 5. CAMBIAR CONTRASEÑA (POST /api/v1/Users/{id}/change-password)
  changePassword: async (id: number, newPassword: string): Promise<void> => {
    const payload = { newPassword: newPassword }; 
    // Nota: Verifica si tu backend pide "newPassword" o "password" en el body
    await apiClient.post(`${USERS_URL}/${id}/change-password`, payload);
  },

  // 6. OBTENER POR ID (GET /api/v1/Users/{id})
  getUserById: async (id: number): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>(`${USERS_URL}/${id}`);
    return response.data.data;
  }
};