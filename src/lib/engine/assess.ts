import { buildConsequences } from "./consequences";
import { classifyModule } from "./classification";
import { qualifyModule } from "./qualification";
import type {
  AssessmentInput,
  AssessmentResult,
  ClaimsReview,
  GreyZoneFinding,
  ModuleOutcome,
  ScopeResult,
} from "./types";
import { maxClass } from "./types";

function buildClaimsReview(input: AssessmentInput): ClaimsReview {
  const claims = input.product.claims;
  const medicalClaims = claims.filter((c) => c.medicalClaim).length;
  const nonMedicalClaims = claims.length - medicalClaims;
  const findings: string[] = [];

  if (claims.length === 0) {
    findings.push(
      "Aucune revendication n'est documentée : la destination doit pourtant se lire dans la notice, le site, les boutiques d'applications et les plaquettes commerciales.",
    );
  }
  if (medicalClaims > 0 && input.modules.every((m) => m.answers.role === "non_medical" || m.answers.purpose === "none")) {
    findings.push(
      "Des revendications médicales sont associées à des modules qui ne revendiquent aucune finalité médicale : la destination commerciale risque de contredire l'analyse interne.",
    );
  }
  if (input.product.claimsConsistency === "inconsistent") {
    findings.push(
      "Les revendications ne sont pas cohérentes avec les fonctions décrites. Une revendication crée une destination opposable, même si le module correspondant n'est pas encore développé.",
    );
  }
  if (input.product.claimsConsistency === "partial") {
    findings.push(
      "La cohérence des revendications est partielle : certaines sources (notice, site, boutique) divergent ou ne sont pas à jour.",
    );
  }
  if (input.product.claimsConsistency === "unknown") {
    findings.push("La cohérence des revendications n'a pas été vérifiée.");
  }

  return {
    status: input.product.claimsConsistency,
    medicalClaims,
    nonMedicalClaims,
    findings,
    sourceIds: ["MDR-2-1", "MDCG-11-3.2", "MDR-A8-3.1"],
  };
}

function buildScope(modules: ModuleOutcome[]): ScopeResult {
  const medicalModules = modules.filter((m) => m.perimeter === "dm").map((m) => m.name);
  const enablingModules = modules.filter((m) => m.perimeter === "support").map((m) => m.name);
  const outModules = modules.filter((m) => m.perimeter === "out").map((m) => m.name);
  const unqualifiedModules = modules
    .filter((m) => m.perimeter === "unqualified")
    .map((m) => m.name);
  const interfaces = modules
    .filter((m) => m.steps.some((s) => s.id === "interfaces") || m.description.length > 0)
    .map((m) => ({ moduleId: m.moduleId, name: m.name, description: m.description }))
    .filter((m) => m.description.trim().length > 0);

  const parts = [
    medicalModules.length > 0
      ? `${medicalModules.length} module${medicalModules.length > 1 ? "s" : ""} dans le périmètre du dispositif médical`
      : null,
    enablingModules.length > 0
      ? `${enablingModules.length} fonctionnalité${enablingModules.length > 1 ? "s" : ""} non médicale${enablingModules.length > 1 ? "s" : ""} nécessaire${enablingModules.length > 1 ? "s" : ""} à son fonctionnement`
      : null,
    outModules.length > 0
      ? `${outModules.length} module${outModules.length > 1 ? "s" : ""} hors périmètre`
      : null,
    unqualifiedModules.length > 0
      ? `${unqualifiedModules.length} module${unqualifiedModules.length > 1 ? "s" : ""} à qualifier (questionnaire non renseigné)`
      : null,
  ].filter(Boolean);

  const summary =
    parts.length === 0
      ? "Aucun module ne relève du périmètre du dispositif médical."
      : `${parts.join(", ")}.`;

  return {
    medicalModules,
    enablingModules,
    outModules,
    unqualifiedModules,
    interfaces,
    summary,
    sourceIds: ["MDCG-11-7", "MDR-A8-3.3", "MDR-2-2"],
  };
}

