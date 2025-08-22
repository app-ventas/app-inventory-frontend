import { Employee } from "./employee";
import { OrgAuth } from "./org-auth";
import { EmployeeShift } from "./sales/employee-shift";

export interface UserAuth {
  id: number; 
  email: string;
  name: string;
  orgId: number;
  orgAuth: OrgAuth;
  token: string;
  profileImage?: string;
  profileColor?: {
    color: string;
    background: string;
  };

  employee?: Employee;
  activeEmployeeShift?: EmployeeShift;
}
