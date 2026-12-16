import type {
  DecisionSignificance,
  DeviceClass,
  HarmLevel,
  ModuleAnswers,
  ModuleClassification,
} from "./types";
import { maxClass } from "./types";

export interface GridResult {
  significance: DecisionSignificance;
  severity: "non_grave" | "grave" | "critique";
  result: DeviceClass;
}

export function severityFromHarm(harm: HarmLevel): "non_grave" | "grave" | "critique" {
  switch (harm) {
    case "death":
    case "irreversible":
      return "critique";
    case "serious":
    case "surgical":
      return "grave";
    default:
      return "non_grave";
  }
}

/**
 * Grille indicative de l'annexe III de la MDCG 2019-11 (cadre IMDRF).
 * Elle éclaire la lecture de la règle 11 ; elle ne s'y substitue pas.
 */
export function gridClass(
  significance: DecisionSignificance,
  harm: HarmLevel,
): GridResult {
  const severity = severityFromHarm(harm);
  const table: Record<DecisionSignificance, Record<"non_grave" | "grave" | "critique", DeviceClass>> = {
    none: { non_grave: "IIa", grave: "IIa", critique: "IIa" },
    determines: { non_grave: "IIa", grave: "IIb", critique: "III" },
    drives: { non_grave: "IIa", grave: "IIa", critique: "IIb" },
    informs: { non_grave: "IIa", grave: "IIa", critique: "IIa" },
  };
  return { significance, severity, result: table[significance][severity] };
}

function rule11aClass(harm: HarmLevel): DeviceClass {
  if (harm === "death" || harm === "irreversible") return "III";
  if (harm === "serious" || harm === "surgical") return "IIb";
  return "IIa";
}

function rule11bClass(a: ModuleAnswers): DeviceClass {
  return a.vital && a.immediateDanger ? "IIb" : "IIa";
}

export interface ClassificationContext {
  isDriving: boolean;
  isAccessory: boolean;
  drivenDeviceClass: DeviceClass | "unknown";
}

/**
 * Applique la règle 11 et les règles particulières pertinentes, puis retient
 * la classe la plus élevée (règle d'application 3.5).
 */
