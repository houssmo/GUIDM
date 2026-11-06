# Architecture de GUIDM

## Vue d'ensemble

```
Navigateur
   │  HTML / formulaires (server actions)
   ▼
Next.js 16 — App Router (Node ou Workers)
   │
   ├── Couche application
   │     src/app/**            pages, layouts, server actions
   │     src/components/**     coquille, badges, sources, impression
   │
   ├── Couche métier
   │     src/lib/engine/**     moteur réglementaire pur, testé
   │     src/lib/analysis/**   extraction de fiche (IA / déterministe)
   │     src/lib/data.ts       dépôts, construction des entrées
   │     src/lib/auth/**       PBKDF2, sessions, gardes de rôle
   │     src/lib/audit.ts      journal
   │
   └── Couche persistance
         src/lib/db/index.ts   adaptateur SQLite local / D1
         src/lib/db/schema.ts  schéma idempotent
```

Le moteur ne connaît ni Next.js ni la base. Il expose une fonction `assess(input)` et des types. C'est la garantie que les règles peuvent être relues, testées et remplacées sans toucher à l'interface.

## Flux d'un dossier

1. **Création du produit** — nom, fabricant, version, destination, caractéristiques (IVD, mesure, stérilité), cohérence des revendications.
2. **Description de l'architecture** — modules (nom, description). Les modules sont partagés par tous les dossiers du produit.
3. **Revendications** — supports et formulations, marquées médicales ou non.
4. **Ouverture d'un dossier** — référence `GUIDM-AAAA-NNNN`, statut `draft`.
5. **Questionnaire par module** — rôle, finalité, destination précise, action sur les données, importance, gravité, surveillance, paramètres vitaux, danger immédiat, boucle fermée, contraception, IA, classe pilotée, interfaces. Enregistrement unitaire ; `answers` est un JSON indexé par identifiant de module.
6. **Calcul en direct** — `buildInput` + `assess` à chaque rendu. Le résultat est donc toujours cohérent avec les réponses enregistrées.
7. **Finalisation** — recalcul, instantané `{ input, result, generatedAt }` stocké dans `snapshot`, statut `finalized`. Le rapport lit l'instantané, ce qui garantit qu'une modification ultérieure du produit ne réécrit pas un rapport déjà produit.
8. **Réouverture** — retour en `draft` ; l'instantané précédent reste en base jusqu'à la finalisation suivante.
9. **Rapport** — page imprimable (`@media print`), sources, zones grises, visa.

## Flux d'analyse d'une fiche

1. **Collage** — la fiche est limitée à 30 000 caractères et reste côté serveur.
2. **Extraction** — si une clé est configurée, un modèle Anthropic ou compatible OpenAI reçoit un prompt qui lui interdit d'inventer. Sinon, l'extracteur déterministe lit les revendications, le tableau d'architecture et les cas d'usage.
3. **Normalisation** — le JSON est validé, les rôles incompatibles sont corrigés et signalés, les incertitudes sont conservées.
4. **Persistance** — `createProductFromAnalysis` crée en un `batch` le produit, les revendications, les modules, le dossier et la trace `analysis_runs`.
5. **Calcul** — l'atelier reconstruit `AssessmentInput` et appelle `assess` ; l'IA ne fixe jamais la classe.

La trace `analysis_runs` conserve le mode, le fournisseur, le modèle, la confiance, la fiche source, les questions, les notes et l'avertissement éventuel. Elle est affichée dans l'atelier et rappelée dans le rapport.

## Modèle de données

| Table | Rôle | Points clés |
| --- | --- | --- |
| `organizations` | locataire | nom, date |
| `users` | comptes | `org_id`, email unique, hash PBKDF2, rôle |
| `sessions` | sessions | hash du jeton, expiration |
| `products` | produit logiciel | destination, indicateurs IVD/mesure/stérile, cohérence |
| `modules` | architecture | position, description |
| `claims` | revendications | support, référence, texte, nature |
| `assessments` | dossiers | référence unique, `answers` JSON, `snapshot`, statut |
| `analysis_runs` | trace d'analyse | mode, modèle, fiche source, questions, notes, avertissement |
| `audit_log` | journal | acteur, action, entité, détail |
| `app_meta` | amorçage | version du jeu de démonstration |

SQLite et D1 partagent le même dialecte. L'adaptateur expose quatre opérations : `all`, `first`, `run`, `batch`. Aucune transaction multi-instructions n'est supposée hors `batch`, ce qui préserve la compatibilité D1.

## Choix d'implémentation

- **Node `node:sqlite`** en local : aucune dépendance native, base immédiate pour un correcteur ou un développeur.
- **D1** en production : la liaison `DB` est détectée via `getCloudflareContext`; en son absence, l'adaptateur local prend le relais.
- **Server actions** : pas de couche API séparée, moins de surface d'attaque et de code client. Le JavaScript embarqué se limite à la navigation active et au bouton d'impression.
- **Mots de passe** : Web Crypto (`PBKDF2`), disponible à l'identique en Node et dans Workers.
- **CSS** : design system maison, sans dépendance UI ni police distante ; le rendu imprimé est maîtrisé.

## Sécurité

- Cookie de session `guidm_session` : `httpOnly`, `sameSite=lax`, `secure` en production.
- Vérification systématique de `org_id` sur les ressources (produit, module, revendication, dossier).
- Les actions de suppression sont idempotentes et silencieuses si la ressource n'appartient pas à l'organisation.
- Rôles vérifiés côté serveur (`requireAdmin`) en plus de l'affichage.
- Le journal n'échoue jamais l'action métier : il est encapsulé.

## Évolutions prévues

- Invitations par courriel et réinitialisation de mot de passe.
- Export PDF serveur et signature électronique.
- Versionnement explicite des dossiers (historique des instantanés).
- Import d'une architecture depuis un fichier (JSON, CSV).
- Couverture IVDR et articulation complète avec le règlement IA.
- Connecteur EUDAMED et génération de la documentation technique.
