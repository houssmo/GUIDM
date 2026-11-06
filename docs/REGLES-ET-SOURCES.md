# Règles appliquées et sources

Ce document décrit la logique de décision implémentée dans `src/lib/engine`. Il ne remplace pas les textes : il explique comment GUIDM les lit.

## 1. Qualification d'un module

La qualification est appréciée **module par module**, à partir de la destination revendiquée. Cinq rôles sont proposés.

| Rôle | Traitement | Fondement |
| --- | --- | --- |
| Autonome, finalité médicale propre | Examen des critères de la MDCG 2019-11 | art. 2(1) ; MDCG 2019-11 §3.1-3.2 |
| Pilote ou influence un dispositif | Suit la classe du dispositif piloté ; la règle 11 s'applique aussi | annexe VIII, 3.3 |
| Accessoire d'un dispositif | Entre dans le champ, classé séparément | art. 2(2) ; annexe VIII, 3.2 |
| Nécessaire au DM, sans finalité propre | Décrit et évalué avec le dispositif, non certifié seul | MDCG 2019-11 §7 |
| Sans lien avec la finalité médicale | Hors périmètre | MDCG 2019-11 §3.1, §7 |

Pour un module autonome :

1. **Destination** : si aucune finalité médicale, le module sort du champ.
2. **Action sur les données** : stockage, recherche simple, communication ou compression sans perte ne qualifient pas à eux seuls (MDCG 2019-11 §3.1).
3. **Conclusion** : une analyse, une interprétation ou une recommandation au bénéfice d'un patient, dans une finalité médicale, qualifie le logiciel de dispositif médical.

Un module qui revendique une finalité médicale mais se limite à des fonctions non qualifiantes est signalé en zone grise : la revendication doit être alignée ou le module requalifié.

## 2. Périmètre

| Ensemble | Contenu | Conséquence |
| --- | --- | --- |
| Dispositif médical | Modules médicaux, accessoires, logiciels de pilotage | Classification et évaluation de conformité |
| Nécessaire au DM | Fonctions non médicales indispensables au fonctionnement | Décrites, évaluées avec le dispositif, pas de certificat séparé |
| Hors périmètre | Modules administratifs, commerciaux, sans lien | Sortent du dossier, interfaces à documenter |

Les interfaces (acquisition des données, présentation des sorties, dépendances matérielles) sont recueillies pour chaque module et reprises dans le rapport.

## 3. Classification

### 3.1 Ordre d'examen

1. **Règle d'application 3.3** : logiciel de pilotage → classe du dispositif piloté. Logiciel indépendant → classé en tant que tel.
2. **Règle 11** : trois branches.
3. **Règles particulières** : 15 (contraception, IIb), 22 (boucle fermée, III).
4. **Règle 3.5** : la règle la plus stricte conduit à la classe la plus élevée.

### 3.2 Règle 11

| Branche | Situation | Classe |
| --- | --- | --- |
| 11 a | Information utilisée pour une décision diagnostique ou thérapeutique | IIa par défaut ; IIb si grave détérioration ou intervention chirurgicale ; III si mort ou détérioration irréversible |
| 11 b | Surveillance de processus physiologiques | IIa ; IIb si paramètres vitaux et danger immédiat |
| 11 c | Tous les autres logiciels | I |

La classe de la branche 11 a est calculée avec la **grille indicative** de l'annexe III de la MDCG 2019-11 :

| Importance de l'information | Situation non grave | Situation grave | Situation critique |
| --- | --- | --- | --- |
| Détermine la décision | IIa | IIb | III |
| Conduit fortement la décision | IIa | IIa | IIb |
| Éclaire la décision | IIa | IIa | IIa |

GUIDM affiche également la **lecture strictement littérale** de la règle 11. Lorsqu'elle conduit à une classe supérieure à celle de la grille, l'écart est signalé et une arbitration avec l'organisme notifié est recommandée. C'est le cas d'une information qui « éclaire » une décision critique : la grille retient IIa, le texte pourrait fonder III.

