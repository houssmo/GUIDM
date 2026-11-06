import { describe, expect, it } from "vitest";
import { assess } from "./engine";
import type { AssessmentInput } from "./engine/types";
import {
  buildManualAssessment,
  type ManualAssessmentDraft,
  type ManualAssessmentInput,
} from "./manual-evaluation";

const BASE: ManualAssessmentInput = {
  name: "Produit de test",
  manufacturer: "Éditeur de test",
  claimedStatus: "undetermined",
  claimsText: "Fonction de démonstration.",
  context: "Utilisateurs de démonstration.",
  healthProfessional: false,
  natures: ["storage"],
  interaction: "standalone",
  harm: "comfort",
};

function toInput(draft: ManualAssessmentDraft): AssessmentInput {
  return {
    product: {
      ...draft.product,
      claims: draft.product.claims.map((claim, index) => ({ ...claim, id: `claim-${index}` })),
    },
    modules: [
      {
        id: "module-1",
        name: draft.module.name,
        description: draft.module.description,
        answers: draft.module.answers,
      },
    ],
  };
}

describe("saisie guidée vers le moteur", () => {
  it("laisse hors périmètre un stockage de bien-être sans revendication médicale", () => {
    const draft = buildManualAssessment({
      ...BASE,
      claimedStatus: "wellness",
      claimsText: "Suivi du sommeil et rappels de pause.",
      natures: ["storage"],
      harm: "comfort",
    });

    expect(draft.product.claimsConsistency).toBe("consistent");
    expect(draft.module.answers.role).toBe("non_medical");
    expect(draft.module.answers.purpose).toBe("none");
    expect(draft.module.answers.dataAction).toBe("storage");

    const result = assess(toInput(draft));
    expect(result.verdict).toBe("not_mdsw");
    expect(result.classification.deviceClass).toBeNull();
  });

  it("classe IIa une aide à la détection lue par un professionnel de santé", () => {
    const draft = buildManualAssessment({
      ...BASE,
      claimedStatus: "undetermined",
      claimsText:
        "Aide à la détection des nodules pulmonaires sur les scanners thoraciques. La décision diagnostique reste celle du radiologue.",
      healthProfessional: true,
      natures: ["detection"],
      harm: "serious",
    });

    expect(draft.module.answers.role).toBe("independent");
    expect(draft.module.answers.purpose).toBe("diagnosis");
    expect(draft.module.answers.significance).toBe("informs");
    expect(draft.module.answers.harm).toBe("serious");

    const result = assess(toInput(draft));
    expect(result.verdict).toBe("mdsW");
    expect(result.classification.deviceClass).toBe("IIa");
  });

  it("classe III une proposition de dose à risque critique", () => {
    const draft = buildManualAssessment({
      ...BASE,
      claimedStatus: "medical",
      claimsText: "Proposition d'adaptation de dose d'anticoagulant.",
      healthProfessional: false,
      natures: ["dose"],
      harm: "critical",
    });

    expect(draft.module.answers.purpose).toBe("therapy");
    expect(draft.module.answers.significance).toBe("determines");
    expect(draft.module.answers.harm).toBe("irreversible");

    const result = assess(toInput(draft));
    expect(result.verdict).toBe("mdsW");
    expect(result.classification.deviceClass).toBe("III");
  });

  it("applique la règle 22 à une boucle fermée", () => {
    const draft = buildManualAssessment({
      ...BASE,
      claimedStatus: "medical",
      claimsText: "Calcul automatisé de la glycémie et ajustement du traitement.",
      healthProfessional: false,
      natures: ["calculation"],
      interaction: "closed_loop",
      harm: "critical",
    });

    expect(draft.module.answers.role).toBe("driving");
    expect(draft.module.answers.closedLoop).toBe(true);

    const result = assess(toInput(draft));
    expect(result.verdict).toBe("mdsW");
    expect(result.classification.deviceClass).toBe("III");
  });
});