function buildGreyZones(input: AssessmentInput, modules: ModuleOutcome[]): GreyZoneFinding[] {
  const findings: GreyZoneFinding[] = [];
  const a = input.product;

  if (a.claimsConsistency === "inconsistent" || a.claimsConsistency === "partial") {
    findings.push({
      id: "claims",
      title: "Cohérence entre la destination et les revendications",
      trigger: "Les revendications ne sont pas pleinement cohérentes avec les fonctions décrites.",
      readings: [
        {
          label: "Lecture stricte",
          text: "Toute revendication publique, y compris sur un site ou une boutique d'applications, participe de la destination. Elle doit être couverte par l'évaluation de conformité, même si la fonction est encore en développement.",
          sourceIds: ["MDR-2-1", "MDCG-11-3.2"],
        },
        {
          label: "Lecture opérationnelle",
          text: "Retirer ou requalifier la revendication avant la mise sur le marché peut suffire, à condition que l'ensemble des supports soit aligné et que la suppression soit documentée dans le dossier.",
          sourceIds: ["MDR-2-1", "MDR-A8-3.1"],
        },
      ],
      recommendation:
        "Aligner notice, site, boutiques et plaquettes sur la même destination, puis consigner la version des supports examinée.",
    });
  }

  for (const outcome of modules) {
    const module = input.modules.find((m) => m.id === outcome.moduleId);
    if (!module) continue;
    const answers = module.answers;

    if (outcome.verdict === "not_mdsw" && answers.purpose !== "none") {
      findings.push({
        id: `non-qualifiant-${module.id}`,
        title: "Finalité médicale annoncée, fonctions non qualifiantes",
        moduleId: module.id,
        trigger: `Le module « ${module.name} » revendique une finalité médicale mais se limite à des fonctions de stockage, de recherche simple, de communication ou de compression.`,
        readings: [
          {
            label: "Lecture MDCG",
            text: "Ces fonctions ne confèrent pas, à elles seules, la qualité de logiciel-dispositif médical. La MDCG 2019-11 place la frontière à l'action sur les données au bénéfice du patient.",
            sourceIds: ["MDCG-11-3.1"],
          },
          {
            label: "Lecture destination",
            text: "Si le module est présenté comme nécessaire au diagnostic ou au traitement, la destination revendiquée peut néanmoins le faire entrer dans le champ, surtout s'il est intégré à un dispositif.",
            sourceIds: ["MDR-2-1", "MDR-A8-3.1"],
          },
        ],
        recommendation:
          "Soit restreindre la revendication au stockage et à la restitution, soit faire évoluer le module vers une réelle interprétation et l'évaluer comme dispositif.",
      });
    }

    if (answers.role === "enabling") {
      findings.push({
        id: `enabling-${module.id}`,
        title: "Module non médical nécessaire au fonctionnement",
        moduleId: module.id,
        trigger: `« ${module.name} » n'a pas de finalité médicale propre, mais le dispositif ne peut pas fonctionner sans lui.`,
        readings: [
          {
            label: "Périmètre documentaire",
            text: "Le module n'est pas certifié séparément, mais il doit être décrit dans la documentation technique et évalué quant à son incidence sur la sécurité et la performance du dispositif.",
            sourceIds: ["MDCG-11-7"],
          },
          {
            label: "Périmètre commercial",
            text: "Sa commercialisation séparée, hors du dispositif, poserait une question distincte de qualification : la dépendance doit alors être documentée.",
            sourceIds: ["MDCG-11-7", "MDCG-2023-4"],
          },
        ],
        recommendation:
          "Décrire l'interface et les dépendances, évaluer les risques d'indisponibilité ou de corruption de données, et intégrer le module au dossier du dispositif.",
      });
    }

    if (answers.role === "accessory") {
      findings.push({
        id: `accessory-${module.id}`,
        title: "Classement propre de l'accessoire",
        moduleId: module.id,
        trigger: `« ${module.name} » est un accessoire d'un dispositif médical.`,
        readings: [
          {
            label: "Texte",
            text: "Depuis le MDR, l'accessoire est classé séparément, en tant que dispositif à part entière (règle d'application 3.2).",
            sourceIds: ["MDR-A8-3.2"],
          },
          {
            label: "Pratique",
            text: "Certains organismes notifiés alignent la classe de l'accessoire sur celle du dispositif principal, notamment lorsque l'accessoire en conditionne l'usage. L'écart doit être argumenté.",
            sourceIds: ["MDR-A8-3.2", "MDCG-2021-24"],
          },
        ],
        recommendation:
          "Classer l'accessoire pour lui-même, puis vérifier avec l'organisme notifié si un alignement sur le dispositif principal est attendu.",
      });
    }

    if (answers.role === "driving" && answers.drivenDeviceClass === "unknown") {
      findings.push({
        id: `driving-unknown-${module.id}`,
        title: "Classe du dispositif piloté inconnue",
        moduleId: module.id,
        trigger: `« ${module.name} » pilote un dispositif dont la classe n'est pas renseignée.`,
        readings: [
          {
            label: "Règle 3.3",
            text: "Le logiciel relève de la même classe que le dispositif qu'il pilote. Sans cette classe, la classification du logiciel est incomplète.",
            sourceIds: ["MDR-A8-3.3"],
          },
          {
            label: "Hypothèse provisoire",
            text: "Une classe IIa provisoire peut être retenue pour la revue interne, mais elle ne peut pas fonder la déclaration de conformité.",
            sourceIds: ["MDR-A8-3.5", "MDR-A52"],
          },
        ],
        recommendation:
          "Identifier le dispositif piloté, sa classe et son certificat, puis reprendre la classification du module.",
      });
    }

    if (
      answers.significance === "informs" &&
      (answers.harm === "irreversible" || answers.harm === "death")
    ) {
      findings.push({
        id: `grid-${module.id}`,
        title: "Écart entre la règle littérale et la grille MDCG",
        moduleId: module.id,
        trigger: `« ${module.name} » éclaire la décision, mais une erreur pourrait causer une atteinte critique.`,
        readings: [
          {
            label: "Règle 11 littérale",
            text: "Le texte vise les décisions ayant une incidence susceptible de causer la mort ou une détérioration irréversible, sans distinguer le degré de influence. La classe III est défendable.",
            sourceIds: ["MDR-A8-R11"],
          },
          {
            label: "Grille MDCG annexe III",
            text: "Une information qui éclaire la décision en situation critique est classée IIa par la grille indicative. La grille n'est pas contraignante, mais elle fonde souvent l'appréciation des évaluateurs.",
            sourceIds: ["MDCG-11-AN3"],
          },
        ],
        recommendation:
          "GUIDM retient la lecture de la grille MDCG. Si la lecture littérale conduit plus haut, documenter l'écart et faire arbitrer par l'organisme notifié avant le dépôt du dossier.",
      });
    }

    if (answers.monitors && answers.purpose !== "monitoring") {
      findings.push({
        id: `monitoring-${module.id}`,
        title: "Surveillance ou aide à la décision ?",
        moduleId: module.id,
        trigger: `« ${module.name} » surveille un processus physiologique tout en poursuivant une autre finalité.`,
        readings: [
          {
            label: "Sous-règle 11 b",
            text: "Lorsque le logiciel est destiné uniquement à la surveillance, la sous-règle 11 b s'applique, avec la classe IIa ou IIb selon le caractère vital et l'immédiateté du danger.",
            sourceIds: ["MDR-A8-R11", "MDCG-11-4.1"],
          },
          {
            label: "Sous-règle 11 a",
            text: "Si l'information est utilisée pour une décision diagnostique ou thérapeutique, la sous-règle 11 a s'applique également. La règle 3.5 impose alors la classe la plus élevée.",
            sourceIds: ["MDR-A8-R11", "MDR-A8-3.5"],
          },
        ],
        recommendation:
          "Décrire précisément la destination : surveillance seule ou support de décision. La classe finale est la plus élevée des branches applicables.",
      });
    }

    if (answers.aiUsed) {
      findings.push({
        id: `ai-${module.id}`,
        title: "Logiciel d'intelligence artificielle",
        moduleId: module.id,
        trigger: `« ${module.name} » met en œuvre un modèle d'intelligence artificielle.`,
        readings: [
          {
            label: "MDR",
            text: "La présence d'IA ne change ni la qualification ni la règle 11 : la destination et la gravité de l'erreur restent déterminantes. La performance du modèle doit être documentée et surveillée.",
            sourceIds: ["MDR-A8-R11", "MDR-A61"],
          },
          {
            label: "Règlement IA",
            text: "Si le logiciel est un composant de sécurité d'un dispositif nécessitant un organisme notifié, il est présumé à haut risque au titre de l'annexe I du règlement (UE) 2024/1689. Des obligations supplémentaires s'appliquent.",
            sourceIds: ["AI-ACT-6"],
          },
        ],
        recommendation:
          "Documenter la validation du modèle, la dérive des performances, la supervision humaine et la journalisation des sorties, en cohérence avec les deux règlements.",
      });
    }

    if (outcome.classification.class === "I" && answers.purpose !== "none" && answers.purpose !== "monitoring") {
      findings.push({
        id: `class-one-${module.id}`,
        title: "Classe I alors qu'une finalité médicale est revendiquée",
        moduleId: module.id,
        trigger: `« ${module.name} » est classé en classe I tout en revendiquant une finalité médicale.`,
        readings: [
          {
            label: "Classe I",
            text: "La classe I suppose que le logiciel ne fournit pas d'information utilisée pour une décision diagnostique ou thérapeutique et ne surveille pas de processus physiologique.",
            sourceIds: ["MDR-A8-R11", "MDCG-11-AN4"],
          },
          {
            label: "Revendication",
            text: "Si la destination réelle est l'aide à la décision, la sous-règle 11 a s'applique et le plancher est IIa, avec organisme notifié.",
            sourceIds: ["MDR-A8-R11"],
          },
        ],
        recommendation:
          "Vérifier que la finalité médicale ne glisse pas vers l'aide à la décision, notamment dans les supports commerciaux et les parcours utilisateurs.",
      });
    }
  }

  if (input.modules.some((m) => m.answers.aiUsed) && !modules.some((m) => m.classification.class && m.classification.class !== "I")) {
    findings.push({
      id: "ai-global",
      title: "IA sans dispositif à haut risque",
      trigger: "Le produit utilise de l'IA, mais aucun module n'est classé au-delà de la classe I.",
      readings: [
        {
          label: "Règlement IA",
          text: "Le caractère haut risque au titre de l'annexe I suppose un dispositif soumis à l'intervention d'un organisme notifié. Une classe I n'y est pas soumise, sauf autre qualification.",
          sourceIds: ["AI-ACT-6"],
        },
        {
          label: "MDR",
          text: "Les exigences de l'annexe I, notamment la gestion des risques et la cybersécurité, s'appliquent quel que soit le niveau de classe.",
          sourceIds: ["MDR-A1-17"],
        },
      ],
      recommendation:
        "Documenter l'usage de l'IA dans le dossier, même sans qualification haut risque, et surveiller les évolutions de la destination.",
    });
  }

  return findings;
}

