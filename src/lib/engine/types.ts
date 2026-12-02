export type DeviceClass = "I" | "IIa" | "IIb" | "III";

export const CLASS_ORDER: Record<DeviceClass, number> = {
  I: 1,
  IIa: 2,
  IIb: 3,
  III: 4,
};

export function maxClass(a: DeviceClass | null, b: DeviceClass | null): DeviceClass | null {
  if (!a) return b;
  if (!b) return a;
  return CLASS_ORDER[a] >= CLASS_ORDER[b] ? a : b;
}

/** Rôle réglementaire du module dans l'architecture du produit. */
export type ModuleRole =
  | "independent" // finalité médicale propre, autonome
  | "driving" // pilote ou influence l'utilisation d'un dispositif
  | "accessory" // accessoire d'un dispositif au sens de l'art. 2(2)
  | "enabling" // sans finalité médicale propre mais nécessaire au fonctionnement
  | "non_medical"; // sans lien avec la finalité médicale

export type ModulePurpose =
  | "diagnosis" // aide au diagnostic
  | "therapy" // aide à la décision thérapeutique
  | "monitoring" // surveillance / contrôle
  | "prevention" // prévention, prédiction d'un risque
  | "alleviation" // traitement, soulagement, compensation
  | "other_medical"
  | "none";

export type DataAction =
  | "storage" // stockage, archivage, affichage brut
  | "search" // recherche simple de dossiers
  | "communication" // transmission, messagerie
  | "compression" // compression sans perte
  | "analysis" // calcul, analyse, traitement de données médicales
  | "interpretation" // interprétation, suggestion, alerte
  | "recommendation"; // recommandation d'action ou de décision

/** Importance de l'information fournie pour la décision (grille MDCG 2019-11 annexe III). */
export type DecisionSignificance = "none" | "informs" | "drives" | "determines";

/** Gravité de l'atteinte possible si la décision est erronée. */
export type HarmLevel = "none" | "minor" | "serious" | "surgical" | "irreversible" | "death";

export interface ModuleAnswers {
  role: ModuleRole;
  purpose: ModulePurpose;
  purposeStatement: string;
  dataAction: DataAction;
  significance: DecisionSignificance;
  harm: HarmLevel;
  monitors: boolean;
  vital: boolean;
  immediateDanger: boolean;
  drivenDeviceClass: DeviceClass | "unknown";
  closedLoop: boolean;
  contraception: boolean;
  necessaryForMedical: boolean;
  interfaces: string;
  aiUsed: boolean;
  /** false lorsque le questionnaire du module n'a pas encore été renseigné. */
  answered?: boolean;
  /** true lorsque les réponses ont été proposées automatiquement, à vérifier. */
  deduced?: boolean;
  /** Extrait exact de la fiche source, renseigné par l'analyse automatique. */
  evidence?: string;
  /** Points que la fiche ne permet pas de trancher. */
  uncertainties?: string[];
}

export interface ModuleInput {
  id: string;
  name: string;
  description: string;
  answers: ModuleAnswers;
}

export interface ClaimInput {
  id: string;
  sourceType: "notice" | "website" | "app_store" | "brochure" | "other";
  sourceRef: string;
  text: string;
  medicalClaim: boolean;
}

export interface ProductInput {
  name: string;
  manufacturer: string;
  version: string;
  description: string;
  intendedPurpose: string;
  isIvd: boolean;
  measuringFunction: boolean;
  sterile: boolean;
  claimsConsistency: "consistent" | "partial" | "inconsistent" | "unknown";
  claims: ClaimInput[];
}

export interface AssessmentInput {
  product: ProductInput;
  modules: ModuleInput[];
}

export interface Step {
  id: string;
  label: string;
  answer: string;
  outcome?: string;
  sourceIds: string[];
}

export type ModuleVerdict =
  | "mdsW"
  | "accessory"
  | "driving"
  | "enabling"
  | "not_mdsw"
  | "ivd"
  | "undetermined";

export type Perimeter = "dm" | "support" | "out" | "unqualified";

export interface ModuleClassification {
  class: DeviceClass | null;
  branch: "3.3" | "11a" | "11b" | "11c" | "22" | "15" | "none";
  candidates: Array<{
    rule: string;
    class: DeviceClass;
    applies: boolean;
    reason: string;
    sourceIds: string[];
  }>;
  grid?: {
    significance: DecisionSignificance;
    severity: "non_grave" | "grave" | "critique";
    result: DeviceClass;
  };
  notes: string[];
}

export interface ModuleOutcome {
  moduleId: string;
  name: string;
  description: string;
  verdict: ModuleVerdict;
  perimeter: Perimeter;
  rationale: string;
  steps: Step[];
  classification: ModuleClassification;
  sourceIds: string[];
}

export interface ScopeResult {
  medicalModules: string[];
  enablingModules: string[];
  outModules: string[];
  unqualifiedModules: string[];
  interfaces: Array<{ moduleId: string; name: string; description: string }>;
  summary: string;
  sourceIds: string[];
}

export interface ClassificationResult {
  deviceClass: DeviceClass | null;
  modules: ModuleOutcome[];
  highest: ModuleOutcome | null;
  rationale: string;
  sourceIds: string[];
}

export interface Obligation {
  id: string;
  title: string;
  reference: string;
  description: string;
  category: "conformite" | "documentation" | "qualite" | "post_marche" | "enregistrement";
  sourceIds: string[];
  softwareSpecific?: boolean;
}

export interface ConformityRoute {
  title: string;
  notifiedBody: boolean;
  annexes: string[];
  description: string;
  sourceIds: string[];
}

export interface Consequences {
  deviceClass: DeviceClass | null;
  route: ConformityRoute;
  obligations: Obligation[];
  milestones: string[];
}

export interface GreyZoneFinding {
  id: string;
  title: string;
  moduleId?: string;
  trigger: string;
  readings: Array<{ label: string; text: string; sourceIds: string[] }>;
  recommendation: string;
}

export interface ClaimsReview {
  status: "consistent" | "partial" | "inconsistent" | "unknown";
  medicalClaims: number;
  nonMedicalClaims: number;
  findings: string[];
  sourceIds: string[];
}

export interface AssessmentResult {
  verdict: "mdsW" | "partly_mdsw" | "not_mdsw" | "ivd" | "undetermined";
  summary: string;
  modules: ModuleOutcome[];
  scope: ScopeResult;
  classification: ClassificationResult;
  consequences: Consequences;
  greyZones: GreyZoneFinding[];
  claims: ClaimsReview;
  completeness: { score: number; missing: string[] };
  sourceIds: string[];
}
