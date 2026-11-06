export interface Source {
  id: string;
  label: string;
  reference: string;
  quote: string;
  url?: string;
  kind: "reglement" | "guide" | "norme" | "doctrine";
}

/**
 * Bibliothèque de sources. Les citations sont volontairement courtes et fidèles
 * au texte ; elles servent la traçabilité du raisonnement, pas la reproduction
 * intégrale des textes.
 */
export const SOURCES: Record<string, Source> = {
  "MDR-2-1": {
    id: "MDR-2-1",
    label: "Définition du dispositif médical",
    reference: "Règlement (UE) 2017/745, article 2(1)",
    kind: "reglement",
    quote:
      "« dispositif médical » : tout instrument, appareil, équipement, logiciel, implant, réactif, matière ou autre article, destiné par le fabricant à être utilisé, seul ou en association, chez l'être humain pour l'une ou plusieurs des finalités médicales suivantes : diagnostic, prévention, contrôle, prédiction, pronostic, traitement ou atténuation d'une maladie…",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-2-2": {
    id: "MDR-2-2",
    label: "Accessoire d'un dispositif",
    reference: "Règlement (UE) 2017/745, article 2(2)",
    kind: "reglement",
    quote:
      "« accessoire » : tout article, bien qu'il ne soit pas lui-même un dispositif médical, qui est destiné par son fabricant à être utilisé avec un ou plusieurs dispositifs médicaux donnés afin de permettre l'utilisation de ces dispositifs conformément à leur destination.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-2-17": {
    id: "MDR-2-17",
    label: "Logiciel : définition implicite",
    reference: "Règlement (UE) 2017/745, considérant 19 et article 2(1)",
    kind: "reglement",
    quote:
      "Le logiciel est expressément inclus dans la liste des produits pouvant constituer un dispositif médical. La qualification dépend de la destination revendiquée, et non de la technologie employée.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-3.1": {
    id: "MDR-A8-3.1",
    label: "Règle d'application 3.1 : destination",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre II, règle 3.1",
    kind: "reglement",
    quote:
      "L'application des règles de classification est régie par la destination des dispositifs.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-3.2": {
    id: "MDR-A8-3.2",
    label: "Règle d'application 3.2 : accessoires",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre II, règle 3.2",
    kind: "reglement",
    quote:
      "Les accessoires d'un dispositif sont classés séparément de ce dispositif, en tant que dispositifs à part entière.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-3.3": {
    id: "MDR-A8-3.3",
    label: "Règle d'application 3.3 : logiciel de pilotage",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre II, règle 3.3",
    kind: "reglement",
    quote:
      "Le logiciel qui pilote un dispositif ou influe sur son utilisation relève de la même classe que ce dispositif. S'il est indépendant de tout autre dispositif, il est classé en tant que tel.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-3.5": {
    id: "MDR-A8-3.5",
    label: "Règle d'application 3.5 : règle la plus stricte",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre II, règle 3.5",
    kind: "reglement",
    quote:
      "Lorsque plusieurs règles s'appliquent au même dispositif, la règle la plus stricte s'applique et conduit à la classe la plus élevée.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-3.7": {
    id: "MDR-A8-3.7",
    label: "Règle d'application 3.7 : information décisive",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre II, règle 3.7",
    kind: "reglement",
    quote:
      "Aux fins de la règle 10, une information est réputée décisive pour le diagnostic ou la thérapie lorsqu'elle est utilisée seule ou principalement pour prendre une décision de diagnostic ou de thérapie.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-R11": {
    id: "MDR-A8-R11",
    label: "Règle 11 : logiciels",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre III, règle 11",
    kind: "reglement",
    quote:
      "Les logiciels destinés à fournir des informations utilisées pour prendre des décisions à des fins diagnostiques ou thérapeutiques relèvent de la classe IIa, sauf si ces décisions ont une incidence susceptible de causer la mort ou une détérioration irréversible de l'état de santé, auxquels cas ils relèvent de la classe III, ou une grave détérioration de l'état de santé ou une intervention chirurgicale, auxquels cas ils relèvent de la classe IIb. Les logiciels destinés à contrôler des processus physiologiques relèvent de la classe IIa, sauf s'ils sont destinés à contrôler des paramètres physiologiques vitaux dont les variations peuvent présenter un danger immédiat pour la vie, auxquels cas ils relèvent de la classe IIb. Tous les autres logiciels relèvent de la classe I.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-R15": {
    id: "MDR-A8-R15",
    label: "Règle 15 : contraception",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre III, règle 15",
    kind: "reglement",
    quote:
      "Tous les dispositifs destinés à la contraception ou à la prévention de la transmission de maladies sexuellement transmissibles sont classés en classe IIb, sauf s'il s'agit de dispositifs implantables ou invasifs à long terme, classés en classe III.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A8-R22": {
    id: "MDR-A8-R22",
    label: "Règle 22 : systèmes en boucle fermée",
    reference: "Règlement (UE) 2017/745, annexe VIII, chapitre III, règle 22",
    kind: "reglement",
    quote:
      "Les dispositifs médicaux actifs thérapeutiques comportant une fonction diagnostique intégrée ou incorporée qui détermine de manière significative la prise en charge du patient par le dispositif, tels que les systèmes en boucle fermée, sont classés en classe III.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A10": {
    id: "MDR-A10",
    label: "Obligations du fabricant",
    reference: "Règlement (UE) 2017/745, article 10",
    kind: "reglement",
    quote:
      "Les fabricants veillent à ce que leurs dispositifs soient conçus et fabriqués conformément aux exigences du présent règlement, établissent la documentation technique, mettent en place un système de gestion de la qualité et une surveillance après commercialisation.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A15": {
    id: "MDR-A15",
    label: "Personne chargée du respect de la réglementation",
    reference: "Règlement (UE) 2017/745, article 15",
    kind: "reglement",
    quote:
      "Les fabricants disposent au sein de leur organisation d'au moins une personne chargée du respect de la réglementation, possédant les qualifications requises (diplôme, expérience de quatre ans dans le domaine réglementaire ou le système qualité).",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A19": {
    id: "MDR-A19",
    label: "Déclaration UE de conformité",
    reference: "Règlement (UE) 2017/745, article 19 et annexe IV",
    kind: "reglement",
    quote:
      "Le fabricant établit une déclaration UE de conformité pour chaque dispositif. En établissant cette déclaration, il assume la responsabilité de la conformité du dispositif.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A20": {
    id: "MDR-A20",
    label: "Marquage CE",
    reference: "Règlement (UE) 2017/745, article 20",
    kind: "reglement",
    quote:
      "Les dispositifs conformes aux exigences du présent règlement portent le marquage CE de conformité. Le marquage CE est apposé par le fabricant ou sous sa responsabilité.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A27": {
    id: "MDR-A27",
    label: "Identifiant unique des dispositifs (IUD)",
    reference: "Règlement (UE) 2017/745, article 27",
    kind: "reglement",
    quote:
      "Avant qu'un dispositif ne soit mis sur le marché, le fabricant attribue et appose un identifiant unique (IUD) sur le dispositif, son étiquetage et son emballage.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A29": {
    id: "MDR-A29",
    label: "Enregistrement du fabricant et des dispositifs",
    reference: "Règlement (UE) 2017/745, articles 29 à 31 et EUDAMED",
    kind: "reglement",
    quote:
      "Le fabricant s'enregistre dans EUDAMED et y enregistre ses dispositifs avant leur mise sur le marché, avec les données d'identification et de classification.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A52": {
    id: "MDR-A52",
    label: "Procédures d'évaluation de la conformité",
    reference: "Règlement (UE) 2017/745, article 52",
    kind: "reglement",
    quote:
      "Avant de mettre un dispositif sur le marché, le fabricant applique la procédure d'évaluation de la conformité applicable à la classe du dispositif. Les dispositifs de classe I peuvent faire l'objet d'une autocertification ; les autres classes requièrent l'intervention d'un organisme notifié.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A61": {
    id: "MDR-A61",
    label: "Évaluation clinique",
    reference: "Règlement (UE) 2017/745, article 61 et annexe XIV",
    kind: "reglement",
    quote:
      "La conformité avec les exigences générales de sécurité et de performance est démontrée sur la base de données cliniques. L'évaluation clinique suit une procédure documentée et continue.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A83": {
    id: "MDR-A83",
    label: "Surveillance après commercialisation",
    reference: "Règlement (UE) 2017/745, article 83 et annexe III",
    kind: "reglement",
    quote:
      "Le fabricant met en place un système de surveillance après commercialisation proportionné à la classe et aux risques du dispositif, et en documente les résultats.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A87": {
    id: "MDR-A87",
    label: "Déclaration des incidents graves",
    reference: "Règlement (UE) 2017/745, article 87",
    kind: "reglement",
    quote:
      "Le fabricant déclare aux autorités compétentes tout incident grave mettant en cause un dispositif : dès qu'il en a connaissance, et au plus tard quinze jours après ; dix jours en cas de menace grave pour la santé publique.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A1-17": {
    id: "MDR-A1-17",
    label: "Systèmes électroniques programmables",
    reference: "Règlement (UE) 2017/745, annexe I, chapitre I, point 17",
    kind: "reglement",
    quote:
      "Les dispositifs incorporant des systèmes électroniques programmables, y compris des logiciels, sont conçus de manière à garantir la répétabilité, la fiabilité et la performance, selon l'état de la technique. Ils incluent des procédures de vérification et de validation, de gestion des risques et de cybersécurité.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A1-17-4": {
    id: "MDR-A1-17-4",
    label: "Cybersécurité et logiciels",
    reference: "Règlement (UE) 2017/745, annexe I, point 17.4 et point 18",
    kind: "reglement",
    quote:
      "Les fabricants de logiciels appliquent les principes du cycle de vie logiciel, intègrent la gestion des risques, la vérification et la validation, et documentent la sécurité des technologies de l'information, y compris la protection contre les accès non autorisés.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A2": {
    id: "MDR-A2",
    label: "Documentation technique",
    reference: "Règlement (UE) 2017/745, annexes II et III",
    kind: "reglement",
    quote:
      "La documentation technique comprend la description du dispositif, les informations fournies par le fabricant, la conception et la fabrication, les exigences générales de sécurité et de performance, l'analyse bénéfices-risques et la vérification et validation du produit.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A9": {
    id: "MDR-A9",
    label: "Évaluation par l'organisme notifié",
    reference: "Règlement (UE) 2017/745, annexe IX",
    kind: "reglement",
    quote:
      "L'organisme notifié évalue le système de management de la qualité et la documentation technique du dispositif, y compris l'évaluation clinique et le plan de surveillance après commercialisation.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDR-A11": {
    id: "MDR-A11",
    label: "Assurance qualité de la production",
    reference: "Règlement (UE) 2017/745, annexe XI, partie A",
    kind: "reglement",
    quote:
      "Le fabricant applique un système de management de la qualité approuvé pour la production et le contrôle final, et est soumis à la surveillance de l'organisme notifié.",
    url: "https://eur-lex.europa.eu/eli/reg/2017/745/oj",
  },
  "MDCG-11-3.1": {
    id: "MDCG-11-3.1",
    label: "Fonctions logicielles hors champ",
    reference: "MDCG 2019-11 rév.1, sections 3.1 et 3.3",
    kind: "guide",
    quote:
      "Le stockage, l'archivage, la communication, la recherche simple et la compression sans perte ne confèrent pas, à eux seuls, une finalité médicale. Un logiciel qui se limite à ces fonctions n'est pas un logiciel-dispositif médical, sauf s'il est accessoire à un dispositif ou pilote son utilisation.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-11-3.2": {
    id: "MDCG-11-3.2",
    label: "Logiciel-dispositif médical",
    reference: "MDCG 2019-11 rév.1, section 3.2",
    kind: "guide",
    quote:
      "Un logiciel est un logiciel-dispositif médical lorsqu'il est destiné à être utilisé, seul ou en association, à une fin relevant de la définition du dispositif médical, qu'il soit autonome, qu'il pilote un dispositif ou qu'il en influence l'utilisation. Sa localisation (cloud, ordinateur, téléphone) est indifférente.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-11-4.1": {
    id: "MDCG-11-4.1",
    label: "Règles d'application et règle 11",
    reference: "MDCG 2019-11 rév.1, sections 4.1 et 4.2.1",
    kind: "guide",
    quote:
      "La règle 11 se décompose en trois sous-règles : 11a (information utilisée pour une décision diagnostique ou thérapeutique), 11b (surveillance de processus physiologiques), 11c (tous les autres logiciels). Les règles d'application 3.3 et 3.5 doivent être examinées avant la règle 11.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-11-AN3": {
    id: "MDCG-11-AN3",
    label: "Grille importance / gravité",
    reference: "MDCG 2019-11 rév.1, annexe III (cadre IMDRF)",
    kind: "guide",
    quote:
      "La grille croise l'importance de l'information pour la décision (éclaire / conduit fortement / détermine) et la gravité de la situation clinique (non grave / grave / critique). Elle est indicative : elle éclaire l'application de la règle 11 sans s'y substituer.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-11-AN4": {
    id: "MDCG-11-AN4",
    label: "Exemples de classification",
    reference: "MDCG 2019-11 rév.1, annexe IV",
    kind: "guide",
    quote:
      "Exemples : analyse d'image pour décision thérapeutique dans l'AVC → classe III ; surveillance de paramètres vitaux en réanimation → classe IIb ; score de dépression → classe IIb ; classement des options de chimiothérapie → classe IIa ; application de suivi de fertilité → classe I.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-11-7": {
    id: "MDCG-11-7",
    label: "Modules d'un produit logiciel",
    reference: "MDCG 2019-11 rév.1, section 7",
    kind: "guide",
    quote:
      "Lorsqu'un produit comporte plusieurs modules, chacun doit être évalué séparément au regard de la qualification. Les fonctionnalités non médicales nécessaires au fonctionnement du logiciel-dispositif médical ne sont pas exclues de sa description : elles doivent être évaluées quant à leur incidence sur la sécurité et la performance.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-2021-24": {
    id: "MDCG-2021-24",
    label: "Principes généraux de classification",
    reference: "MDCG 2021-24, guide de classification des dispositifs médicaux",
    kind: "guide",
    quote:
      "La classification repose sur la destination du dispositif. Les règles d'application de l'annexe VIII se lisent avant les règles de classification, et la règle la plus stricte prévaut lorsque plusieurs règles s'appliquent.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-2019-16": {
    id: "MDCG-2019-16",
    label: "Cybersécurité des logiciels-dispositifs médicaux",
    reference: "MDCG 2019-16 rév.1",
    kind: "guide",
    quote:
      "La cybersécurité fait partie de la sécurité du dispositif. Le fabricant documente l'analyse des menaces, les mesures de sécurité, la gestion des vulnérabilités et la communication des incidents de sécurité tout au long du cycle de vie.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "MDCG-2023-4": {
    id: "MDCG-2023-4",
    label: "Combinaisons logiciel / matériel",
    reference: "MDCG 2023-4",
    kind: "guide",
    quote:
      "Lorsqu'un logiciel-dispositif médical est destiné à fonctionner avec du matériel, la répartition des responsabilités entre fabricants et la qualification de l'ensemble doivent être documentées, y compris lorsque le matériel n'est pas lui-même un dispositif médical.",
    url: "https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en",
  },
  "AI-ACT-6": {
    id: "AI-ACT-6",
    label: "Systèmes d'IA à haut risque",
    reference: "Règlement (UE) 2024/1689, article 6 et annexe I",
    kind: "reglement",
    quote:
      "Un système d'IA utilisé comme composant de sécurité d'un dispositif médical, ou qui est lui-même un dispositif, est considéré comme à haut risque lorsque l'évaluation de conformité du dispositif exige l'intervention d'un organisme notifié.",
    url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
  },
  "ISO-62304": {
    id: "ISO-62304",
    label: "Cycle de vie des logiciels médicaux",
    reference: "IEC 62304 (norme harmonisée)",
    kind: "norme",
    quote:
      "La norme définit les processus de développement, de maintenance et de gestion des risques du logiciel médical, et les classes de sécurité logicielle A, B et C selon la gravité d'un dommage possible.",
  },
  "ISO-14971": {
    id: "ISO-14971",
    label: "Gestion des risques",
    reference: "ISO 14971 (norme harmonisée)",
    kind: "norme",
    quote:
      "Elle structure l'identification des dangers, l'estimation et l'évaluation des risques, la maîtrise des risques et l'évaluation du bénéfice-risque global.",
  },
  "ISO-62366": {
    id: "ISO-62366",
    label: "Ingénierie de l'aptitude à l'utilisation",
    reference: "IEC 62366-1 (norme harmonisée)",
    kind: "norme",
    quote:
      "Elle impose un processus d'ingénierie de l'aptitude à l'utilisation, centré sur les erreurs d'utilisation et les risques qui en découlent.",
  },
  "ISO-82304": {
    id: "ISO-82304",
    label: "Logiciels de santé autonomes",
    reference: "IEC 82304-1",
    kind: "norme",
    quote:
      "Elle couvre les exigences de sécurité et de performance des logiciels de santé autonomes, notamment la validation du produit et les informations d'accompagnement.",
  },
};

export function getSource(id: string): Source {
  const source = SOURCES[id];
  if (!source) {
    return {
      id,
      label: id,
      reference: id,
      quote: "",
      kind: "doctrine",
    };
  }
  return source;
}

export function getSources(ids: string[]): Source[] {
  const seen = new Set<string>();
  return ids
    .filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map(getSource);
}
