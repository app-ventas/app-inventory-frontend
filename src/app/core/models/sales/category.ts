import { Process } from "../process";
import { CategorySalePrice } from "./category-sale-price";
import { Product } from "./product";

export interface Category {
  id: number;
  name: string;
  description?: string;

  // Optional offer code for promotions
  offerCode?: string;

  // Optional parent category for hierarchical structure
  parentCategoryId?: number;
  parentCategory?: Category;

  // Optional list of subcategories
  subcategories?: Category[];

  // List of price configurations for this category (by date)
  salePrice?: CategorySalePrice;

  // List of process configurations
  services?: Process[];

  // List of product configurations
  products?: Product[];
  
}