export function classifyModule(
  a: ModuleAnswers,
  ctx: ClassificationContext,
  options: { qualifiesAsDevice: boolean },
): ModuleClassification {
  const candidates: ModuleClassification["candidates"] = [];
  const notes: string[] = [];

  if (!options.qualifiesAsDevice) {
    return {
      class: null,
      branch: "none",
      candidates,
      notes: ["Module hors du périmètre du dispositif médical : aucune règle de classification ne s'applique."],
    };
  }

  const monitors = a.monitors || a.purpose === "monitoring";
  const decisionInfo = a.purpose !== "none" && a.purpose !== "monitoring" && a.significance !== "none";
  const grid = a.significance === "none" ? undefined : gridClass(a.significance, a.harm);

  // La règle d'application 3.3 gouverne le logiciel de pilotage : la règle 11
  // ne s'applique qu'aux logiciels autonomes et accessoires (MDCG 2019-11, 4.1).
  if (!ctx.isDriving && decisionInfo && grid) {
    const literal = rule11aClass(a.harm);
    candidates.push({
      rule: "Règle 11 a) — information pour une décision diagnostique ou thérapeutique",
      class: grid.result,
      applies: true,
      reason: `Information ${a.significance === "determines" ? "qui détermine la décision" : a.significance === "drives" ? "qui conduit fortement la décision" : "qui éclaire la décision"}, dans une situation ${grid.severity.replace("_", " ")} : grille MDCG ${grid.result}.`,
      sourceIds: ["MDR-A8-R11", "MDCG-11-AN3"],
    });
    if (literal !== grid.result) {
      notes.push(
        `Lecture strictement littérale de la règle 11 a) : ${literal} (l'atteinte possible est ${a.harm === "serious" ? "une grave détérioration" : a.harm === "surgical" ? "une intervention chirurgicale" : a.harm === "irreversible" ? "une détérioration irréversible" : "la mort"}). La grille indicative de la MDCG retient ${grid.result} au vu de l'importance de l'information. L'écart doit être assumé et documenté ; en cas de doute, faire arbitrer par l'organisme notifié.`,
      );
    }
  }

  if (!ctx.isDriving && monitors) {
    const cls = rule11bClass(a);
    candidates.push({
      rule: "Règle 11 b) — surveillance de processus physiologiques",
      class: cls,
      applies: true,
      reason:
        a.vital && a.immediateDanger
          ? "Surveillance de paramètres physiologiques vitaux dont les variations peuvent présenter un danger immédiat."
          : "Surveillance de processus physiologiques ne présentant pas de danger immédiat.",
      sourceIds: ["MDR-A8-R11"],
    });
  }

  if (!ctx.isDriving && !decisionInfo && !monitors) {
    candidates.push({
      rule: "Règle 11 c) — tous les autres logiciels",
      class: "I",
      applies: true,
      reason: "Le logiciel ne fournit pas d'information de décision et ne surveille pas de processus physiologique.",
      sourceIds: ["MDR-A8-R11", "MDCG-11-AN4"],
    });
  }

  if (a.closedLoop) {
    candidates.push({
      rule: "Règle 22 — systèmes en boucle fermée",
      class: "III",
      applies: true,
      reason:
        "Dispositif actif thérapeutique à fonction diagnostique intégrée déterminant la prise en charge, de type boucle fermée.",
      sourceIds: ["MDR-A8-R22"],
    });
  }

  if (a.contraception) {
    candidates.push({
      rule: "Règle 15 — contraception",
      class: "IIb",
      applies: true,
      reason: "Logiciel destiné à la contraception ou à la prévention de la transmission de maladies sexuellement transmissibles.",
      sourceIds: ["MDR-A8-R15"],
    });
  }

  if (ctx.isDriving) {
    const driven =
      ctx.drivenDeviceClass === "unknown" ? null : (ctx.drivenDeviceClass as DeviceClass);
    candidates.push({
      rule: "Règle d'application 3.3 — logiciel de pilotage",
      class: driven ?? "IIa",
      applies: true,
      reason:
        driven === null
          ? "Classe du dispositif piloté non renseignée : la classe ne peut pas être héritée. Une hypothèse de classe IIa est retenue à titre provisoire, à confirmer."
          : `Le logiciel pilote un dispositif de classe ${driven} : il en relève de la même classe, et la règle 11 s'applique également si elle conduit plus haut (3.5).`,
      sourceIds: ["MDR-A8-3.3", "MDR-A8-3.5"],
    });
  }

  if (ctx.isAccessory) {
    notes.push(
      "Accessoire classé en tant que dispositif à part entière (règle d'application 3.2). Certains organismes notifiés alignent en pratique la classe de l'accessoire sur celle du dispositif principal : à arbitrer et à documenter.",
    );
  }

  let finalClass: DeviceClass | null = null;
  for (const candidate of candidates) {
    if (candidate.applies) finalClass = maxClass(finalClass, candidate.class);
  }

  const branch: ModuleClassification["branch"] = a.closedLoop
    ? "22"
    : a.contraception
      ? "15"
      : ctx.isDriving
        ? "3.3"
        : decisionInfo
          ? "11a"
          : monitors
            ? "11b"
            : "11c";

  if (!ctx.isDriving && !decisionInfo && !monitors && !a.closedLoop && !a.contraception) {
    notes.push(
      "Aucune règle de décision ni de surveillance ne s'applique : le logiciel relève de la classe I. Il reste soumis au MDR, mais sans organisme notifié (sauf fonction de mesure ou stérilité).",
    );
  }

  return {
    class: finalClass,
    branch,
    candidates,
    grid,
    notes,
  };
}
