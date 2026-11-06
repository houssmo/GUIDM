import type { ModuleAnswers, ProductInput } from "@/lib/engine/types";

export const MANUAL_CLAIMED_STATUSES = ["wellness", "medical", "lgo", "undetermined"] as const;
export type ManualClaimedStatus = (typeof MANUAL_CLAIMED_STATUSES)[number];

export const MANUAL_NATURES = ["storage", "calculation", "detection", "dose"] as const;
export type ManualSoftwareNature = (typeof MANUAL_NATURES)[number];

export const MANUAL_INTERACTIONS = ["standalone", "commands", "closed_loop"] as const;
export type ManualHardwareInteraction = (typeof MANUAL_INTERACTIONS)[number];

export const MANUAL_HARM_LEVELS = ["critical", "serious", "clinical", "comfort"] as const;
export type ManualClinicalHarm = (typeof MANUAL_HARM_LEVELS)[number];

export const MANUAL_CLAIMED_STATUS_LABELS: Record<ManualClaimedStatus, string> = {
  wellness: "Bien-être / Forme / Hors DM",
  medical: "Dispositif Médical",
  lgo: "Logiciel de gestion / LGO",
  undetermined: "Non déterminé",
};

export const MANUAL_NATURE_LABELS: Record<ManualSoftwareNature, string> = {
  storage: "Simple stockage, archivage, transmission ou affichage brut",
  calculation: "Calcul ou analyse algorithmique sur des données individuelles d'un patient",
  detection: "Détection d'anomalies / Dépistage / Diagnostic / Alerte clinique",
  dose: "Calcul de dose thérapeutique ou proposition d'adaptation de traitement",
};

const MANUAL_NATURE_MODULE_NAMES: Record<ManualSoftwareNature, string> = {
  storage: "Stockage et restitution",
  calculation: "Calcul et analyse algorithmique",
  detection: "Détection et alerte clinique",
  dose: "Calcul de dose / adaptation thérapeutique",
};

export const MANUAL_INTERACTION_LABELS: Record<ManualHardwareInteraction, string> = {
  standalone: "Logiciel autonome (stand-alone) sans interaction matérielle directe",
  commands: "Commande ou prérègle directement un dispositif médical (ex. stylo, pompe)",
  closed_loop: "Système automatisé en boucle fermée (closed-loop) sans confirmation du patient",
};

export interface ManualAssessmentInput {
  name: string;
  manufacturer: string;
  claimedStatus: ManualClaimedStatus;
  claimsText: string;
  context: string;
  healthProfessional: boolean;
  natures: ManualSoftwareNature[];
  interaction: ManualHardwareInteraction;
  harm: ManualClinicalHarm;
}

export interface ManualAssessmentClaim {
  sourceType: "other";
  sourceRef: string;
  text: string;
  medicalClaim: boolean;
}

export interface ManualAssessmentDraft {
  product: {
    name: string;
    manufacturer: string;
    version: string;
    description: string;
    intendedPurpose: string;
    isIvd: boolean;
    measuringFunction: boolean;
    sterile: boolean;
    claimsConsistency: ProductInput["claimsConsistency"];
    claims: ManualAssessmentClaim[];
  };
  module: {
    name: string;
    description: string;
    answers: ModuleAnswers;
  };
}

const CLINICAL_CLAIM =
  /diagnostic|dépist|détect|surveill|traitement|thérapeut|prescription|posologie|\bdose\b|INR|maladie|pathologie|patient|médical|clinique|AVC|cardiaque|insuffisance|asthme|diabète|anticoagulant|observance|glycémie|tension|rythme/i;

function clean(value: string): string {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/[ \t\r\f\v]+/g, " ")
    .trim();
}

function splitClaims(text: string): string[] {
  const lines = text
    .split(/\n+/)
    .map((line) => clean(line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "")))
    .filter((line) => line.length >= 3);
  return (lines.length > 0 ? lines : [clean(text)]).slice(0, 20);
}

function consistencyFor(
  claimedStatus: ManualClaimedStatus,
  hasClinicalSignal: boolean,
): ProductInput["claimsConsistency"] {
  if (claimedStatus === "wellness" || claimedStatus === "lgo") {
    return hasClinicalSignal ? "inconsistent" : "consistent";
  }
  if (claimedStatus === "medical") {
    return hasClinicalSignal ? "consistent" : "inconsistent";
  }
  return "unknown";
}

