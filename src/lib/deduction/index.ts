import { AiError, getAiConfig, requestPrompt } from "../analysis/ai";
import { inferAnswers, inferPurpose, inferRole } from "../analysis/fallback";
import { extractJson } from "../analysis/normalize";
import { buildDeductionPrompt, DEDUCTION_SYSTEM_PROMPT } from "./prompt";
import type { DeductionInput, DeducedModule, DeductionResult } from "./types";
import type {
  DataAction,
  DecisionSignificance,
  DeviceClass,
  HarmLevel,
  ModuleAnswers,
  ModulePurpose,
  ModuleRole,
} from "../engine/types";

export * from "./types";
export { DEDUCTION_SYSTEM_PROMPT, buildDeductionPrompt };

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

function uniqueStrings(value: unknown, max = 8): string[] {
  return [...new Set(array(value).map((item) => str(item)).filter(Boolean))].slice(0, max);
}

function productContext(input: DeductionInput): string {
  return [
    input.product.name,
    input.product.description,
    input.product.intendedPurpose,
    ...input.product.claims.map((claim) => claim.text),
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function nameKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Propose des réponses à partir du nom et de la description des modules,
 * sans modèle : c'est la lecture de secours, prudente et traçable.
 */
export function deduceDeterministically(input: DeductionInput): DeductionResult {
  const productText = productContext(input);
  const purposes = input.modules.map((module) =>
    inferPurpose(module.name, module.description, productText),
  );
  const hasMedicalModule = purposes.some((purpose) => purpose !== "none");

  const modules: DeducedModule[] = input.modules.map((module, index) => {
    const purpose = purposes[index];
    const role = inferRole(purpose, module.name, module.description, hasMedicalModule);
    const answers = inferAnswers(module.name, module.description, productText, role, purpose);
    return {
      moduleId: module.id,
      answers,
      evidence: answers.evidence || module.description.slice(0, 380),
      uncertainties: answers.uncertainties ?? [],
    };
  });

  return {
    modules,
    mode: "fallback",
    provider: "fallback",
    model: "déterministe",
    confidence: "low",
    notes: [
      "Lecture déterministe du nom et de la description des modules, sans appel à un modèle.",
      "Les propositions restent à vérifier : le moteur applique ensuite la MDCG 2019-11 et la règle 11.",
    ],
  };
}

function normaliseAnswers(raw: unknown, base: Partial<ModuleAnswers>): Partial<ModuleAnswers> {
  const source = record(record(raw).answers ?? raw);
  return {
    role: oneOf(source.role, ROLES, base.role ?? "independent"),
    purpose: oneOf(source.purpose, PURPOSES, base.purpose ?? "none"),
    purposeStatement:
      str(source.purposeStatement) || base.purposeStatement || "",
    dataAction: oneOf(source.dataAction, ACTIONS, base.dataAction ?? "storage"),
    significance: oneOf(source.significance, SIGNIFICANCE, base.significance ?? "none"),
    harm: oneOf(source.harm, HARM, base.harm ?? "none"),
    monitors: bool(source.monitors, base.monitors ?? false),
    vital: bool(source.vital, base.vital ?? false),
    immediateDanger: bool(source.immediateDanger, base.immediateDanger ?? false),
    drivenDeviceClass: oneOf(
      source.drivenDeviceClass,
      CLASSES,
      (base.drivenDeviceClass as DeviceClass | "unknown" | undefined) ?? "unknown",
    ),
    closedLoop: bool(source.closedLoop, base.closedLoop ?? false),
    contraception: bool(source.contraception, base.contraception ?? false),
    necessaryForMedical: bool(source.necessaryForMedical, base.necessaryForMedical ?? false),
    interfaces: str(source.interfaces) || base.interfaces || "",
    aiUsed: bool(source.aiUsed, base.aiUsed ?? false),
  };
}

function mergeAiResult(
  raw: unknown,
  input: DeductionInput,
  base: DeductionResult,
): Omit<DeductionResult, "mode" | "provider" | "model"> {
  const root = record(raw);
  const byId = new Map(input.modules.map((module) => [module.id.toLowerCase(), module]));
  const byName = new Map(input.modules.map((module) => [nameKey(module.name), module]));
  const modules: DeducedModule[] = [];

  // Le modèle cite parfois un identifiant technique : on le remplace par le nom
  // lisible du module avant de l'afficher dans le dossier.
  const humanise = (value: string): string => {
    let text = value;
    for (const module of input.modules) {
      if (text.includes(module.id)) text = text.split(module.id).join(`« ${module.name} »`);
    }
    return text;
  };

  for (const entry of array(root.modules)) {
    const item = record(entry);
    const idText = str(item.moduleId ?? item.id);
    const module =
      byId.get(idText.toLowerCase()) ?? byName.get(nameKey(str(item.name))) ?? null;
    if (!module) continue;
    if (modules.some((already) => already.moduleId === module.id)) continue;

    const baseModule = base.modules.find((candidate) => candidate.moduleId === module.id);
    modules.push({
      moduleId: module.id,
      answers: normaliseAnswers(item, baseModule?.answers ?? {}),
      evidence:
        str(item.evidence).slice(0, 400) ||
        baseModule?.evidence ||
        module.description.slice(0, 380),
      uncertainties: uniqueStrings(item.uncertainties, 8).map(humanise),
    });
  }

  for (const fallbackModule of base.modules) {
    if (!modules.some((module) => module.moduleId === fallbackModule.moduleId)) {
      modules.push(fallbackModule);
    }
  }

  return {
    modules,
    confidence: oneOf(root.confidence, ["high", "medium", "low"], "medium"),
    notes: uniqueStrings(root.notes, 8).map(humanise),
  };
}

/**
 * Propose les réponses manquantes d'un dossier. Le modèle ne fait qu'extraire
 * des faits et des extraits ; la qualification et la classe sont calculées
 * ensuite par le moteur, jamais par le modèle.
 */
export async function deduceModuleAnswers(input: DeductionInput): Promise<DeductionResult> {
  const base = deduceDeterministically(input);
  const config = await getAiConfig();

  if (!config) {
    return {
      ...base,
      warning:
        "Aucune clé d'analyse IA n'est disponible : les réponses proposées viennent de la lecture déterministe. Vérifiez chaque extrait.",
    };
  }

  try {
    const raw = await requestPrompt(
      config,
      DEDUCTION_SYSTEM_PROMPT,
      buildDeductionPrompt(input),
    );
    const merged = mergeAiResult(extractJson(raw), input, base);
    return {
      ...merged,
      mode: "ai",
      provider: config.provider,
      model: config.model,
    };
  } catch (error) {
    const status = error instanceof AiError && error.status > 0 ? ` (${error.status})` : "";
    const detail = error instanceof AiError && error.detail ? ` — ${error.detail}` : "";
    return {
      ...base,
      warning: `Le service IA (${config.model}) n'a pas répondu${status}${detail} : les réponses proposées viennent de la lecture déterministe. Vérifiez chaque extrait.`,
    };
  }
}
