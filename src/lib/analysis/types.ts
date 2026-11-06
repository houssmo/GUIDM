import type { ModuleAnswers, ProductInput } from "@/lib/engine/types";

export type AnalysisMode = "ai" | "fallback";
export type AnalysisProvider = "anthropic" | "openai" | "fallback";
export type AnalysisConfidence = "high" | "medium" | "low";

export type ClaimSourceType = ProductInput["claims"][number]["sourceType"];

export interface DraftClaim {
  sourceType: ClaimSourceType;
  sourceRef: string;
  text: string;
  medicalClaim: boolean;
}

export interface AnalysisProduct {
  name: string;
  manufacturer: string;
  version: string;
  description: string;
  intendedPurpose: string;
  isIvd: boolean;
  measuringFunction: boolean;
  sterile: boolean;
  claimsConsistency: ProductInput["claimsConsistency"];
  claims: DraftClaim[];
}

export interface AnalysisModule {
  name: string;
  description: string;
  answers: ModuleAnswers;
}

export interface AnalysisDraft {
  product: AnalysisProduct;
  modules: AnalysisModule[];
  questions: string[];
  notes: string[];
  confidence: AnalysisConfidence;
}

export interface AnalysisResult extends AnalysisDraft {
  mode: AnalysisMode;
  provider: AnalysisProvider;
  model: string;
  warning?: string;
}

export interface AiConfig {
  provider: Exclude<AnalysisProvider, "fallback">;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export const MAX_FICHE_CHARS = 30_000;
