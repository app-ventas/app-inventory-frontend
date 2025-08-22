import { Client } from "../clients";
import { DeliveryInfo } from "../delivery-info";
import { Employee } from "../employee";
import { EmployeeShift } from "./employee-shift";
import { PaymentMethod } from "./payment-method";
import { SaleDetail } from "./sale-detail";

export interface Sale {
  id: number;
  employeeId: number;
  employeeShiftId: number;
  clientId?: number;
  date: string;  // formato YYYY/MM/DD HH:mm:ss
  subtotal: number;
  quantity: number;
  total: number;
  salesDetails: SaleDetail[];
  salePaymentMethods: SalePaymentMethod[];
  discountPercentage?: number;
  discountAmount?: number;
  discountComment?: string;
  employeeShift?: EmployeeShift;
  employee?: Employee;
  client?: Client;

  deliveryInfo?: DeliveryInfo;
}

export interface SalePaymentMethod {
  id: number;
  paymentMethodId: number;
  paymentMethod?: PaymentMethod;
  amount: number;
}