/**
 * Traduit les réponses du formulaire guidé vers le contrat attendu par le
 * moteur réglementaire. Aucune décision de qualification ou de classe n'est
 * prise ici : le module est décrit, puis `assess` applique les règles.
 */
export function buildManualAssessment(input: ManualAssessmentInput): ManualAssessmentDraft {
  const claims = splitClaims(input.claimsText).map((text) => ({
    sourceType: "other" as const,
    sourceRef: "Saisie guidée",
    text,
    medicalClaim: CLINICAL_CLAIM.test(text),
  }));
  const medicalClaims = claims.filter((claim) => claim.medicalClaim).length;
  const natures = [...new Set(input.natures)];
  const hasClinicalFunction = natures.some((nature) => nature !== "storage");
  const hasClinicalSignal = hasClinicalFunction || medicalClaims > 0;
  const claimedStatusLabel = MANUAL_CLAIMED_STATUS_LABELS[input.claimedStatus];
  const interactionLabel = MANUAL_INTERACTION_LABELS[input.interaction];
  const natureLabels = natures.map((nature) => MANUAL_NATURE_LABELS[nature]);

  const purpose: ModuleAnswers["purpose"] = natures.includes("dose")
    ? "therapy"
    : natures.includes("detection")
      ? "diagnosis"
      : natures.includes("calculation") || medicalClaims > 0
        ? "other_medical"
        : "none";

  const dataAction: ModuleAnswers["dataAction"] = natures.includes("dose")
    ? "recommendation"
    : natures.includes("detection")
      ? "interpretation"
      : natures.includes("calculation")
        ? "analysis"
        : "storage";

  const role: ModuleAnswers["role"] =
    input.interaction === "standalone"
      ? purpose === "none"
        ? "non_medical"
        : "independent"
      : "driving";

  const significance: ModuleAnswers["significance"] =
    purpose === "none"
      ? "none"
      : natures.includes("dose")
        ? "determines"
        : input.healthProfessional
          ? "informs"
          : "drives";

  const harm: ModuleAnswers["harm"] =
    input.harm === "critical"
      ? "irreversible"
      : input.harm === "serious"
        ? "serious"
        : input.harm === "clinical"
          ? "minor"
          : "none";

  const firstClaim = claims[0]?.text ?? "Fonction décrite par l'éditeur.";
  const purposeStatement = `${firstClaim}${input.context ? ` Cible et contexte : ${clean(input.context)}.` : ""}`.slice(
    0,
    500,
  );
  const description = [
    `Fonction évaluée : ${natureLabels.join(", ")}.`,
    `Contexte : ${clean(input.context)}.`,
    `Interaction : ${interactionLabel}.`,
    `Professionnel de santé dans la boucle : ${input.healthProfessional ? "oui" : "non"}.`,
    `Statut revendiqué : ${claimedStatusLabel}.`,
  ].join(" ");

  const answers: ModuleAnswers = {
    role,
    purpose,
    purposeStatement,
    dataAction,
    significance,
    harm,
    monitors: false,
    vital: false,
    immediateDanger: false,
    drivenDeviceClass: "unknown",
    closedLoop: input.interaction === "closed_loop",
    contraception: false,
    necessaryForMedical: false,
    interfaces: interactionLabel,
    aiUsed: false,
  };

  return {
    product: {
      name: clean(input.name),
      manufacturer: clean(input.manufacturer),
      version: "",
      description,
      intendedPurpose: `${claims.map((claim) => claim.text).join(" ")} Cible et contexte : ${clean(input.context)}.`.slice(
        0,
        1_200,
      ),
      isIvd: false,
      measuringFunction: false,
      sterile: false,
      claimsConsistency: consistencyFor(input.claimedStatus, hasClinicalSignal),
      claims,
    },
    module: {
      name:
        natures.length === 1 ? MANUAL_NATURE_MODULE_NAMES[natures[0]] : "Fonction logicielle évaluée",
      description,
      answers,
    },
  };
}
