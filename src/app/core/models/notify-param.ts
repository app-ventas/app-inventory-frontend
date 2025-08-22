import { DataFormParam } from "./data-form-param";

export interface NotifyParam {
    
    type: string; // "Email", "SMS", etc.sS
    cc: string;
    cco: string;
    message: string;
    status?: string; // "Sent", "Pending", etc.
    dataParams: DataFormParam[];
}
    