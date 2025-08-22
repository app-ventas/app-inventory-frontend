export interface ShiftPrice {
  id: number;
  shiftId: number;
  startDate: Date;
  endDate?: Date;
  cost: number;
}