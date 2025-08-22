import { ShiftPrice } from "./shift-price";

export interface Shift {
  id: number;
  name: string;
  description?: string;
  startHour: string; // formato HH:mm:ss
  endHour: string;   // formato HH:mm:ss
  daysOfWeek: string; // Ej: 'Mon,Tue,Wed'
  isWeekend: boolean;
  isActive: boolean;

  shiftPrices?: ShiftPrice[];
}
