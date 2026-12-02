import type { AnalysisDraft, DraftClaim } from "./types";
import { inferMedicalClaim, normaliseAnalysis } from "./normalize";
import type { ModuleAnswers, ModulePurpose, ModuleRole } from "@/lib/engine/types";

function clean(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function section(text: string, start: RegExp, end?: RegExp): string {
  const match = start.exec(text);
  if (!match) return "";
  const after = text.slice(match.index + match[0].length);
  if (!end) return after.trim();
  const endMatch = end.exec(after);
  return (endMatch ? after.slice(0, endMatch.index) : after).trim();
}

function parseClaims(text: string): DraftClaim[] {
  const claims: DraftClaim[] = [];
  const pattern =
    /(Site internet|Boutiques? d'applications[^:]{0,90}|Plaquette[^:]{0,90}|Notice[^:]{0,90})\s*:\s*«([^»]{3,500})»/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    const source = clean(match[1]);
    const claimText = clean(match[2]);
    let sourceType: DraftClaim["sourceType"] = "other";
    if (/site|web|internet/i.test(source)) sourceType = "website";
    else if (/boutique|application|store/i.test(source)) sourceType = "app_store";
    else if (/notice|manuel/i.test(source)) sourceType = "notice";
    else if (/plaquette|brochure/i.test(source)) sourceType = "brochure";
    claims.push({
      sourceType,
      sourceRef: source,
      text: claimText,
      medicalClaim: inferMedicalClaim(claimText),
    });
  }
  return claims.slice(0, 20);
}

function splitNameFunction(body: string): { name: string; functionText: string } {
  const starters = [
    "Planification",
    "Affichage",
    "Repérage",
    "Transmission",
    "Suivi",
    "Alerte",
    "Conduite à tenir",
    "Adaptation de dose",
    "Détection",
    "Analyse",
    "Calcul",
    "Gestion",
    "Export",
    "Partage",
    "Journal",
    "Rappel",
    "Prédiction",
    "Prévention",
    "Surveillance",
    "Interprétation",
    "Recommandation",
    "Édition",
    "Facturation",
    "Stockage",
    "Recherche",
  ];

  for (const starter of starters) {
    const expression = new RegExp(`\\b${starter}\\b`, "i");
    const match = expression.exec(body);
    if (!match) continue;
    const name = body.slice(0, match.index).trim().replace(/[,;:.-]+$/, "");
    const words = name.split(/\s+/).filter(Boolean);
    if (words.length >= 1 && words.length <= 5) {
      return { name, functionText: body.slice(match.index).trim() };
    }
  }

  const words = body.split(/\s+/).filter(Boolean);
  return {
    name: words.slice(0, 4).join(" ") || "Module",
    functionText: words.slice(4).join(" ") || body,
  };
}

export function inferPurpose(name: string, body: string, productText: string): ModulePurpose {
  const text = `${name} ${body}`.toLowerCase();
  const product = productText.toLowerCase();

  if (
    /facturation|reporting d'activité|gestion administrative|planification des prises|journal|observance|aidant|partage|transmission|suivi quotidien|activité et sommeil/.test(
      text,
    )
  ) {
    return "none";
  }

  const wellness = /bien-être|forme et bien-être/.test(product);
  if (
    wellness &&
    /affichage|fréquence cardiaque|pouls/.test(text) &&
    !/alerte|détection|diagnostic|surveillance|irrégulier/.test(text)
  ) {
    return "none";
  }

  if (/adaptation de dose|proposition de nouvelle dose|dose oubliée|conduite à tenir|prescription|anticoagulant|INR/.test(text)) {
    return "therapy";
  }
  if (/détection|dépistage|diagnostic|nodule|fibrillation|irrégulier|arythmie/.test(text)) {
    return "diagnosis";
  }
  if (/surveillance|monitoring|fréquence cardiaque|pouls|rythme/.test(text)) {
    return "monitoring";
  }
  if (/prévention|prédiction|pronostic|risque/.test(text)) {
    return "prevention";
  }
  if (/traitement|soulagement|compensation/.test(text)) {
    return "alleviation";
  }
  return "none";
}

