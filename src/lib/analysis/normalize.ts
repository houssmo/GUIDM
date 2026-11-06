import type {
  AnalysisConfidence,
  AnalysisDraft,
  AnalysisModule,
  AnalysisProduct,
  DraftClaim,
  ClaimSourceType,
} from "./types";
import type {
  DataAction,
  DecisionSignificance,
  DeviceClass,
  HarmLevel,
  ModuleAnswers,
  ModulePurpose,
  ModuleRole,
} from "@/lib/engine/types";

const ROLES: ModuleRole[] = ["independent", "driving", "accessory", "enabling", "non_medical"];
const PURPOSES: ModulePurpose[] = [
  "diagnosis",
  "therapy",
  "monitoring",
  "prevention",
  "alleviation",
  "other_medical",
  "none",
];
const ACTIONS: DataAction[] = [
  "storage",
  "search",
  "communication",
  "compression",
  "analysis",
  "interpretation",
  "recommendation",
];
const SIGNIFICANCE: DecisionSignificance[] = ["none", "informs", "drives", "determines"];
const HARM: HarmLevel[] = ["none", "minor", "serious", "surgical", "irreversible", "death"];
const CLASSES: Array<DeviceClass | "unknown"> = ["I", "IIa", "IIb", "III", "unknown"];
const CONSISTENCY: AnalysisProduct["claimsConsistency"][] = [
  "consistent",
  "partial",
  "inconsistent",
  "unknown",
];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  const text = str(value);
  return (allowed as readonly string[]).includes(text) ? (text as T) : fallback;
}

function uniqueStrings(value: unknown, max = 10): string[] {
  return [...new Set(array(value).map((item) => str(item)).filter(Boolean))].slice(0, max);
}

/** Extrait le premier objet JSON, même si le modèle a entouré sa réponse de markdown. */
export function extractJson(raw: string): unknown {
  const cleaned = raw
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("Réponse du modèle sans objet JSON.");
    return JSON.parse(cleaned.slice(start, end + 1)) as unknown;
  }
}

export function inferMedicalClaim(text: string): boolean {
  const nonMedical =
    /bien-être|forme et bien-être|ne remplace pas un avis médical|observance|rappel|pilulier|logistique|facturation|organisation/i;
  const medical =
    /diagnostic|dépistage|détect|surveill|traitement|thérapeut|prescription|posologie|\bdose\b|INR|maladie|fibrillation|AVC|nodule|arythmie|rythme irrégulier|cœur|cardiaque|patient|médical/i;
  return medical.test(text) && !nonMedical.test(text);
}

function normaliseClaim(raw: unknown): DraftClaim | null {
  const item = record(raw);
  const text = str(item.text ?? item.formulation ?? item.claim);
  if (text.length < 3) return null;

  const source = str(item.sourceType ?? item.support ?? item.source).toLowerCase();
  let sourceType: ClaimSourceType = "other";
  if (/site|web|internet/.test(source)) sourceType = "website";
  else if (/boutique|store|app_store|application/.test(source)) sourceType = "app_store";
  else if (/notice|manuel/.test(source)) sourceType = "notice";
  else if (/plaquette|brochure|flyer/.test(source)) sourceType = "brochure";

  return {
    sourceType,
    sourceRef: str(item.sourceRef ?? item.reference ?? item.support),
    text,
    medicalClaim: bool(item.medicalClaim, inferMedicalClaim(text)),
  };
}

function normaliseProduct(raw: unknown): AnalysisProduct {
  const item = record(raw);
  const claims = array(item.claims ?? item.revendications)
    .map(normaliseClaim)
    .filter((claim): claim is DraftClaim => Boolean(claim))
    .slice(0, 20);
  const name = str(item.name ?? item.nom ?? item.produit) || "Produit analysé";
  const description = str(item.description);
  const intendedPurpose =
    str(item.intendedPurpose ?? item.destination ?? item.finalite) ||
    claims[0]?.text ||
    description ||
    "Destination non précisée dans la fiche.";

  return {
    name,
    manufacturer: str(item.manufacturer ?? item.fabricant ?? item.editeur),
    version: str(item.version),
    description,
    intendedPurpose,
    isIvd: bool(item.isIvd ?? item.ivd),
    measuringFunction: bool(item.measuringFunction ?? item.fonction_mesure),
    sterile: bool(item.sterile),
    claimsConsistency: oneOf(item.claimsConsistency ?? item.coherence, CONSISTENCY, "unknown"),
    claims,
  };
}