function buildCompleteness(input: AssessmentInput): { score: number; missing: string[] } {
  const missing: string[] = [];
  let total = 3;
  let done = 0;

  if (input.product.intendedPurpose.trim().length > 10) done++;
  else missing.push("Destination générale du produit non renseignée.");

  if (input.product.claimsConsistency !== "unknown") done++;
  else missing.push("Cohérence des revendications non vérifiée.");

  if (input.product.claims.length > 0) done++;
  else missing.push("Aucune revendication documentée.");

  for (const m of input.modules) {
    total += 1;
    if (m.answers.purposeStatement.trim().length > 10) done++;
    else missing.push(`Destination du module « ${m.name} » non renseignée.`);

    if (m.answers.role === "driving") {
      total += 1;
      if (m.answers.drivenDeviceClass !== "unknown") done++;
      else missing.push(`Classe du dispositif piloté par « ${m.name} » inconnue.`);
    }
  }

  if (input.modules.length === 0) {
    missing.push("Aucun module décrit : la qualification ne peut pas être établie.");
  }

  return {
    score: total === 0 ? 0 : Math.round((done / total) * 100),
    missing,
  };
}

/** Orchestre la qualification, le périmètre, la classification et les conséquences. */
export function assess(input: AssessmentInput): AssessmentResult {
  const modules: ModuleOutcome[] = input.modules.map((module) => {
    const q = qualifyModule(input.product, module);
    const qualifiesAsDevice = q.verdict === "mdsW" || q.verdict === "driving" || q.verdict === "accessory";
    const classification = classifyModule(
      module.answers,
      {
        isDriving: module.answers.role === "driving",
        isAccessory: module.answers.role === "accessory",
        drivenDeviceClass: module.answers.drivenDeviceClass,
      },
      { qualifiesAsDevice },
    );

    const steps = [...q.steps];
    if (module.answers.interfaces.trim().length > 0) {
      steps.push({
        id: "interfaces",
        label: "Interfaces et dépendances",
        answer: module.answers.interfaces,
        sourceIds: ["MDCG-11-7", "MDCG-2023-4"],
      });
    }

    return {
      moduleId: module.id,
      name: module.name,
      description: module.description,
      verdict: q.verdict,
      perimeter: q.perimeter,
      rationale: q.rationale,
      steps,
      classification,
      sourceIds: [...new Set([...q.sourceIds, ...classification.candidates.flatMap((c) => c.sourceIds)])],
    };
  });

  const scope = buildScope(modules);

  let deviceClass = null as AssessmentResult["classification"]["deviceClass"];
  let highest: ModuleOutcome | null = null;
  for (const m of modules) {
    if (m.perimeter !== "dm" || !m.classification.class) continue;
    const next = maxClass(deviceClass, m.classification.class);
    if (next !== deviceClass) {
      deviceClass = next;
      highest = m;
    }
  }

  const inScope = modules.filter((m) => m.perimeter === "dm");
  const outScope = modules.filter((m) => m.perimeter === "out");
  const undetermined = modules.some((m) => m.verdict === "undetermined");

  let verdict: AssessmentResult["verdict"];
  if (input.product.isIvd) verdict = "ivd";
  else if (inScope.length === 0 && undetermined) verdict = "undetermined";
  else if (inScope.length === 0) verdict = "not_mdsw";
  else if (outScope.length > 0 || undetermined) verdict = "partly_mdsw";
  else verdict = "mdsW";

  const classification = {
    deviceClass,
    modules,
    highest,
    rationale: highest
      ? `La classe retenue pour le produit est la plus élevée des modules du périmètre : ${deviceClass}. Module déterminant : « ${highest.name} » (${highest.classification.candidates
          .filter((c) => c.applies)
          .map((c) => c.rule)
          .join(" ; ")}). La règle d'application 3.5 impose la règle la plus stricte.`
      : "Aucun module du périmètre ne permet d'établir une classe.",
    sourceIds: ["MDR-A8-3.5", "MDR-A8-R11"],
  };

  const consequences = buildConsequences(deviceClass, {
    sterile: input.product.sterile,
    measuring: input.product.measuringFunction,
    aiUsed: input.modules.some((m) => m.answers.aiUsed),
  });

  const claims = buildClaimsReview(input);
  const greyZones = buildGreyZones(input, modules);
  const completeness = buildCompleteness(input);

  let summary: string;
  if (verdict === "ivd") {
    summary =
      "Le produit relève du diagnostic in vitro : le règlement (UE) 2017/746 s'applique. GUIDM oriente vers l'IVDR et ne poursuit pas la classification MDR.";
  } else if (verdict === "not_mdsw") {
    summary =
      "Aucun module ne relève du périmètre du dispositif médical. Le produit peut rester hors du MDR, sous réserve que les revendications et les fonctions restent alignées.";
  } else if (verdict === "undetermined") {
    summary =
      "La qualification n'est pas établie : certaines réponses sont incomplètes ou contradictoires. Complétez la description des modules avant de conclure.";
  } else {
    const count = inScope.length;
    summary = `${count} module${count > 1 ? "s" : ""} sur ${modules.length} relève${count > 1 ? "nt" : ""} du dispositif médical. Le produit est qualifié de logiciel-dispositif médical${
      deviceClass ? ` de classe ${deviceClass}` : ""
    }. ${scope.summary}`;
  }

  const sourceIds = [
    "MDR-2-1",
    "MDR-A8-3.1",
    "MDR-A8-3.3",
    "MDR-A8-3.5",
    "MDR-A8-R11",
    "MDCG-11-3.1",
    "MDCG-11-3.2",
    "MDCG-11-4.1",
    "MDCG-11-7",
    ...modules.flatMap((m) => m.sourceIds),
    ...greyZones.flatMap((g) => g.readings.flatMap((r) => r.sourceIds)),
  ];

  return {
    verdict,
    summary,
    modules,
    scope,
    classification,
    consequences,
    greyZones,
    claims,
    completeness,
    sourceIds: [...new Set(sourceIds)],
  };
}
