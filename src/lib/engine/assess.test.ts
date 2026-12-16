import { describe, expect, it } from "vitest";
import { assess } from "./assess";
import type { AssessmentInput, ModuleAnswers, ModuleInput, ProductInput } from "./types";

const baseModule: ModuleAnswers = {
  role: "independent",
  purpose: "diagnosis",
  purposeStatement: "Aide à la détection de nodules pulmonaires sur des images de scanner.",
  dataAction: "interpretation",
  significance: "informs",
  harm: "minor",
  monitors: false,
  vital: false,
  immediateDanger: false,
  drivenDeviceClass: "unknown",
  closedLoop: false,
  contraception: false,
  necessaryForMedical: false,
  interfaces: "",
  aiUsed: false,
};

function module(name: string, overrides: Partial<ModuleAnswers> = {}): ModuleInput {
  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    description: `Description de ${name}`,
    answers: { ...baseModule, ...overrides },
  };
}

function product(overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    name: "Produit de test",
    manufacturer: "Fabricant de test",
    version: "1.0",
    description: "Produit logiciel de test.",
    intendedPurpose: "Aider le professionnel de santé dans sa pratique quotidienne.",
    isIvd: false,
    measuringFunction: false,
    sterile: false,
    claimsConsistency: "consistent",
    claims: [
      {
        id: "c1",
        sourceType: "notice",
        sourceRef: "Notice 1.0",
        text: "Aide à la décision.",
        medicalClaim: true,
      },
    ],
    ...overrides,
  };
}

function run(modules: ModuleInput[], overrides: Partial<ProductInput> = {}) {
  const input: AssessmentInput = { product: product(overrides), modules };
  return { input, result: assess(input) };
}

