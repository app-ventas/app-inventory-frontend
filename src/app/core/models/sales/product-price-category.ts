import { Category } from "./category";
import { Product } from "./product";

export interface ProductPriceCategory {
  productId: number;
  categoryId: number;
  unitPrice: number;

  product?: Product;
  category?: Category;
}