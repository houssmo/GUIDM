import type {
  DataAction,
  ModuleInput,
  ModulePurpose,
  ModuleRole,
  ModuleVerdict,
  Perimeter,
  ProductInput,
  Step,
} from "./types";

export interface QualificationOutcome {
  verdict: ModuleVerdict;
  perimeter: Perimeter;
  rationale: string;
  steps: Step[];
  sourceIds: string[];
}

export const ROLE_LABELS: Record<ModuleRole, string> = {
  independent: "Logiciel autonome, à finalité médicale propre",
  driving: "Logiciel qui pilote ou influence un dispositif",
  accessory: "Accessoire d'un dispositif (art. 2(2))",
  enabling: "Sans finalité médicale propre, nécessaire au fonctionnement",
  non_medical: "Sans lien avec la finalité médicale du produit",
};

export const PURPOSE_LABELS: Record<ModulePurpose, string> = {
  diagnosis: "Diagnostic ou aide au diagnostic",
  therapy: "Décision thérapeutique ou aide à la prescription",
  monitoring: "Surveillance, contrôle d'un processus physiologique",
  prevention: "Prévention, prédiction ou pronostic d'un risque",
  alleviation: "Traitement, soulagement, compensation d'un handicap",
  other_medical: "Autre finalité médicale",
  none: "Aucune finalité médicale",
};

export const ACTION_LABELS: Record<DataAction, string> = {
  storage: "Stockage, archivage, affichage brut",
  search: "Recherche simple de dossiers",
  communication: "Transmission, messagerie, téléconsultation",
  compression: "Compression sans perte",
  analysis: "Calcul, analyse, traitement de données médicales",
  interpretation: "Interprétation, suggestion, alerte",
  recommendation: "Recommandation d'action ou de décision",
};

export const SIGNIFICANCE_LABELS = {
  none: "Aucune décision médicale",
  informs: "Éclaire la décision",
  drives: "Conduit fortement la décision",
  determines: "Détermine la décision",
} as const;

export const HARM_LABELS = {
  none: "Aucune atteinte identifiable",
  minor: "Atteinte mineure, réversible",
  serious: "Grave détérioration de l'état de santé",
  surgical: "Intervention chirurgicale",
  irreversible: "Détérioration irréversible",
  death: "Mort",
} as const;

const NON_QUALIFYING_ACTIONS: DataAction[] = ["storage", "search", "communication", "compression"];

function step(
  id: string,
  label: string,
  answer: string,
  sourceIds: string[],
  outcome?: string,
): Step {
  return { id, label, answer, sourceIds, outcome };
}

/**
 * Qualifie un module au regard de l'article 2(1) et des critères de la
 * MDCG 2019-11. La qualification est appréciée module par module.
 */
