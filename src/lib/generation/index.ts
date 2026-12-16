import { AiError, getAiConfig, requestPrompt } from "../analysis/ai";
import { extractJson } from "../analysis/normalize";
import { similarName } from "./names";
import { buildModulesPrompt, MODULES_SYSTEM_PROMPT } from "./prompt";
import type { ModuleProposal, ModuleProposalInput, ModuleProposalResult } from "./types";

export * from "./types";
export { MODULES_SYSTEM_PROMPT, buildModulesPrompt };

const MAX_MODULES = 8;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function sanitise(list: unknown): ModuleProposal[] {
  if (!Array.isArray(list)) return [];
  const out: ModuleProposal[] = [];
  for (const entry of list) {
    const item =
      entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const name = clean(item.name ?? item.nom, 70);
    const description = clean(item.description ?? item.descriptionLongue, 300);
    if (name.length < 3) continue;
    if (out.some((module) => similarName(module.name, name))) continue;
    out.push({ name, description });
    if (out.length >= MAX_MODULES) break;
  }
  return out;
}

function sentenceCase(value: string): string {
  const trimmed = value.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Découpe de secours, sans modèle : les phrases de la description deviennent
 * des modules. Prudente et volontairement grossière.
 */
function fallbackModules(input: ModuleProposalInput): ModuleProposal[] {
  const source = [input.description, input.intendedPurpose].filter(Boolean).join(". ");
  const clauses = source
    .split(/[.;\n]+|\s+puis\s+/i)
    .map((clause) => clause.trim())
    .filter((clause) => clause.split(/\s+/).length >= 3);

  const modules: ModuleProposal[] = [];
  for (const clause of clauses) {
    const words = clause.split(/\s+/).slice(0, 6).join(" ");
    const name = sentenceCase(words.replace(/[,:]$/, ""));
    if (name.length < 3) continue;
    if (modules.some((module) => similarName(module.name, name))) continue;
    modules.push({ name, description: sentenceCase(clause) });
    if (modules.length >= MAX_MODULES) break;
  }
  return modules;
}

/**
 * Propose des modules à partir de la destination, de la description et des
 * revendications du produit. Le modèle ne qualifie rien : il découpe.
 */
export async function proposeModules(input: ModuleProposalInput): Promise<ModuleProposalResult> {
  const fallback = fallbackModules(input);
  const config = await getAiConfig();

  if (!config) {
    return {
      modules: fallback,
      mode: "fallback",
      provider: "fallback",
      model: "déterministe",
      warning:
        "Aucune clé d'analyse IA n'est disponible : le découpage vient des phrases de la description. Vérifiez et complétez chaque module.",
    };
  }

  try {
    const raw = await requestPrompt(config, MODULES_SYSTEM_PROMPT, buildModulesPrompt(input));
    const parsed = extractJson(raw) as unknown;
    const root =
      parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    const modules = sanitise(root.modules);
    if (modules.length < 2) {
      return {
        modules: fallback,
        mode: "fallback",
        provider: "fallback",
        model: "déterministe",
        warning:
          "Le service IA n'a pas renvoyé de découpage exploitable : les modules viennent des phrases de la description.",
      };
    }
    return { modules, mode: "ai", provider: config.provider, model: config.model };
  } catch (error) {
    const status = error instanceof AiError && error.status > 0 ? ` (${error.status})` : "";
    return {
      modules: fallback,
      mode: "fallback",
      provider: "fallback",
      model: "déterministe",
      warning: `Le service IA (${config.model}) n'a pas répondu${status} : les modules viennent des phrases de la description.`,
    };
  }
}
