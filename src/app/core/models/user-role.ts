export interface UserRole {
  id: number;
  name: string;
  description?: string;
  createdAt?: string; // ISO format timestamp string
  state: 'A' | 'B'; // A = Activo, B = Inactivo
  orgId: number;
}
