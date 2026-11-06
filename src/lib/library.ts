export interface RuleEntry {
  id: string;
  title: string;
  category: "Qualification" | "Règles d'application" | "Classification" | "Conséquences" | "Zones grises";
  summary: string;
  sourceIds: string[];
  points?: string[];
}

/** Sommaire raisonné de la méthode, affiché dans la bibliothèque réglementaire. */
export const RULE_ENTRIES: RuleEntry[] = [
  {
    id: "qualification-destination",
    title: "La destination revendiquée qualifie le produit",
    category: "Qualification",
    summary:
      "Un produit est un dispositif médical parce que son fabricant lui assigne une finalité médicale. La technologie, le support et le mode de distribution sont indifférents.",
    sourceIds: ["MDR-2-1", "MDR-A8-3.1"],
    points: [
      "La destination se lit dans la notice, l'étiquetage, la publicité, le site et les boutiques d'applications.",
      "Une revendication crée une destination opposable, même si la fonction n'est pas encore développée.",
      "La qualification doit être documentée et cohérente avec l'ensemble des supports commerciaux.",
    ],
  },
  {
    id: "qualification-software",
    title: "Ce qui fait d'un logiciel un dispositif médical",
    category: "Qualification",
    summary:
      "Un logiciel est un dispositif médical lorsqu'il poursuit une finalité médicale et agit sur les données au-delà du stockage, de la recherche simple, de la communication ou de la compression sans perte.",
    sourceIds: ["MDCG-11-3.1", "MDCG-11-3.2"],
    points: [
      "La localisation (cloud, poste, téléphone) n'a aucune incidence.",
      "Une simple recherche de dossiers ou un affichage brut ne suffit pas.",
      "Un logiciel qui analyse, interprète ou recommande peut être un dispositif médical, même sans matériel.",
    ],
  },
  {
    id: "qualification-accessory",
    title: "Accessoire d'un dispositif",
    category: "Qualification",
    summary:
      "Un article qui n'est pas lui-même un dispositif mais qui est destiné à permettre ou faciliter l'utilisation d'un dispositif donné entre dans le champ du MDR et se classe séparément.",
    sourceIds: ["MDR-2-2", "MDR-A8-3.2"],
  },
  {
    id: "qualification-driving",
    title: "Logiciel qui pilote ou influence un dispositif",
    category: "Qualification",
    summary:
      "Il ne se qualifie pas isolément : il relève de la même classe que le dispositif qu'il pilote ou dont il influence l'utilisation (règle d'application 3.3).",
    sourceIds: ["MDR-A8-3.3", "MDCG-11-4.1"],
    points: [
      "Le pilotage peut être direct (commande d'une pompe) ou indirect (influence sur l'usage).",
      "La règle 11 s'applique en plus si elle conduit à une classe supérieure.",
    ],
  },
  {
    id: "qualification-out",
    title: "Ce qui reste hors du champ",
    category: "Qualification",
    summary:
      "Les logiciels de gestion, de facturation, de planification, de messagerie, de bureautique ou de bien-être sans finalité médicale ne sont pas des dispositifs médicaux.",
    sourceIds: ["MDCG-11-3.1", "MDCG-11-7"],
    points: [
      "La messagerie et la téléconsultation qui ne font que transmettre et afficher ne sont pas des dispositifs.",
      "Un module d'alerte fondé sur des paramètres physiologiques peut l'être.",
      "La frontière passe par la finalité et l'action sur les données, pas par le secteur d'activité.",
    ],
  },
  {
    id: "perimetre-modules",
    title: "Qualification module par module",
    category: "Règles d'application",
    summary:
      "Un produit peut réunir des modules à finalité médicale et d'autres sans. Chaque module est qualifié séparément, puis le périmètre du dispositif médical est délimité.",
    sourceIds: ["MDCG-11-7"],
    points: [
      "Les modules médicaux entrent dans le périmètre et sont classés.",
      "Les modules non médicaux nécessaires au fonctionnement sont décrits et évalués avec le dispositif, sans être certifiés séparément.",
      "Les modules hors périmètre et les interfaces doivent être documentés.",
    ],
  },
  {
    id: "perimetre-interfaces",
    title: "Interfaces et dépendances",
    category: "Règles d'application",
    summary:
      "L'architecture complète doit être évaluée, y compris les interfaces : acquisition des données, présentation des sorties et fonctionnalités qui conditionnent la sécurité ou la performance.",
    sourceIds: ["MDCG-11-7", "MDCG-2023-4"],
  },
  {
    id: "app-3-1",
    title: "Règle d'application 3.1 — destination",
    category: "Règles d'application",
    summary: "L'application des règles de classification est régie par la destination du dispositif.",
    sourceIds: ["MDR-A8-3.1"],
  },
  {
    id: "app-3-3",
    title: "Règle d'application 3.3 — logiciel",
    category: "Règles d'application",
    summary:
      "Le logiciel qui pilote un dispositif ou influe sur son utilisation relève de la même classe que ce dispositif. S'il est indépendant, il est classé en tant que tel.",
    sourceIds: ["MDR-A8-3.3"],
  },
  {
    id: "app-3-5",
    title: "Règle d'application 3.5 — la plus stricte",
    category: "Règles d'application",
    summary:
      "Lorsque plusieurs règles s'appliquent, la règle la plus stricte conduit à la classe la plus élevée. C'est le cas d'un logiciel de boucle fermée, qui relève à la fois de la règle 11 et de la règle 22.",
    sourceIds: ["MDR-A8-3.5"],
  },
  {
    id: "app-3-7",
    title: "Règle d'application 3.7 — information décisive",
    category: "Règles d'application",
    summary:
      "Une information est décisive lorsqu'elle est utilisée seule ou principalement pour prendre une décision de diagnostic ou de thérapie.",
    sourceIds: ["MDR-A8-3.7"],
  },
  {
    id: "rule-11",
    title: "Règle 11 — les trois branches",
    category: "Classification",
    summary:
      "11 a : information utilisée pour une décision diagnostique ou thérapeutique (IIa, IIb ou III selon l'impact). 11 b : surveillance de processus physiologiques (IIa, IIb si paramètres vitaux et danger immédiat). 11 c : tous les autres logiciels (I).",
    sourceIds: ["MDR-A8-R11", "MDCG-11-4.1"],
    points: [
      "Le plancher des branches a et b est la classe IIa : un organisme notifié intervient.",
      "La classe I ne concerne que les logiciels qui ne fournissent pas d'information de décision et ne surveillent pas de processus physiologiques.",
      "La gravité s'apprécie au regard de la destination revendiquée : molécule, population, contexte d'usage.",
    ],
  },
  {
    id: "rule-11-grid",
    title: "Grille MDCG importance / gravité",
    category: "Classification",
    summary:
      "La MDCG 2019-11 (annexe III) croise l'importance de l'information (éclaire, conduit fortement, détermine) et la gravité de la situation clinique (non grave, grave, critique). Elle est indicative et fonde l'appréciation des évaluateurs.",
    sourceIds: ["MDCG-11-AN3", "MDCG-11-AN4"],
    points: [
      "Détermine + critique → III ; détermine + grave → IIb.",
      "Conduit fortement + critique → IIb ; éclaire + critique → IIa.",
      "La grille ne remplace pas le texte : un écart doit être argumenté.",
    ],
  },
  {
    id: "rule-22",
    title: "Règle 22 — systèmes en boucle fermée",
    category: "Classification",
    summary:
      "Un dispositif actif thérapeutique à fonction diagnostique intégrée qui détermine significativement la prise en charge, comme une boucle fermée d'insuline, est classé en classe III.",
    sourceIds: ["MDR-A8-R22"],
  },
  {
    id: "rule-15",
    title: "Règle 15 — contraception",
    category: "Classification",
    summary: "Un logiciel destiné à la contraception ou à la prévention des maladies sexuellement transmissibles est classé en IIb.",
    sourceIds: ["MDR-A8-R15"],
  },
  {
    id: "consequences-route",
    title: "Procédure d'évaluation de la conformité",
    category: "Conséquences",
    summary:
      "Classe I : autocertification, sans organisme notifié, sauf fonction de mesure ou stérilité. Classes IIa, IIb et III : intervention d'un organisme notifié (annexe IX, ou annexe XI partie A).",
    sourceIds: ["MDR-A52", "MDR-A9", "MDR-A11"],
  },
  {
    id: "consequences-software",
    title: "Obligations propres aux logiciels",
    category: "Conséquences",
    summary:
      "Cycle de vie logiciel (IEC 62304), gestion des risques (ISO 14971), aptitude à l'utilisation (IEC 62366-1), cybersécurité (annexe I point 17.4 et MDCG 2019-16), évaluation clinique et surveillance des performances.",
    sourceIds: ["ISO-62304", "ISO-14971", "ISO-62366", "MDCG-2019-16", "MDR-A1-17"],
  },
  {
    id: "consequences-ai",
    title: "Logiciel d'IA et règlement IA",
    category: "Conséquences",
    summary:
      "Un système d'IA composant de sécurité d'un dispositif soumis à organisme notifié est présumé à haut risque au titre du règlement (UE) 2024/1689. Les deux régimes s'appliquent cumulativement.",
    sourceIds: ["AI-ACT-6"],
  },
  {
    id: "grey-claims",
    title: "Revendication et réalité du produit",
    category: "Zones grises",
    summary:
      "Une revendication publique engage le fabricant, même si la fonction est incomplète. La stratégie consiste à aligner les supports ou à assumer la destination revendiquée.",
    sourceIds: ["MDR-2-1", "MDCG-11-3.2"],
  },
  {
    id: "grey-modules",
    title: "Modules non médicaux nécessaires",
    category: "Zones grises",
    summary:
      "La MDCG impose de ne pas les exclure de la description, sans en faire pour autant des dispositifs autonomes. La frontière est documentaire et probatoire.",
    sourceIds: ["MDCG-11-7"],
  },
  {
    id: "grey-significance",
    title: "Information qui éclaire ou qui détermine",
    category: "Zones grises",
    summary:
      "Le classement dépend de la place réelle de l'information dans la décision. Un radiologue qui reste décideur ne justifie pas la même classe qu'un algorithme qui déclenche seul un traitement.",
    sourceIds: ["MDR-A8-R11", "MDCG-11-AN3"],
  },
  {
    id: "grey-literal",
    title: "Lecture littérale et grille MDCG",
    category: "Zones grises",
    summary:
      "Lorsque l'information éclaire une décision critique, la grille MDCG conduit à IIa tandis qu'une lecture littérale de la règle 11 pourrait conduire à III. L'écart doit être discuté avec l'organisme notifié.",
    sourceIds: ["MDR-A8-R11", "MDCG-11-AN3"],
  },
];

export const METHOD_STEPS = [
  {
    number: "01",
    title: "Destination",
    text: "Recenser les revendications du fabricant et vérifier leur cohérence avec les fonctions réellement offertes.",
  },
  {
    number: "02",
    title: "Qualification",
    text: "Appréciez la finalité médicale module par module, y compris l'accessoire et le pilotage d'un dispositif.",
  },
  {
    number: "03",
    title: "Périmètre",
    text: "Délimitez les modules du dispositif médical, les fonctions nécessaires à son fonctionnement et le hors-périmètre.",
  },
  {
    number: "04",
    title: "Classification",
    text: "Appliquez la règle 11, la grille MDCG et les règles particulières, puis retenez la règle la plus stricte.",
  },
  {
    number: "05",
    title: "Conséquences",
    text: "Déduisez la procédure de conformité, l'intervention de l'organisme notifié et les obligations du fabricant.",
  },
];
