import { Client } from "./clients";
import { Process } from "./process";
import { ProcessType } from "./process-type";

export interface LegalCase {
    id: number;
    legalCaseCode: string;
    clientId: number;
    client?: Client;
    remark: string;
    processTypeId: number;
    processType?: ProcessType;
    processId: number;
    process?: Process;
    lastComment: string;
    comments?: string;
    startDate?: string;
    daysLate?:string;
    state:string;
  }