export function qualifyModule(product: ProductInput, module: ModuleInput): QualificationOutcome {
  const a = module.answers;
  const steps: Step[] = [];

  if (a.answered === false) {
    steps.push(
      step(
        "questionnaire",
        "Questionnaire du module",
        "Aucune réponse n'a encore été saisie pour ce module.",
        ["MDR-2-1", "MDCG-11-3.2"],
        "Le module reste « à qualifier » : l'absence de réponse ne vaut pas absence de finalité médicale.",
      ),
    );
    return {
      verdict: "undetermined",
      perimeter: "unqualified",
      rationale:
        "Le questionnaire de ce module n'est pas renseigné : sa qualification ne peut pas être établie. Répondez aux questions du module avant de conclure ; GUIDM ne le classe ni dans le périmètre, ni hors périmètre.",
      steps,
      sourceIds: ["MDR-2-1", "MDCG-11-3.2"],
    };
  }

  steps.push(
    step(
      "destination",
      "Destination revendiquée",
      a.purposeStatement.trim() ||
        `Destination non renseignée — finalité déclarée : ${PURPOSE_LABELS[a.purpose].toLowerCase()}.`,
      ["MDR-2-1", "MDR-A8-3.1"],
    ),
  );

  if (product.isIvd) {
    steps.push(
      step(
        "ivd",
        "Nature du produit",
        "Les données traitées proviennent d'examens in vitro et la destination relève du diagnostic in vitro.",
        ["MDR-2-1"],
        "Le règlement (UE) 2017/746 (IVDR) s'applique, et non le MDR.",
      ),
    );
    return {
      verdict: "ivd",
      perimeter: "out",
      rationale:
        "Le produit relève du diagnostic in vitro : la qualification et la classification doivent être conduites au titre du règlement (UE) 2017/746.",
      steps,
      sourceIds: ["MDR-2-1"],
    };
  }

  if (a.role === "driving") {
    steps.push(
      step(
        "role",
        "Rôle dans l'architecture",
        "Le module pilote un dispositif ou influe sur son utilisation.",
        ["MDR-A8-3.3"],
        "Il relève de la même classe que le dispositif qu'il pilote ou dont il influence l'utilisation.",
      ),
    );
    return {
      verdict: "driving",
      perimeter: "dm",
      rationale:
        "Logiciel de pilotage : il ne se qualifie pas isolément, il suit le régime du dispositif qu'il pilote ou dont il influence l'utilisation (règle d'application 3.3, première phrase).",
      steps,
      sourceIds: ["MDR-A8-3.3", "MDCG-11-4.1"],
    };
  }

  if (a.role === "accessory") {
    steps.push(
      step(
        "role",
        "Rôle dans l'architecture",
        "Le module est destiné à permettre ou faciliter l'utilisation d'un dispositif médical donné.",
        ["MDR-2-2"],
        "Accessoire au sens de l'article 2(2) : il entre dans le champ du MDR et se classe séparément du dispositif principal.",
      ),
    );
    return {
      verdict: "accessory",
      perimeter: "dm",
      rationale:
        "Accessoire d'un dispositif médical : il est lui-même soumis au MDR et classé en tant que dispositif à part entière (règle d'application 3.2).",
      steps,
      sourceIds: ["MDR-2-2", "MDR-A8-3.2"],
    };
  }

  if (a.role === "enabling") {
    steps.push(
      step(
        "role",
        "Rôle dans l'architecture",
        "Le module n'a pas de finalité médicale propre mais est nécessaire au fonctionnement du logiciel-dispositif médical.",
        ["MDCG-11-7"],
        "Il entre dans la description et l'évaluation du dispositif médical, sans être qualifié séparément.",
      ),
    );
    return {
      verdict: "enabling",
      perimeter: "support",
      rationale:
        "Fonctionnalité non médicale nécessaire au fonctionnement du dispositif : elle doit être décrite, évaluée quant à son incidence sur la sécurité et la performance, mais n'est pas un dispositif autonome (MDCG 2019-11, section 7).",
      steps,
      sourceIds: ["MDCG-11-7"],
    };
  }

  if (a.role === "non_medical") {
    steps.push(
      step(
        "role",
        "Rôle dans l'architecture",
        "Le module poursuit une finalité administrative, financière ou de gestion, sans lien avec la finalité médicale.",
        ["MDCG-11-3.1", "MDCG-11-7"],
        "Hors du périmètre du dispositif médical.",
      ),
    );
    return {
      verdict: "not_mdsw",
      perimeter: "out",
      rationale:
        "Module sans finalité médicale et non nécessaire au fonctionnement du dispositif : il reste hors du périmètre du MDR.",
      steps,
      sourceIds: ["MDCG-11-3.1", "MDCG-11-7"],
    };
  }

  // Module autonome : application des étapes 3 et 4 de la MDCG 2019-11.
  if (a.purpose === "none") {
    steps.push(
      step(
        "finalite",
        "Finalité médicale",
        "Aucune finalité médicale n'est revendiquée pour ce module.",
        ["MDR-2-1", "MDCG-11-3.2"],
        "Sans destination médicale, la qualification de dispositif médical est exclue.",
      ),
    );
    return {
      verdict: "not_mdsw",
      perimeter: "out",
      rationale:
        "Le module ne revendique aucune finalité médicale : il n'est pas un logiciel-dispositif médical, sauf à démontrer qu'il est accessoire à un dispositif ou qu'il en pilote l'utilisation.",
      steps,
      sourceIds: ["MDR-2-1", "MDCG-11-3.2"],
    };
  }

  steps.push(
    step(
      "action",
      "Action sur les données",
      ACTION_LABELS[a.dataAction],
      ["MDCG-11-3.1"],
      NON_QUALIFYING_ACTIONS.includes(a.dataAction)
        ? "Stockage, recherche simple, communication ou compression sans perte : ces fonctions ne suffisent pas, à elles seules, à qualifier un logiciel-dispositif médical."
        : "Le logiciel traite ou interprète des données au-delà de leur simple conservation.",
    ),
  );

  if (NON_QUALIFYING_ACTIONS.includes(a.dataAction)) {
    return {
      verdict: "not_mdsw",
      perimeter: "out",
      rationale:
        "La finalité annoncée est médicale, mais les fonctions décrites se limitent à des opérations que la MDCG 2019-11 exclut du champ (stockage, recherche simple, communication, compression sans perte). Une revendication médicale plus ambitieuse, ou un rôle d'accessoire, changerait la conclusion.",
      steps,
      sourceIds: ["MDCG-11-3.1", "MDR-2-1"],
    };
  }

  steps.push(
    step(
      "qualification",
      "Conclusion de qualification",
      "Le module fournit ou modifie une information utilisée au bénéfice d'un patient, dans une finalité médicale.",
      ["MDR-2-1", "MDCG-11-3.2"],
      "Logiciel-dispositif médical (MDSW).",
    ),
  );

  return {
    verdict: "mdsW",
    perimeter: "dm",
    rationale:
      "Le module poursuit une finalité médicale et réalise une action sur les données qui dépasse la conservation ou la transmission : il est qualifié de logiciel-dispositif médical.",
    steps,
    sourceIds: ["MDR-2-1", "MDCG-11-3.2", "MDR-A8-3.1"],
  };
}
