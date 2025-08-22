import { ProductSlot } from "./product-slot";
import { ProductPriceCategory } from "./product-price-category";

export interface Product {
  id: number;
  name: string;
  offerCode?: string;
  description?: string;

  // Categories this product is linked to
  priceCategories?: ProductPriceCategory[]; 
  productSlots?: ProductSlot[]; 
}