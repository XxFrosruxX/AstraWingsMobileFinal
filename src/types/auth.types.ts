// Wrapper genérico de tu backend
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: string[];
  timestamp: string;
  total?: number;
}

export interface UserDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface LoginRequest {
  email: string; 
  password: string;
}

export interface LoginResponse {
  userId: number;
  email: string;
  fullName: string;
  role: string;
  accessToken: string;  // ⚠️ OJO: Tu backend lo llama accessToken
  refreshToken: string;
  expiresAt: string;
}

// (Opcional) Si vas a hacer registro pronto
export interface RegisterRequest {
  firstName: string;      // Nombre
  lastName: string;       // Apellido
  documentType: string;   // Tipo Doc.
  documentNumber: string; // Número Documento
  phone: string;          // Teléfono
  birthDate: string;      // Fecha Nacimiento (enviaremos string ISO)
  email: string;          // Email
  password: string;       // Contraseña
}