### 3.3 Classe du produit

La classe du produit est la **plus élevée** des modules du périmètre (annexe VIII, 3.5). Un module de classe I intégré à un produit dont un autre module est IIb ne tire pas le produit vers le bas.

## 4. Conséquences

| Classe | Procédure | Organisme notifié |
| --- | --- | --- |
| I (ni stérile, ni mesure) | Documentation technique + déclaration UE, autocertification | Non |
| I stérile ou avec mesure | Annexes IX et X ou XI A pour les aspects concernés | Oui, partiellement |
| IIa | Annexe IX ou XI A | Oui |
| IIb et III | Annexe IX ou XI A + X | Oui |

Obligations communes : SMQ (art. 10(9)), documentation technique (annexes II-III), gestion des risques (ISO 14971), cycle de vie logiciel (IEC 62304, IEC 82304-1), aptitude à l'utilisation (IEC 62366-1), cybersécurité (annexe I 17.4, MDCG 2019-16), évaluation clinique (art. 61), PRRC (art. 15), IUD (art. 27), EUDAMED (art. 29-31), déclaration (art. 19), marquage CE (art. 20), surveillance après commercialisation (art. 83), vigilance (art. 87), suivi clinique.

Obligations supplémentaires pour les classes IIa et plus : intervention d'un organisme notifié, PSUR (tous les deux ans en IIa, annuel en IIb/III).

## 5. Zones grises

GUIDM détecte et documente notamment :

- revendications incohérentes ou non vérifiées ;
- finalité médicale annoncée avec des fonctions non qualifiantes ;
- module non médical nécessaire au fonctionnement ;
- classement propre de l'accessoire vs alignement sur le dispositif principal ;
- classe inconnue du dispositif piloté ;
- écart entre lecture littérale de la règle 11 et grille MDCG ;
- surveillance physiologique doublée d'une finalité de décision ;
- usage d'intelligence artificielle et articulation avec le règlement (UE) 2024/1689 ;
- classe I incohérente avec une finalité d'aide à la décision.

Chaque zone grise présente deux lectures sourcées et une recommandation d'arbitrage.

## 6. Sources

| Référence | Usage |
| --- | --- |
| Règlement (UE) 2017/745, art. 2(1), 2(2), 10, 15, 19, 20, 27, 29, 52, 61, 83, 87 | Définitions, obligations, procédures |
| Annexe I, points 17 à 18 | Systèmes électroniques programmables, cybersécurité |
| Annexes II et III | Documentation technique, surveillance |
| Annexe VIII, 3.1 à 3.7 | Règles d'application |
| Annexe VIII, règles 11, 15, 22 | Classification |
| Annexes IX et XI | Évaluation de la conformité |
| MDCG 2019-11 rév.1 (juin 2025) | Qualification et classification des logiciels ; annexes III et IV |
| MDCG 2021-24 | Principes généraux de classification |
| MDCG 2019-16 rév.1 | Cybersécurité |
| MDCG 2023-4 | Combinaisons logiciel / matériel |
| Règlement (UE) 2024/1689, art. 6 et annexe I | Systèmes d'IA à haut risque |
| IEC 62304, IEC 82304-1, ISO 14971, IEC 62366-1 | Normes harmonisées |

Les extraits cités dans l'application sont volontairement courts. Ils servent la traçabilité, pas la reproduction des textes.

## 7. Limites

- Pas de classification IVDR : le produit est orienté vers le règlement (UE) 2017/746.
- Les règles 9, 10, 12 et 13 ne sont pas appliquées directement à un logiciel autonome ; elles relèvent du dispositif matériel.
- Le caractère haut risque au titre du règlement IA est signalé, pas instruit.
- La qualification d'un produit combiné (substance médicamenteuse) n'est pas couverte.
- Les textes évoluent : vérifier la version en vigueur avant tout dépôt.
