export interface SaleLocation {
  id: number;
  name: string;
  type: 'store' | 'warehouse';
  address?: string;
  city?: string;
  isActive?: boolean;
}
