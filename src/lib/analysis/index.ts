import { AiError, getAiConfig, getAiStatus, requestAnalysis } from "./ai";
import { extractFicheDeterministically } from "./fallback";
import { extractJson, normaliseAnalysis } from "./normalize";
import type { AnalysisDraft, AnalysisResult } from "./types";

export * from "./types";
export { getAiStatus, getAiConfig };
export { extractFicheDeterministically };
export { normaliseAnalysis, extractJson };

function mergeWithFallback(primary: AnalysisDraft, fallback: AnalysisDraft): AnalysisDraft {
  const product = primary.product;
  const fallbackProduct = fallback.product;
  return {
    product: {
      ...product,
      name: product.name === "Produit analysé" ? fallbackProduct.name : product.name,
      manufacturer: product.manufacturer || fallbackProduct.manufacturer,
      version: product.version || fallbackProduct.version,
      description: product.description || fallbackProduct.description,
      intendedPurpose:
        product.intendedPurpose === "Destination non précisée dans la fiche."
          ? fallbackProduct.intendedPurpose
          : product.intendedPurpose,
      claims: product.claims.length > 0 ? product.claims : fallbackProduct.claims,
      claimsConsistency:
        product.claimsConsistency === "unknown" ? fallbackProduct.claimsConsistency : product.claimsConsistency,
    },
    modules: primary.modules.map((module, index) => ({
      ...module,
      name: module.name || fallback.modules[index]?.name || `Module ${index + 1}`,
      description: module.description || fallback.modules[index]?.description || "",
    })),
    questions: primary.questions.length > 0 ? primary.questions : fallback.questions,
    notes: primary.notes,
    confidence: primary.confidence,
  };
}

/**
 * Analyse une fiche : extraction par le modèle si une clé est disponible,
 * sinon lecture déterministe. Le moteur réglementaire reste seul juge de la
 * qualification et de la classe.
 */
export async function analyseFiche(fiche: string): Promise<AnalysisResult> {
  const fallback = extractFicheDeterministically(fiche);
  const config = await getAiConfig();

  if (!config) {
    return {
      ...fallback,
      mode: "fallback",
      provider: "fallback",
      model: "déterministe",
      warning:
        "Aucune clé d'analyse IA n'est disponible : la fiche a été lue par la méthode déterministe. Vérifiez les points signalés.",
    };
  }

  try {
    const raw = await requestAnalysis(config, fiche);
    const parsed = normaliseAnalysis(extractJson(raw));
    return {
      ...mergeWithFallback(parsed, fallback),
      mode: "ai",
      provider: config.provider,
      model: config.model,
    };
  } catch (error) {
    const status = error instanceof AiError && error.status > 0 ? ` (${error.status})` : "";
    const detail = error instanceof AiError && error.detail ? ` — ${error.detail}` : "";
    return {
      ...fallback,
      mode: "fallback",
      provider: "fallback",
      model: "déterministe",
      warning: `Le service IA (${config.model}) n'a pas répondu${status}${detail} : la fiche a été lue par la méthode déterministe. Vérifiez les points signalés.`,
    };
  }
}
