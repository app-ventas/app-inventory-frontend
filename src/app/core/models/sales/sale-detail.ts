import { Process } from "../process";
import { Category } from "./category";
import { Product } from "./product";
import { Sale } from "./sale";

export interface SaleDetail {
  id: number;
  type: 'product' | 'service' | 'category';
  name?: string;
  offerCode?: string;
  productId?: number;
  serviceId?: number;
  categoryId?: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product?: Product;
  service?: Process;
  category?: Category;
  sale?: Sale;
  saleId: number;
}
