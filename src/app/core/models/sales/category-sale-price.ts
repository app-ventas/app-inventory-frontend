export interface CategorySalePrice {
  id: number;
  categoryId: number;
  startDate: Date;
  endDate?: Date;
  saleCost: number;
}