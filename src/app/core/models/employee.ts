import { EmployeeShift } from "./sales/employee-shift";
import { UserAuth } from "./user-auth";
import { UserRole } from "./user-role";

export interface Employee {
  id: number;
  userId: number;
  name: string;
  user: UserAuth;
  userRoleId: number;
  userRol : UserRole;
  defaultLocationId?: number;

  // History of shifts the employee has worked
  workedShifts?: EmployeeShift[];
}