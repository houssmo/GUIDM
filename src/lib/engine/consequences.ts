import type { ConformityRoute, Consequences, DeviceClass, Obligation } from "./types";

const COMMON_OBLIGATIONS: Obligation[] = [
  {
    id: "qms",
    title: "Système de management de la qualité",
    reference: "MDR art. 10(9)",
    description:
      "Documenter, appliquer et améliorer en permanence un SMQ couvrant la conception, le développement logiciel, la gestion des risques, la vérification et la validation, les achats, la libération et la surveillance.",
    category: "qualite",
    sourceIds: ["MDR-A10"],
  },
  {
    id: "techdoc",
    title: "Documentation technique",
    reference: "MDR annexes II et III",
    description:
      "Constituer le dossier technique : description et destination, architecture logicielle, exigences, analyse de risques, preuve de conformité, informations d'accompagnement, gestion des modifications.",
    category: "documentation",
    sourceIds: ["MDR-A2"],
  },
  {
    id: "risk",
    title: "Gestion des risques",
    reference: "MDR annexe I, ISO 14971",
    description:
      "Identifier les dangers liés au logiciel (erreur de calcul, mauvaise interprétation, indisponibilité, cybersécurité), estimer et maîtriser les risques, évaluer le bénéfice-risque global.",
    category: "conformite",
    sourceIds: ["ISO-14971", "MDR-A1-17"],
  },
  {
    id: "lifecycle",
    title: "Cycle de vie logiciel",
    reference: "IEC 62304, IEC 82304-1, annexe I point 17",
    description:
      "Appliquer un processus de développement logiciel documenté, avec planification, exigences, architecture, tests unitaires et d'intégration, traçabilité et gestion de configuration. Définir la classe de sécurité logicielle A, B ou C.",
    category: "qualite",
    sourceIds: ["ISO-62304", "ISO-82304", "MDR-A1-17"],
    softwareSpecific: true,
  },
  {
    id: "usability",
    title: "Aptitude à l'utilisation",
    reference: "IEC 62366-1, annexe I point 5",
    description:
      "Analyser les erreurs d'utilisation et les risques associés, puis valider l'interface avec des utilisateurs représentatifs, y compris les personnes non professionnelles lorsque le logiciel s'adresse à elles.",
    category: "conformite",
    sourceIds: ["ISO-62366"],
    softwareSpecific: true,
  },
  {
    id: "cyber",
    title: "Cybersécurité",
    reference: "MDR annexe I point 17.4, MDCG 2019-16",
    description:
      "Documenter l'analyse des menaces, les mesures de sécurité, la gestion des vulnérabilités, la fourniture de correctifs et la procédure de signalement des incidents de sécurité.",
    category: "conformite",
    sourceIds: ["MDR-A1-17-4", "MDCG-2019-16"],
    softwareSpecific: true,
  },
  {
    id: "clinical",
    title: "Évaluation clinique",
    reference: "MDR art. 61 et annexe XIV",
    description:
      "Démontrer le bénéfice clinique et la performance clinique par des données cliniques, avec un plan d'évaluation clinique et une mise à jour continue. Pour un logiciel d'aide à la décision, la performance diagnostique et l'impact clinique doivent être documentés.",
    category: "conformite",
    sourceIds: ["MDR-A61"],
    softwareSpecific: true,
  },
  {
    id: "prrc",
    title: "Personne chargée du respect de la réglementation",
    reference: "MDR art. 15",
    description:
      "Désigner au moins une personne qualifiée, disponible au sein de l'organisation, responsable de la conformité réglementaire.",
    category: "qualite",
    sourceIds: ["MDR-A15"],
  },
  {
    id: "udi",
    title: "Identifiant unique (IUD)",
    reference: "MDR art. 27",
    description:
      "Attribuer un IUD au dispositif et à ses versions logicielles significatives, l'apposer sur l'étiquetage et l'enregistrer dans EUDAMED.",
    category: "enregistrement",
    sourceIds: ["MDR-A27"],
  },
  {
    id: "eudamed",
    title: "Enregistrement EUDAMED",
    reference: "MDR art. 29 à 31",
    description:
      "Enregistrer l'organisation et le dispositif, avec les données de classification, avant la mise sur le marché.",
    category: "enregistrement",
    sourceIds: ["MDR-A29"],
  },
  {
    id: "declaration",
    title: "Déclaration UE de conformité",
    reference: "MDR art. 19 et annexe IV",
    description:
      "Établir et conserver la déclaration UE de conformité pour le dispositif et sa version logicielle.",
    category: "conformite",
    sourceIds: ["MDR-A19"],
  },
  {
    id: "ce",
    title: "Marquage CE",
    reference: "MDR art. 20",
    description: "Apposer le marquage CE, accompagné du numéro d'identification de l'organisme notifié lorsqu'il intervient.",
    category: "conformite",
    sourceIds: ["MDR-A20"],
  },
  {
    id: "pms",
    title: "Surveillance après commercialisation",
    reference: "MDR art. 83 et 84, annexe III",
    description:
      "Mettre en place un plan de surveillance après commercialisation, collecter et analyser les données d'usage, et alimenter l'évaluation clinique et la gestion des risques.",
    category: "post_marche",
    sourceIds: ["MDR-A83"],
  },
  {
    id: "vigilance",
    title: "Vigilance et matériovigilance",
    reference: "MDR art. 87 à 92",
    description:
      "Déclarer les incidents graves et les actions correctives de sécurité dans les délais réglementaires, et tenir un registre des plaintes et des non-conformités.",
    category: "post_marche",
    sourceIds: ["MDR-A87"],
  },
  {
    id: "pmcf",
    title: "Suivi clinique après commercialisation",
    reference: "MDR annexe III, partie B",
    description:
      "Définir un plan de suivi clinique après commercialisation et en documenter les résultats, y compris pour les mises à jour logicielles significatives.",
    category: "post_marche",
    sourceIds: ["MDR-A83", "MDR-A61"],
  },
];