export function inferRole(
  purpose: ModulePurpose,
  name: string,
  body: string,
  hasMedicalModule: boolean,
): ModuleRole {
  const text = `${name} ${body}`.toLowerCase();
  if (purpose !== "none") {
    if (/pilote|commande|paramètre.*dispositif|boucle fermée/.test(text)) return "driving";
    if (/accessoire|permettre l'utilisation/.test(text)) return "accessory";
    return "independent";
  }
  if (
    hasMedicalModule &&
    /poste de lecture|affichage.*image|transmission|partage|export|connecteur|interface.*pacs|dicom/.test(text)
  ) {
    return "enabling";
  }
  return "non_medical";
}

export function inferAnswers(
  name: string,
  body: string,
  productText: string,
  role: ModuleRole,
  purpose: ModulePurpose,
): ModuleAnswers {
  const text = `${name} ${body}`.toLowerCase();
  const significance =
    purpose === "none"
      ? "none"
      : purpose === "therapy"
        ? /adaptation de dose|proposition|dose/.test(text)
          ? "determines"
          : "drives"
        : "informs";
  const harm =
    purpose === "none"
      ? "none"
      : /mort|décès|avc|irréversible|arrêt cardiaque|pause cardiaque/.test(productText.toLowerCase())
        ? "irreversible"
        : "serious";
  const monitors = purpose === "monitoring" || /surveillance|rythme|fréquence|pouls/.test(text);
  const interfaces = [
    /\bPACS\b/i.test(body) ? "PACS" : null,
    /\bDICOM\b/i.test(body) ? "DICOM" : null,
    /bracelet/i.test(body) ? "bracelet" : null,
    /capteur/i.test(body) ? "capteur" : null,
    /applicatif/i.test(body) ? "applicatif" : null,
    /\bINR\b/i.test(body) ? "INR" : null,
    /courriel/i.test(body) ? "courriel" : null,
    /\bPDF\b/i.test(body) ? "PDF" : null,
    /pompe/i.test(body) ? "pompe" : null,
  ]
    .filter(Boolean)
    .join(" ; ");

  const uncertainties: string[] = [];
  if (role === "enabling") {
    uncertainties.push(
      "La fiche ne démontre pas que ce module est indispensable au fonctionnement du dispositif ; à vérifier au titre de la MDCG 2019-11, section 7.",
    );
  } else if (role === "non_medical" && purpose === "none") {
    uncertainties.push(
      "La fiche ne précise pas si ce module est nécessaire au dispositif médical ou s'il peut être retiré.",
    );
  }
  if (purpose !== "none" && !/grave|mort|avc|irréversible|chirurg|hémorragie|mineur/i.test(productText)) {
    uncertainties.push("La gravité de l'atteinte n'est pas explicitement qualifiée dans la fiche.");
  }

  return {
    role,
    purpose,
    purposeStatement: body.slice(0, 260) || name,
    dataAction:
      purpose === "none"
        ? /transmission|partage|courriel|export/.test(text)
          ? "communication"
          : "storage"
        : purpose === "therapy"
          ? "recommendation"
          : purpose === "prevention"
            ? "analysis"
            : "interpretation",
    significance,
    harm,
    monitors,
    vital:
      monitors &&
      /cardiaque|cœur|respiratoire|pouls|saturation|pression|température|rythme/.test(text),
    immediateDanger: /immédiat|pause|arrêt|urgence|temps réel|appeler le 15|alarme sonore/.test(text),
    drivenDeviceClass: "unknown",
    closedLoop: /boucle fermée|ajuste automatiquement/.test(text),
    contraception: /contraception|\bIST\b/.test(text),
    necessaryForMedical: role === "enabling",
    interfaces,
    aiUsed: /algorithme|intelligence artificielle|\bIA\b|modèle|apprentissage/.test(
      `${name} ${body} ${productText}`,
    ),
    evidence: body.slice(0, 380),
    uncertainties,
  };
}

function parseModules(text: string): Array<{ name: string; description: string; body: string; purpose: ModulePurpose }> {
  const architecture = section(text, /Architecture fonctionnelle\s+/, /Cas d'usage/);
  if (!architecture) return [];

  const start = architecture.search(/\bM\d+\s+[A-ZÀ-Ÿ]/);
  if (start < 0) return [];
  const block = architecture.slice(start);

  // Ne retenir que la séquence M1, M2, M3… : une mention « Rapports M3 »
  // à l'intérieur du module M4 ne doit pas créer un faux module.
  const matches = [...block.matchAll(/\bM(\d+)\s+(?=[A-ZÀ-Ÿ])/g)];
  if (matches.length === 0) return [];
  const starts: Array<{ index: number; code: number }> = [];
  let expected = Number(matches[0][1]);
  for (const match of matches) {
    const code = Number(match[1]);
    if (code === expected && typeof match.index === "number") {
      starts.push({ index: match.index, code });
      expected += 1;
    }
  }

  return starts.map((current, index) => {
    const end = starts[index + 1]?.index ?? block.length;
    const chunk = block.slice(current.index, end).trim();
    const match = chunk.match(/^M\d+\s+([\s\S]*)$/);
    let body = (match?.[1] ?? chunk).trim();
    body = body.replace(/\b(En service|En projet)\b/gi, " ").replace(/\s+/g, " ").trim();
    const { name, functionText } = splitNameFunction(body);
    return {
      name,
      description: functionText || body,
      body,
      purpose: inferPurpose(name, body, text),
    };
  });
}

/**
 * Lecture de secours : elle exploite la structure explicite de la fiche
 * (revendications, tableau d'architecture) et des mots-clés prudents.
 * Elle ne remplace pas une extraction IA, mais garantit un résultat traçable.
 */
export function extractFicheDeterministically(raw: string): AnalysisDraft {
  const text = clean(raw);
  const nameMatch = text.match(/Fiche\s+[A-Z]\d+(?:\.\d+)?\s*:\s*([^·]+?)\s+Éditeur\b/i);
  const name = clean(nameMatch?.[1] ?? text.match(/([A-Z][\w-]{2,40})\s+Éditeur\b/)?.[1] ?? "Produit analysé");
  const manufacturer = clean(text.match(/Éditeur\s+(.+?)\s*·\s*Statut/i)?.[1] ?? "");
  const version = clean(text.match(/\bversion\s+(\d+(?:\.\d+)+)/i)?.[1] ?? "");
  const claims = parseClaims(text);
  const description = section(text, /Description\s+/, /Cibles\s*•/) || "";
  const declaredPurposes = section(text, /Finalités déclarées\s+/, /Architecture fonctionnelle/) || "";
  const isIvd = /in vitro|\bIVD\b|échantillon biologique/i.test(text);
  const measuringFunction = /fonction de mesure|métrolog/i.test(text);
  const moduleRows = parseModules(text);

  const hasMedicalModule = moduleRows.some((module) => module.purpose !== "none");
  const rawModules =
    moduleRows.length > 0
      ? moduleRows.map((module) => {
          const role = inferRole(module.purpose, module.name, module.body, hasMedicalModule);
          return {
            name: module.name,
            description: module.description,
            answers: inferAnswers(module.name, module.body, text, role, module.purpose),
          };
        })
      : [
          {
            name,
            description: description.slice(0, 500) || "Fonction décrite dans la fiche.",
            answers: inferAnswers(
              name,
              description || declaredPurposes || name,
              text,
              "independent",
              inferPurpose(name, description || declaredPurposes, text),
            ),
          },
        ];

  const medicalClaims = claims.filter((claim) => claim.medicalClaim).length;
  const nonMedicalClaims = claims.length - medicalClaims;
  const medicalModules = rawModules.filter((module) => module.answers.purpose !== "none").length;
  const claimsConsistency =
    medicalClaims > 0 && medicalModules === 0
      ? "inconsistent"
      : (medicalClaims > 0 && nonMedicalClaims > 0) || (medicalModules > 0 && medicalClaims === 0)
        ? "partial"
        : "consistent";

  const questions: string[] = [];
  if (!version) questions.push("La fiche ne précise pas la version du produit : vérifier la version soumise à l'analyse.");
  if (!manufacturer) questions.push("La fiche ne précise pas le fabricant ou l'éditeur.");
  if (medicalClaims > 0 && medicalModules === 0) {
    questions.push(
      "Une revendication médicale n'est portée par aucun module identifiable : requalifier un module ou retirer la revendication.",
    );
  }
  if (moduleRows.length === 0) {
    questions.push("La fiche ne contient pas de tableau d'architecture : les modules n'ont pas pu être séparés avec certitude.");
  }
  if (rawModules.some((module) => module.answers.role === "enabling")) {
    questions.push(
      "La nécessité des modules non médicaux doit être démontrée : la fiche ne suffit pas à établir qu'ils sont indispensables (MDCG 2019-11, section 7).",
    );
  }
  if (/bien-être|forme et bien-être/i.test(text) && medicalModules > 0) {
    questions.push("La fiche se présente comme une application de bien-être tout en portant une fonction médicale : aligner les supports.");
  }

  return normaliseAnalysis({
    product: {
      name,
      manufacturer,
      version,
      description,
      intendedPurpose: declaredPurposes || claims[0]?.text || description,
      isIvd,
      measuringFunction,
      sterile: false,
      claimsConsistency,
      claims,
    },
    modules: rawModules,
    questions: questions.slice(0, 8),
    notes: [
      "Lecture déterministe de la fiche (structure et mots-clés), sans appel à un modèle.",
      moduleRows.length > 0
        ? "Les modules ont été extraits du tableau d'architecture de la fiche."
        : "Aucun tableau d'architecture n'a été trouvé : un module unique a été reconstitué à partir de la description.",
      "Les faits extraits restent à vérifier ; le moteur applique ensuite la MDCG 2019-11 et la règle 11.",
    ],
    confidence: "low",
  });
}
