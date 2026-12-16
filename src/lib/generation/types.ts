import type { AnalysisProvider } from "@/lib/analysis/types";

export interface ModuleProposal {
  name: string;
  description: string;
}

export interface ModuleProposalInput {
  name: string;
  description: string;
  intendedPurpose: string;
  claims: Array<{ text: string; medicalClaim: boolean }>;
}

export interface ModuleProposalResult {
  modules: ModuleProposal[];
  mode: "ai" | "fallback";
  provider: AnalysisProvider;
  model: string;
  warning?: string;
}
