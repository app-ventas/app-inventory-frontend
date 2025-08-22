export interface Validation {
    id: number;
    rule: string; // e.g., "$client['state']"
    redirect: { 
      result: string; // "A", "B", etc.
      nextStep: number | Validation; // Recursive reference
    }[];
  }