describe("GUIDM — qualification, périmètre et classification", () => {
  it("classe en IIa une aide à la détection de nodules lue par un radiologue", () => {
    const { result } = run([
      module("Détection de nodules", {
        purpose: "diagnosis",
        dataAction: "interpretation",
        significance: "informs",
        harm: "serious",
      }),
    ]);
    expect(result.verdict).toBe("mdsW");
    expect(result.classification.deviceClass).toBe("IIa");
    expect(result.modules[0].classification.branch).toBe("11a");
  });

  it("classe en III une aide au diagnostic d'AVC dont l'erreur peut être fatale", () => {
    const { result } = run([
      module("Imagerie AVC", {
        purpose: "diagnosis",
        dataAction: "interpretation",
        significance: "determines",
        harm: "death",
      }),
    ]);
    expect(result.classification.deviceClass).toBe("III");
  });

  it("classe en IIb le suivi d'un paramètre vital avec alerte immédiate", () => {
    const { result } = run([
      module("Suivi glycémique", {
        purpose: "monitoring",
        dataAction: "interpretation",
        significance: "none",
        harm: "serious",
        monitors: true,
        vital: true,
        immediateDanger: true,
      }),
    ]);
    expect(result.classification.deviceClass).toBe("IIb");
    expect(result.modules[0].classification.branch).toBe("11b");
  });

  it("classe en IIb une surveillance de réanimation sur paramètres vitaux", () => {
    const { result } = run([
      module("Moniteur réanimation", {
        purpose: "monitoring",
        dataAction: "interpretation",
        significance: "none",
        harm: "serious",
        monitors: true,
        vital: true,
        immediateDanger: true,
      }),
    ]);
    expect(result.classification.deviceClass).toBe("IIb");
  });

  it("exclut la gestion de rendez-vous du périmètre du dispositif médical", () => {
    const { result } = run(
      [
        module("Agenda du cabinet", {
          role: "non_medical",
          purpose: "none",
          dataAction: "storage",
          significance: "none",
          harm: "none",
        }),
      ],
      { claimsConsistency: "consistent", claims: [] },
    );
    expect(result.verdict).toBe("not_mdsw");
    expect(result.classification.deviceClass).toBeNull();
    expect(result.scope.outModules).toHaveLength(1);
  });

  it("hérite de la classe du dispositif piloté (règle 3.3)", () => {
    const { result } = run([
      module("Pilotage de la pompe", {
        role: "driving",
        purpose: "therapy",
        dataAction: "recommendation",
        significance: "determines",
        harm: "serious",
        drivenDeviceClass: "IIb",
      }),
    ]);
    expect(result.verdict).toBe("mdsW");
    expect(result.classification.deviceClass).toBe("IIb");
    expect(result.modules[0].classification.candidates.some((c) => c.rule.includes("3.3"))).toBe(true);
  });

  it("n'applique pas la règle 11 à un logiciel de pilotage", () => {
    const { result } = run([
      module("Pilotage de la pompe", {
        role: "driving",
        purpose: "therapy",
        dataAction: "recommendation",
        significance: "determines",
        harm: "serious",
      }),
    ]);
    const outcome = result.modules[0];
    expect(outcome.classification.branch).toBe("3.3");
    expect(outcome.classification.candidates.some((c) => c.rule.includes("3.3"))).toBe(true);
    expect(outcome.classification.candidates.some((c) => c.rule.includes("Règle 11"))).toBe(false);
    expect(outcome.classification.notes.some((note) => note.includes("classe I"))).toBe(false);
  });

  it("applique la règle 22 à une boucle fermée d'insuline et retient la classe III", () => {
    const { result } = run([
      module("Boucle fermée", {
        role: "driving",
        purpose: "therapy",
        dataAction: "recommendation",
        significance: "determines",
        harm: "serious",
        drivenDeviceClass: "IIb",
        closedLoop: true,
      }),
    ]);
    expect(result.classification.deviceClass).toBe("III");
    expect(result.modules[0].classification.candidates.some((c) => c.rule.includes("Règle 22"))).toBe(true);
  });

  it("classe en IIb un score de dépression qui détermine la prise en charge", () => {
    const { result } = run([
      module("Score de dépression", {
        purpose: "diagnosis",
        dataAction: "analysis",
        significance: "determines",
        harm: "serious",
      }),
    ]);
    expect(result.classification.deviceClass).toBe("IIb");
  });

  it("classe en IIa un outil qui classe les options de chimiothérapie (exemple MDCG)", () => {
    const { result } = run([
      module("Options thérapeutiques", {
        purpose: "therapy",
        dataAction: "interpretation",
        significance: "informs",
        harm: "serious",
      }),
    ]);
    expect(result.classification.deviceClass).toBe("IIa");
  });

  it("classe en I une application de suivi de fertilité (sous-règle 11 c)", () => {
    const { result } = run([
      module("Suivi de fertilité", {
        purpose: "prevention",
        dataAction: "analysis",
        significance: "none",
        harm: "none",
        monitors: false,
      }),
    ]);
    expect(result.classification.deviceClass).toBe("I");
    expect(result.modules[0].classification.branch).toBe("11c");
  });

  it("sépare un module d'imagerie médicale des modules administratifs (périmètre partiel)", () => {
    const { result } = run([
      module("Mesures sur images", {
        purpose: "diagnosis",
        dataAction: "analysis",
        significance: "informs",
        harm: "minor",
      }),
      module("Facturation", {
        role: "non_medical",
        purpose: "none",
        dataAction: "storage",
        significance: "none",
        harm: "none",
      }),
    ]);
    expect(result.verdict).toBe("partly_mdsw");
    expect(result.scope.medicalModules).toContain("Mesures sur images");
    expect(result.scope.outModules).toContain("Facturation");
    expect(result.classification.deviceClass).toBe("IIa");
  });

  it("intègre au périmètre une fonction non médicale nécessaire au dispositif", () => {
    const { result } = run([
      module("Moteur diagnostique", {
        purpose: "diagnosis",
        dataAction: "interpretation",
        significance: "informs",
        harm: "minor",
      }),
      module("Dossier patient", {
        role: "enabling",
        purpose: "none",
        dataAction: "storage",
        significance: "none",
        harm: "none",
      }),
    ]);
    expect(result.verdict).toBe("mdsW");
    expect(result.scope.enablingModules).toContain("Dossier patient");
    expect(result.greyZones.some((g) => g.id.startsWith("enabling"))).toBe(true);
  });

  it("refuse de qualifier un module limité à la recherche simple malgré une finalité médicale", () => {
    const { result } = run([
      module("Recherche de dossiers", {
        purpose: "diagnosis",
        dataAction: "search",
        significance: "informs",
        harm: "minor",
      }),
    ]);
    expect(result.modules[0].verdict).toBe("not_mdsw");
    expect(result.greyZones.some((g) => g.id.startsWith("non-qualifiant"))).toBe(true);
  });

  it("signale l'incohérence entre revendications médicales et modules non médicaux", () => {
    const { result } = run(
      [
        module("Agenda", {
          role: "non_medical",
          purpose: "none",
          dataAction: "storage",
          significance: "none",
          harm: "none",
        }),
      ],
      { claimsConsistency: "inconsistent" },
    );
    expect(result.verdict).toBe("not_mdsw");
    expect(result.greyZones.some((g) => g.id === "claims")).toBe(true);
    expect(result.claims.findings.length).toBeGreaterThan(0);
  });

  it("détecte l'usage d'IA et signale l'articulation avec le règlement IA", () => {
    const { result } = run([
      module("Mammographie IA", {
        purpose: "diagnosis",
        dataAction: "interpretation",
        significance: "determines",
        harm: "serious",
        aiUsed: true,
      }),
    ]);
    expect(result.classification.deviceClass).toBe("IIb");
    expect(result.greyZones.some((g) => g.id.startsWith("ai-"))).toBe(true);
    expect(result.consequences.obligations.some((o) => o.id === "ai-act")).toBe(true);
  });

  it("oriente vers l'IVDR pour un logiciel d'interprétation d'examens in vitro", () => {
    const { result } = run([module("Interprétation ELISA", { purpose: "diagnosis" })], { isIvd: true });
    expect(result.verdict).toBe("ivd");
    expect(result.classification.deviceClass).toBeNull();
  });

  it("classe l'accessoire en tant que dispositif à part entière et signale la pratique d'alignement", () => {
    const { result } = run([
      module("Télécommande de pompe", {
        role: "accessory",
        purpose: "therapy",
        dataAction: "recommendation",
        significance: "drives",
        harm: "serious",
        drivenDeviceClass: "IIb",
      }),
    ]);
    expect(result.verdict).toBe("mdsW");
    expect(result.modules[0].verdict).toBe("accessory");
    expect(result.greyZones.some((g) => g.id.startsWith("accessory"))).toBe(true);
    expect(result.consequences.route.notifiedBody).toBe(true);
  });

  it("retient la classe I sans organisme notifié pour un logiciel de communication assistée", () => {
    const { result } = run([
      module("Communication assistée", {
        purpose: "alleviation",
        dataAction: "analysis",
        significance: "none",
        harm: "none",
      }),
    ]);
    expect(result.classification.deviceClass).toBe("I");
    expect(result.consequences.route.notifiedBody).toBe(false);
    expect(result.consequences.obligations.some((o) => o.id === "nb")).toBe(false);
  });

  it("laisse à qualifier un module dont le questionnaire n'est pas renseigné", () => {
    const { result } = run([module("Agenda", { answered: false })]);
    expect(result.verdict).toBe("undetermined");
    expect(result.modules[0].verdict).toBe("undetermined");
    expect(result.modules[0].perimeter).toBe("unqualified");
    expect(result.classification.deviceClass).toBeNull();
    expect(result.scope.outModules).toHaveLength(0);
    expect(result.scope.unqualifiedModules).toContain("Agenda");
  });

  it("conserve la classe établie tout en signalant un module à qualifier", () => {
    const { result } = run([
      module("Détection de nodules", {
        purpose: "diagnosis",
        dataAction: "interpretation",
        significance: "informs",
        harm: "serious",
      }),
      module("Agenda", { answered: false }),
    ]);
    expect(result.verdict).toBe("partly_mdsw");
    expect(result.classification.deviceClass).toBe("IIa");
    expect(result.scope.unqualifiedModules).toContain("Agenda");
    expect(result.scope.outModules).toHaveLength(0);
  });

  it("signale une classe I incohérente avec une finalité d'aide à la décision", () => {
    const input: AssessmentInput = {
      product: product(),
      modules: [
        module("Aide au diagnostic", {
          purpose: "diagnosis",
          dataAction: "analysis",
          significance: "none",
          harm: "none",
        }),
      ],
    };
    const result = assess(input);
    expect(result.classification.deviceClass).toBe("I");
    expect(result.greyZones.some((g) => g.id.startsWith("class-one"))).toBe(true);
  });
});
