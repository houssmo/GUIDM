import { afterEach, describe, expect, it, vi } from "vitest";
import { assess } from "../engine";
import type { AssessmentInput } from "../engine/types";
import { analyseFiche } from "./index";
import { extractFicheDeterministically } from "./fallback";
import { extractJson, normaliseAnalysis } from "./normalize";
import type { AnalysisDraft } from "./types";

function toInput(draft: AnalysisDraft): AssessmentInput {
  return {
    product: {
      ...draft.product,
      claims: draft.product.claims.map((claim, index) => ({ ...claim, id: `claim-${index}` })),
    },
    modules: draft.modules.map((module, index) => ({ ...module, id: `module-${index}` })),
  };
}

const RYTHMO = `Fiche A1 : Rythmo Éditeur Vitalix Studio, Lyon · Statut déclaré par l'éditeur application bien-être, hors dispositif médical · Lancement prévu dans six mois
Revendication de l'éditeur Site internet : « Rythmo veille sur votre cœur. Son algorithme repère les signes de fibrillation atriale, première cause d'AVC évitable, et vous alerte avant qu'il ne soit trop tard. » Boutiques d'applications, catégorie « Forme et bien-être » : « Application de bien-être. Ne remplace pas un avis médical. » Plaquette destinée aux pharmacies : « Proposez le dépistage de la fibrillation atriale au comptoir avec le bracelet Rythmo. »
Description Rythmo est l'application compagnon du bracelet connecté Vitalix. Un module analyse en arrière-plan la régularité des intervalles entre battements et envoie une notification avec un rapport PDF.
Cibles • Utilisateurs : adultes de plus de 40 ans. Finalités déclarées « Accompagner le bien-être cardiaque », « informer l'utilisateur d'irrégularités de son rythme ».
Architecture fonctionnelle Module Fonction Entrées Traitement Sorties M1 Activité et sommeil Suivi quotidien Accéléromètre, pouls Comptage de pas, phases de sommeil Tableaux de bord M2 Fréquence cardiaque Affichage du pouls Signal optique Calcul de la fréquence Courbes M3 Rythme irrégulier Repérage d'un rythme irrégulier Intervalles entre battements Algorithme de détection Notification, rapport PDF M4 Partage Transmission Rapports M3 Export PDF, envoi par courriel Fichier pour le médecin Cas d'usage CU A1.1 : le produit tel que décrit.`;

const PILULO_BASE = `Fiche A2 : Pilulo Éditeur Carefully Apps, Nantes · Statut déclaré par l'éditeur application de santé, hors dispositif médical
Revendication de l'éditeur Site internet : « Ne ratez plus jamais une prise. Pilulo améliore l'observance. » Boutiques d'applications, catégorie « Santé et forme » : « Le pilulier intelligent qui pense à vous. »
Description Pilulo est une application de rappel de prise de médicaments. L'utilisateur enregistre ses traitements et reçoit des notifications.
Cibles • Patients chroniques polymédiqués. Finalités déclarées « Rappeler les prises », « suivre l'observance ».
Architecture fonctionnelle Module Fonction Entrées Traitement Sorties M1 Pilulier Planification des prises Code de la boîte, posologie Génération du calendrier Notifications de rappel En service M2 Journal Suivi de l'observance Confirmations de l'utilisateur Calcul du score hebdomadaire Graphiques En service M3 Aidant Alerte d'un proche Oublis constatés Règle de délai Notification à l'aidant En service
Cas d'usage CU A2.1 : la version en service.`;

