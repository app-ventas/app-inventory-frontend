import { LegalCase } from "./legal-case";
import { Step } from "./step";

export interface ProcessStepHistory {
    id: number;                         // Identificador único del registro
    legalCaseId: number;                // ID del caso legal relacionado
    stepId: number;                     // ID del paso ejecutado
    executedAt: string;                 // Fecha y hora de ejecución (formato ISO string)
    executedBy: string;                 // Usuario que ejecutó el paso
    result: string;                     // Resultado de la ejecución (Aprobado, Rechazado, Pendiente, etc.)
    comments?: string;                  // Comentarios adicionales (opcional)
    legalCase?: LegalCase;              // Referencia al caso legal
    step?: Step;                        // Referencia al paso ejecutado
}
