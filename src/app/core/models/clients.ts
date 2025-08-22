import { LegalCase } from "./legal-case";

export interface Client {
    id: number;
    name: string;
    identificationType?: string;
    identificationNumber?: string;
    comments?: string;
    email: string;
    phone?: string;
    address?: string;
    state: string;
    balance: number;
    legalCasesIds?: number[]
    legalCases?: LegalCase[]
  }