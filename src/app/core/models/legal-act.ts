import { Step } from "./step";

export interface LegalAct {
    name: string;
    stepId?: number;
    step?: Step;
    comments?: string;
    startDate: string;
  }
