import { NgbDateStruct } from "@ng-bootstrap/ng-bootstrap";
import { Product } from "./product";
import { SaleLocation } from "./sale-location";

export interface ProductSlot {
  id: number;
  productId: number;
  product?: Product;
  initialQuantity?: number;
  stock: number;
  priority?: number | null;
  minStock?: number;
  locationId?: number | null;
  location?: SaleLocation;
  expirationDate?: string | NgbDateStruct | null; // formato ISO 'YYYY-MM-DD'
}
