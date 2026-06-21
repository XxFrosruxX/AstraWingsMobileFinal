export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: 'Admin' | 'Customer';
  documentType: string;
  documentNumber: string;
  status: 'Active' | 'Inactive';
  birthDate?: string;
}

export type UserStackParamList = {
  // ⚠️ ANTES DECÍA: UsersList: undefined;
  // ✅ AHORA DEBE DECIR:
  UsersListScreen: undefined; 
  UserFormScreen: { userId?: number };
  ChangePasswordScreen: { userId: number; email: string };
};