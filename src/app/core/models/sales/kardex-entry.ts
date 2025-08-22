import { Provider } from "@angular/core";
import { Product } from "./product";
import { ProductSlot } from "./product-slot";

export interface KardexEntry {
  id: number;
  productId: number;
  kardexMovementId: number;
  kardexMovement? : KardexMovement;
  product?: Product;
  productSlot?: ProductSlot | null;
  productSlotId: number | null;
  movementDate: string; // YYYY/MM/DD HH24:MI:SS
  movementType: string;
  previusQuantity?: string | null;
  quantity: number;
  balance: number;
  unitPrice?: number | null;
  totalPrice?: number | null;
  promPrice?: number | null;
}

export interface KardexMovement {
  id: number;
  movementDate: string; // YYYY-MM-DD HH:mm:ss
  movementType: string;
  totalQuantity: number;
  totalPrice?: number | null;
  providerId?: number;
  provider?: Provider;
  comment?: string | null;
  createdBy: number;
  kardexEntries: KardexEntry[];
}