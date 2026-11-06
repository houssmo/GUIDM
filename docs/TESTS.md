# Jeu de tests du moteur

Les cas sont exécutés par `npm test` (`src/lib/engine/assess.test.ts` et `src/lib/analysis/analysis.test.ts`). Chaque cas décrit un logiciel fictif, la réponse attendue et le fondement. Les quatre cas limites sont signalés.

| # | Logiciel | Réponses clés | Attendu | Fondement |
| --- | --- | --- | --- | --- |
| 1 | Détection de nodules | autonome, diagnostic, interprétation, éclaire, grave | MDSW, **IIa** | Grille MDCG : éclaire + grave → IIa ; le radiologue reste décideur |
| 2 | Imagerie AVC | autonome, diagnostic, détermine, mort | **III** | Règle 11 a) : décision susceptible de causer la mort |
| 3 | Suivi glycémique | autonome, surveillance, paramètres vitaux, danger immédiat | **IIb** | Règle 11 b) |
| 4 | Moniteur de réanimation | surveillance, vitaux, danger immédiat | **IIb** | Règle 11 b) ; exemple MDCG annexe IV |
| 5 | Agenda de cabinet | rôle non médical, aucune finalité, stockage | **Hors champ** | MDCG 2019-11 §3.1 : fonction de gestion |
| 6 | Pilotage de pompe | pilotage, dispositif IIb | **IIb** | Annexe VIII, 3.3 ; règle 11 a) également applicable |
| 7 | Boucle fermée d'insuline | pilotage, boucle fermée | **III** | Règle 22 ; 3.5 (la plus stricte) |
| 8 | Score de dépression | détermine, grave | **IIb** | Exemple MDCG annexe IV |
| 9 | Options de chimiothérapie | éclaire, grave | **IIa** | Exemple MDCG annexe IV ; grille II.i |
| 10 | Suivi de fertilité | aucune décision médicale, analyse | **I** | Règle 11 c) ; exemple MDCG annexe IV |
| 11 | Imagerie + facturation | un module médical, un module administratif | **IIa, périmètre partiel** | Qualification module par module ; 3.5 |
| 12 | Moteur diagnostique + dossier patient | fonction nécessaire au DM | **IIa, dossier en support** | MDCG 2019-11 §7 |
| 13 | Recherche simple de dossiers | finalité médicale mais action = recherche | **Hors champ + zone grise** | MDCG 2019-11 §3.1 ; revendication à aligner |
| 14 | Revendications incohérentes | agenda + revendications médicales | **Hors champ + zone grise** | La destination publique engage le fabricant (art. 2(1)) |
| 15 | Mammographie IA | détermine, grave, IA | **IIb + alerte IA** | Règle 11 ; règlement (UE) 2024/1689 art. 6 |
| 16 | Interprétation ELISA | indicateur IVD | **IVDR** | Règlement (UE) 2017/746 ; hors parcours MDR |
| 17 | Télécommande de pompe | accessoire, conduit fortement, grave | **IIb + zone grise** | Art. 2(2) ; 3.2 classement séparé |
| 18 | Communication assistée | aucune décision médicale | **I, sans organisme notifié** | Règle 11 c) ; art. 52 |
| 19 | Aide au diagnostic en classe I | finalité diagnostic mais « aucune décision » | **I + incohérence signalée** | Contrôle de cohérence : la destination doit être revue |

## Cas limites (4)

- **#5** : produit entier hors champ, sans module médical.
- **#10** : finalité médicale sans décision médicale → classe I, sans organisme notifié.
- **#13** : finalité médicale revendiquée mais fonctions non qualifiantes.
- **#16** : basculement de cadre réglementaire (IVDR).

## Tests de l'analyse automatique (6)

- **Rythmo** : quatre modules retrouvés ; M3 « Rythme irrégulier » qualifié en DM et classé **IIa** ; M4 « Partage » retenu comme module indispensable ; verdict de périmètre partiel.
- **Pilulo M1-M3** : modules de rappel et d'observance hors du périmètre du MDR ; verdict **hors champ**.
- **Pilulo M4-M5** : « Dose oubliée » et « Suivi AVK » qualifiés en DM, avec classement du produit.
- **Normalisation** : un rôle `non_medical` incompatible avec une finalité diagnostique est corrigé et signalé.
- **Parsing** : un objet JSON entouré de markdown est extrait correctement.
- **Orchestration Anthropic** : avec une clé et un endpoint simulés, `analyseFiche` appelle `/v1/messages`, conserve le modèle demandé et renvoie le mode `ai`.

Ces tests portent sur des extraits structurés, pas sur les PDF complets. Ils vérifient le découpage des modules, la lecture des revendications et le passage au moteur ; une fiche réelle plus bavarde peut produire d'autres incertitudes.

## Ce que les tests ne couvrent pas

- Produits combinés avec substance médicamenteuse (art. 1(8) et 1(9)).
- Logiciels embarqués dans un dispositif matériel, dont la classification relève du dispositif.
- Classification IVDR détaillée.
- Évaluation de conformité au règlement IA.
- Fiches complètes du professeur : les extraits Rythmo/Pilulo sont couverts, mais chaque variante A1.x / A2.x devra être vérifiée séparément.

## Ajouter un cas

1. Décrire le produit et les modules dans `src/lib/engine/assess.test.ts`, ou la fiche dans `src/lib/analysis/analysis.test.ts` pour la lecture automatique.
2. Écrire l'attendu (verdict, classe, branche, présence de zone grise).
3. Justifier l'attendu par un texte ou un guide.
4. Lancer `npm test`.
5. Si le moteur diffère, corriger la règle ou l'attendu **en revenant au texte** : ne jamais ajuster l'attendu pour faire passer le code sans justification.