const NOTIFIED_BODY_OBLIGATIONS: Obligation[] = [
  {
    id: "nb",
    title: "Intervention d'un organisme notifié",
    reference: "MDR art. 52, annexes IX et XI",
    description:
      "Choisir un organisme notifié dont le périmètre couvre les logiciels-dispositifs médicaux de la classe visée, faire évaluer le SMQ et la documentation technique, puis maintenir le certificat sous surveillance annuelle.",
    category: "conformite",
    sourceIds: ["MDR-A52", "MDR-A9"],
  },
  {
    id: "psur",
    title: "Rapport périodique de sécurité",
    reference: "MDR art. 86",
    description:
      "Établir un rapport périodique de sécurité (PSUR) : tous les deux ans pour la classe IIa, annuellement pour les classes IIb et III.",
    category: "post_marche",
    sourceIds: ["MDR-A83"],
  },
];

const CLASS_III_OBLIGATIONS: Obligation[] = [
  {
    id: "clinical-investigation",
    title: "Niveau de preuve renforcé",
    reference: "MDR art. 61, annexe XIV",
    description:
      "La démonstration du bénéfice clinique exige des données robustes, souvent issues d'une investigation clinique, et une justification documentée de toute équivalence.",
    category: "conformite",
    sourceIds: ["MDR-A61"],
  },
];

