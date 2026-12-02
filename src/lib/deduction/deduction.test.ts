import { describe, expect, it } from "vitest";
import { deduceDeterministically } from "./index";
import type { DeductionInput } from "./types";

function input(
  modules: Array<{ name: string; description: string }>,
  productText = "Application de cabinet médical pour médecins généralistes.",
): DeductionInput {
  return {
    product: {
      name: "Cabinet+",
      description: productText,
      intendedPurpose:
        "Aider le médecin généraliste à prescrire et à suivre ses patients en cabinet de ville.",
      claims: [
        {
          text: "Prescrivez en toute sécurité : interactions, contre-indications et posologies vérifiées en temps réel.",
          medicalClaim: true,
        },
      ],
    },
    modules: modules.map((module, index) => ({
      id: `m${index + 1}`,
      name: module.name,
      description: module.description,
    })),
  };
}

describe("GUIDM — déduction des réponses des modules", () => {
  it("propose une finalité thérapeutique pour l'aide à la prescription", () => {
    const result = deduceDeterministically(
      input([
        {
          name: "Aide à la prescription",
          description:
            "Alertes d'interaction, de contre-indication et de posologies à partir des allergies, des traitements et de la fonction rénale. Propose une adaptation de dose.",
        },
      ]),
    );
    const module = result.modules[0];
    expect(result.mode).toBe("fallback");
    expect(module.answers.role).toBe("independent");
    expect(module.answers.purpose).toBe("therapy");
    expect(module.answers.significance).toBe("determines");
    expect(module.answers.dataAction).toBe("recommendation");
    expect(module.evidence.length).toBeGreaterThan(20);
  });

  it("laisse l'agenda du cabinet hors périmètre, sans finalité médicale", () => {
    const result = deduceDeterministically(
      input([
        {
          name: "Agenda du cabinet",
          description: "Planifie les rendez-vous et les salles du cabinet.",
        },
      ]),
    );
    const module = result.modules[0];
    expect(module.answers.role).toBe("non_medical");
    expect(module.answers.purpose).toBe("none");
    expect(module.answers.significance).toBe("none");
    expect(module.answers.harm).toBe("none");
  });

  it("classe le dossier patient comme nécessaire au dispositif médical", () => {
    const result = deduceDeterministically(
      input([
        {
          name: "Aide au diagnostic",
          description:
            "Détecte une fibrillation auriculaire à partir des intervalles entre battements et alerte le médecin.",
        },
        {
          name: "Dossier patient",
          description:
            "Stocke et assure la transmission du dossier patient vers le module de diagnostic ; sans lui, le dispositif ne peut pas fonctionner.",
        },
      ]),
    );
    const diagnostic = result.modules[0];
    const dossier = result.modules[1];
    expect(diagnostic.answers.purpose).toBe("diagnosis");
    expect(dossier.answers.role).toBe("enabling");
    expect(dossier.answers.necessaryForMedical).toBe(true);
    expect(dossier.uncertainties.length).toBeGreaterThan(0);
  });

  it("signale ce que la description ne permet pas de trancher", () => {
    const result = deduceDeterministically(
      input([
        {
          name: "Suivi glycémique",
          description: "Surveillance continue de la glycémie avec alerte en cas d'hypoglycémie.",
        },
      ]),
    );
    const module = result.modules[0];
    expect(module.answers.purpose).toBe("monitoring");
    expect(module.answers.monitors).toBe(true);
    expect(module.uncertainties.some((item) => /gravité/i.test(item))).toBe(true);
    expect(result.confidence).toBe("low");
  });
});
