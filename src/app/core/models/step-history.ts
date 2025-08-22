import { LegalCase } from "./legal-case";

export interface StepHistory {
  id: number;
  legalCaseId: number;
  legalCase?: LegalCase;
  stepId: number;
  createDate?: string; // Puede ser opcional porque tiene un valor por defecto en la BD
  updateDate?: string; 
  executedBy: string;
  iteration: number;
  result: string;
  state: string;
  comments?: string;
}
