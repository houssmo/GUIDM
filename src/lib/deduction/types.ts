import type { ModuleAnswers } from "@/lib/engine/types";
import type { AnalysisProvider } from "@/lib/analysis/types";

export interface DeductionClaim {
  text: string;
  medicalClaim: boolean;
}

export interface DeductionProduct {
  name: string;
  description: string;
  intendedPurpose: string;
  claims: DeductionClaim[];
}

export interface DeductionModuleInput {
  id: string;
  name: string;
  description: string;
}

export interface DeductionInput {
  product: DeductionProduct;
  modules: DeductionModuleInput[];
}

export interface DeducedModule {
  moduleId: string;
  answers: Partial<ModuleAnswers>;
  evidence: string;
  uncertainties: string[];
}

export type DeductionMode = "ai" | "fallback";

export interface DeductionResult {
  modules: DeducedModule[];
  mode: DeductionMode;
  provider: AnalysisProvider;
  model: string;
  confidence: "high" | "medium" | "low";
  notes: string[];
  warning?: string;
}
