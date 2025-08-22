import { Employee } from "../employee";
import { Sale } from "./sale";
import { SaleLocation } from "./sale-location";
import { Shift } from "./shift";

export interface EmployeeShift {
  id: number;
  employeeId: number;
  state: "A"|"C",
  shiftId: number;
  locationId: number;
  
  startDescription: string;
  startTime: string; // formato YYYY/MM/DD HH:mm:ss

  endDescription?: string;
  endTime?: string;  // formato YYYY/MM/DD HH:mm:ss
  
  shift?: Shift;
  total?: number;
  subtotal?: number;
  employee?: Employee;
  location?: SaleLocation;

  // Ventas durante la venta
  sales?: Sale[];
}