export function conformityRoute(
  deviceClass: DeviceClass | null,
  opts: { sterile: boolean; measuring: boolean },
): ConformityRoute {
  if (!deviceClass) {
    return {
      title: "Procédure non déterminée",
      notifiedBody: false,
      annexes: [],
      description:
        "La classe n'étant pas établie, la procédure d'évaluation de la conformité ne peut pas être sélectionnée. Complétez la qualification et la classification.",
      sourceIds: ["MDR-A52"],
    };
  }

  if (deviceClass === "I" && !opts.sterile && !opts.measuring) {
    return {
      title: "Autocertification — classe I",
      notifiedBody: false,
      annexes: ["Annexe II", "Annexe III", "Annexe IV"],
      description:
        "Le fabricant établit lui-même la documentation technique et la déclaration UE de conformité, sans intervention d'un organisme notifié. L'enregistrement EUDAMED, la surveillance après commercialisation et la vigilance restent obligatoires.",
      sourceIds: ["MDR-A52", "MDR-A2", "MDR-A19"],
    };
  }

  if (deviceClass === "I") {
    return {
      title: "Classe I avec intervention partielle d'un organisme notifié",
      notifiedBody: true,
      annexes: ["Annexe IX", "Annexe X ou XI partie A"],
      description:
        "La fonction de mesure ou la stérilité impose l'intervention d'un organisme notifié pour les aspects concernés, alors même que le dispositif reste de classe I.",
      sourceIds: ["MDR-A52", "MDR-A9", "MDR-A11"],
    };
  }

  if (deviceClass === "IIa") {
    return {
      title: "Évaluation par un organisme notifié — classe IIa",
      notifiedBody: true,
      annexes: ["Annexe IX", "ou annexe XI partie A"],
      description:
        "L'organisme notifié évalue le système de management de la qualité et la documentation technique du dispositif (évaluation clinique incluse). Un certificat est délivré pour une durée limitée et maintenu par des audits de surveillance.",
      sourceIds: ["MDR-A52", "MDR-A9", "MDR-A11"],
    };
  }

  return {
    title: `Évaluation par un organisme notifié — classe ${deviceClass}`,
    notifiedBody: true,
    annexes: ["Annexe IX", "ou annexe XI partie A + annexe X"],
    description:
      "Évaluation complète du SMQ et de la documentation technique, avec examen de type lorsque la voie de l'annexe XI partie A est retenue. La surveillance est annuelle et le certificat peut être suspendu en cas de non-conformité.",
    sourceIds: ["MDR-A52", "MDR-A9", "MDR-A11"],
  };
}

export function buildConsequences(
  deviceClass: DeviceClass | null,
  opts: { sterile: boolean; measuring: boolean; aiUsed: boolean },
): Consequences {
  const route = conformityRoute(deviceClass, opts);
  const obligations = [...COMMON_OBLIGATIONS];

  if (route.notifiedBody) {
    obligations.push(...NOTIFIED_BODY_OBLIGATIONS);
  }
  if (deviceClass === "III") {
    obligations.push(...CLASS_III_OBLIGATIONS);
  }

  if (opts.aiUsed) {
    obligations.push({
      id: "ai-act",
      title: "Articulation avec le règlement européen sur l'intelligence artificielle",
      reference: "Règlement (UE) 2024/1689, article 6 et annexe I",
      description:
        "Un système d'IA composant de sécurité d'un dispositif soumis à l'intervention d'un organisme notifié est présumé à haut risque. Les exigences du règlement IA s'ajoutent à celles du MDR : gestion des risques, gouvernance des données, documentation, journalisation, transparence, supervision humaine, exactitude et cybersécurité.",
      category: "conformite",
      sourceIds: ["AI-ACT-6"],
      softwareSpecific: true,
    });
  }

  const milestones =
    deviceClass === null
      ? ["Compléter la qualification et la classification avant d'engager la procédure."]
      : [
          "Documenter la qualification et la classification (note argumentée, cohérente avec l'étiquetage et la publicité).",
          "Constituer la documentation technique et l'analyse de risques logicielle.",
          "Conduire l'évaluation clinique et l'évaluation de l'aptitude à l'utilisation.",
          route.notifiedBody
            ? "Sélectionner un organisme notifié couvrant les logiciels de la classe visée et déposer la demande."
            : "Établir la déclaration UE de conformité et la documentation technique sans organisme notifié.",
          route.notifiedBody
            ? "Obtenir le certificat, signer la déclaration UE de conformité, apposer le marquage CE."
            : "Apposer le marquage CE sous la responsabilité du fabricant.",
          "Enregistrer le fabricant et le dispositif dans EUDAMED, attribuer l'IUD.",
          "Mettre en œuvre la surveillance après commercialisation, le suivi clinique et la vigilance.",
        ];

  return { deviceClass, route, obligations, milestones };
}