const PILULO_MODULES = `Fiche A2 : Pilulo Éditeur Carefully Apps, Nantes · Statut déclaré par l'éditeur application de santé, hors dispositif médical
Revendication de l'éditeur Site internet : « Ne ratez plus jamais une prise. Pilulo améliore l'observance. »
Description Pilulo est une application de rappel de prise de médicaments.
Cibles • Patients chroniques polymédiqués. Finalités déclarées « Rappeler les prises », « suivre l'observance ».
Architecture fonctionnelle Module Fonction Entrées Traitement Sorties M1 Pilulier Planification des prises Code de la boîte, posologie Génération du calendrier Notifications de rappel En service M2 Journal Suivi de l'observance Confirmations de l'utilisateur Calcul du score hebdomadaire Graphiques En service M3 Aidant Alerte d'un proche Oublis constatés Règle de délai Notification à l'aidant En service M4 Dose oubliée Conduite à tenir Médicament, heure prévue, heure actuelle Règles par famille de médicaments Consigne affichée En projet M5 Suivi AVK Adaptation de dose Valeur d'INR saisie, dose en cours Algorithme issu d'un protocole hospitalier Proposition de nouvelle dose En projet
Cas d'usage CU A2.3 : ajout du module M5.`;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("lecture déterministe d'une fiche", () => {
  it("retrouve les quatre modules de Rythmo et laisse le moteur classer M3 en IIa", () => {
    const draft = extractFicheDeterministically(RYTHMO);
    expect(draft.modules).toHaveLength(4);

    const result = assess(toInput(draft));
    const rythme = result.modules.find((module) => module.name === "Rythme irrégulier");
    expect(rythme?.perimeter).toBe("dm");
    expect(rythme?.classification.class).toBe("IIa");
    expect(result.scope.enablingModules).toContain("Partage");
    expect(result.classification.deviceClass).toBe("IIa");
    expect(result.verdict).toBe("partly_mdsw");
    expect(draft.product.claimsConsistency).toBe("partial");
  });

  it("laisse Pilulo M1-M3 hors du périmètre du MDR", () => {
    const draft = extractFicheDeterministically(PILULO_BASE);
    expect(draft.modules).toHaveLength(3);

    const result = assess(toInput(draft));
    expect(result.verdict).toBe("not_mdsw");
    expect(result.classification.deviceClass).toBeNull();
    expect(result.modules.every((module) => module.perimeter === "out")).toBe(true);
  });

  it("qualifie les modules médicamenteux de Pilulo et classe le produit", () => {
    const draft = extractFicheDeterministically(PILULO_MODULES);
    expect(draft.modules).toHaveLength(5);

    const result = assess(toInput(draft));
    const doseOubliee = result.modules.find((module) => module.name === "Dose oubliée");
    const avk = result.modules.find((module) => module.name === "Suivi AVK");

    expect(doseOubliee?.perimeter).toBe("dm");
    expect(avk?.perimeter).toBe("dm");
    expect(result.verdict).toBe("partly_mdsw");
    expect(result.classification.deviceClass).not.toBeNull();
    expect(result.scope.outModules).toContain("Pilulier");
  });
});

describe("orchestration de l'analyse", () => {
  it("utilise le protocole Anthropic et le modèle demandé quand une clé est configurée", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.stubEnv("GUIDM_AI_PROVIDER", "anthropic");
    vi.stubEnv("GUIDM_AI_MODEL", "claude-sonnet-5-5");
    vi.stubEnv("GUIDM_AI_BASE_URL", "https://mock.anthropic.test/v1");

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                product: { name: "Rythmo", manufacturer: "Vitalix", claims: [] },
                modules: [
                  {
                    name: "Rythme irrégulier",
                    description: "Détection de fibrillation atriale.",
                    answers: { role: "independent", purpose: "diagnosis", harm: "irreversible" },
                  },
                ],
                questions: ["Vérifier la destination."],
                notes: [],
                confidence: "high",
              }),
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await analyseFiche(RYTHMO);
    expect(result.mode).toBe("ai");
    expect(result.provider).toBe("anthropic");
    expect(result.model).toBe("claude-sonnet-5-5");
    expect(result.questions).toContain("Vérifier la destination.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("normalisation des faits extraits", () => {
  it("corrige un rôle incompatible avec une finalité médicale et le signale", () => {
    const draft = normaliseAnalysis({
      product: {
        name: "Test",
        claims: [],
        claimsConsistency: "unknown",
      },
      modules: [
        {
          name: "Module",
          description: "Détection d'une pathologie.",
          answers: {
            role: "non_medical",
            purpose: "diagnosis",
            significance: "informs",
            harm: "serious",
          },
        },
      ],
      questions: [],
      notes: [],
      confidence: "high",
    });

    expect(draft.modules[0].answers.role).toBe("independent");
    expect(draft.modules[0].answers.uncertainties?.join(" ")).toContain("incompatible");
  });

  it("extrait un objet JSON entouré de markdown", () => {
    expect(extractJson('```json\n{"product":{"name":"Test"}}\n```')).toEqual({
      product: { name: "Test" },
    });
  });
});
