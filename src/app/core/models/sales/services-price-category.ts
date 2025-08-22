import { Process } from "../process";
import { Category } from "./category";

export interface ServicesPriceCategory {
  serviceId: number;
  categoryId: number;
  unitPrice: number;

  process?: Process;
  category?: Category;
}