function normaliseModule(raw: unknown, index: number): AnalysisModule {
  const item = record(raw);
  const answersRaw = record(item.answers ?? item.reponses ?? item);
  const name = str(item.name ?? item.nom ?? item.module) || `Module ${index + 1}`;
  const description = str(item.description ?? item.fonction);
  const purpose = oneOf(answersRaw.purpose ?? answersRaw.finalite, PURPOSES, "none");
  const uncertainties = uniqueStrings(
    answersRaw.uncertainties ?? answersRaw.incertitudes ?? answersRaw.a_verifier,
    8,
  );

  let role = oneOf(answersRaw.role ?? answersRaw.role_reglementaire, ROLES, purpose === "none" ? "non_medical" : "independent");

  // Une réponse contradictoire ne doit pas faire disparaître un module médical.
  if ((role === "enabling" || role === "non_medical") && purpose !== "none") {
    role = "independent";
    uncertainties.push(
      "Le rôle indiqué était incompatible avec la finalité médicale : le module a été traité comme autonome.",
    );
  }
  if (role === "independent" && purpose === "none") {
    role = "non_medical";
  }

  const dataAction = oneOf(
    answersRaw.dataAction ?? answersRaw.action,
    ACTIONS,
    role === "non_medical" || role === "enabling" ? "storage" : "analysis",
  );
  const significance =
    purpose === "none"
      ? "none"
      : oneOf(answersRaw.significance ?? answersRaw.importance, SIGNIFICANCE, "informs");
  const harm =
    purpose === "none" ? "none" : oneOf(answersRaw.harm ?? answersRaw.gravite, HARM, "none");
  const monitors = bool(answersRaw.monitors, purpose === "monitoring");

  const answers: ModuleAnswers = {
    role,
    purpose,
    purposeStatement:
      str(answersRaw.purposeStatement ?? answersRaw.destination) ||
      description ||
      (purpose === "none" ? "Fonction non médicale." : "Finalité médicale à préciser."),
    dataAction,
    significance,
    harm,
    monitors,
    vital: bool(answersRaw.vital),
    immediateDanger: bool(answersRaw.immediateDanger ?? answersRaw.danger_immediat),
    drivenDeviceClass:
      role === "driving"
        ? oneOf(answersRaw.drivenDeviceClass ?? answersRaw.classe_pilotee, CLASSES, "unknown")
        : "unknown",
    closedLoop: bool(answersRaw.closedLoop ?? answersRaw.boucle_fermee),
    contraception: bool(answersRaw.contraception),
    necessaryForMedical: role === "enabling" ? true : bool(answersRaw.necessaryForMedical),
    interfaces: str(answersRaw.interfaces),
    aiUsed: bool(answersRaw.aiUsed ?? answersRaw.ia),
    evidence: str(answersRaw.evidence ?? answersRaw.extrait ?? answersRaw.citation).slice(0, 400),
    uncertainties: uniqueStrings(uncertainties, 8),
  };

  return { name, description, answers };
}

/**
 * Valide et normalise la réponse du modèle (ou d'un extracteur déterministe).
 * Toute valeur inconnue est remplacée par une valeur sûre et signalée.
 */
export function normaliseAnalysis(raw: unknown): AnalysisDraft {
  const root = record(raw);
  const productRaw = record(root.product ?? root.produit);
  const modulesRaw = array(root.modules ?? root.module ?? root.modules_analyses);
  if (modulesRaw.length === 0) {
    throw new Error("Aucun module n'a été identifié dans la fiche.");
  }

  const product = normaliseProduct(productRaw);
  const modules = modulesRaw.slice(0, 20).map(normaliseModule);
  const questions = uniqueStrings(root.questions ?? root.questions_a_verifier, 10);
  const notes = uniqueStrings(root.notes ?? root.observations, 10);

  if (product.claims.length === 0) {
    questions.push("Aucune revendication n'a été retrouvée : vérifier les supports commerciaux.");
  }
  if (modules.some((module) => module.answers.purpose !== "none" && module.answers.harm === "none")) {
    questions.push(
      "La gravité d'une erreur n'est pas établie pour au moins un module médical : vérifier la grille MDCG.",
    );
  }
  if (modules.some((module) => module.answers.role === "driving" && module.answers.drivenDeviceClass === "unknown")) {
    questions.push("La classe du dispositif piloté n'est pas renseignée : la classification n'est pas complète.");
  }

  const confidence: AnalysisConfidence = oneOf(root.confidence, ["high", "medium", "low"], "medium");

  return {
    product,
    modules,
    questions: uniqueStrings(questions, 10),
    notes,
    confidence,
  };
}
