# GUIDM — Guide du dispositif médical

Outil d'aide à la qualification, à la délimitation du périmètre et à la classification des logiciels de santé au regard du **règlement (UE) 2017/745** (MDR) et des guides du **MDCG**.

> **Outil pédagogique, sans valeur réglementaire.** Les résultats constituent une aide au raisonnement. Ils ne remplacent ni l'analyse du fabricant, ni l'avis d'un organisme notifié, ni celui d'une autorité compétente. Aucune donnée réelle de patient ou d'entreprise ne doit être saisie.

## Ce que fait l'outil

1. **Destination** — recensement des revendications (notice, site, boutiques, plaquettes) et contrôle de leur cohérence avec les fonctions.
2. **Qualification** — appréciation de la finalité médicale **module par module**, y compris l'accessoire (art. 2(2)) et le logiciel qui pilote un dispositif (annexe VIII, 3.3).
3. **Périmètre** — séparation des modules du dispositif médical, des fonctions non médicales nécessaires à son fonctionnement et des modules hors périmètre, avec les interfaces.
4. **Classification** — règle 11 (branches a, b, c), grille importance / gravité de la MDCG 2019-11, règles 15 et 22, règle d'application 3.5 (la plus stricte).
5. **Conséquences** — procédure d'évaluation de la conformité, intervention ou non d'un organisme notifié, obligations du fabricant, jalons.
6. **Rapport** — document imprimable avec réponses, raisonnement, sources citées, zones grises et visa.
7. **Analyse d'une fiche** — coller la fiche remise : l'outil en extrait les revendications et l'architecture, propose les faits module par module, puis le moteur applique seul la qualification, le périmètre et la classification. Les extraits et incertitudes restent visibles et modifiables.

Fonctionnalités produit : espace multi-organisation, comptes et rôles, fiche produit, gestion des modules et des revendications, analyse automatique d'une fiche (IA si une clé est configurée, lecture déterministe sinon), dossiers enregistrés et repris, finalisation avec instantané, réouverture, journal d'audit, bibliothèque réglementaire sourcée.

## Démarrage

```bash
npm install
npm run dev
# http://localhost:3000
```

Compte de démonstration (créé au premier accès) :

| Adresse | Mot de passe |
| --- | --- |
| `demo@guidm.fr` | `Guidm2026!` |

La base locale est créée dans `.data/guidm.db` (SQLite via `node:sqlite`, Node ≥ 22.5). En production Cloudflare, la même couche SQL utilise la liaison D1 `DB`.

### Analyse automatique (optionnelle)

Sans clé, l'outil reste utilisable : la fiche est lue par un extracteur déterministe, qui signale ses incertitudes. Pour activer l'analyse par IA, définir côté serveur :

```bash
ANTHROPIC_API_KEY=...
GUIDM_AI_MODEL=claude-sonnet-5-5
# Si la clé Anthropic est stockée dans OPENAI_API_KEY :
# GUIDM_AI_PROVIDER=anthropic
```

La clé n'est jamais envoyée au navigateur ni journalisée. Le modèle ne décide pas de la classe : il produit des faits structurés, que le moteur réglementaire qualifie. Un échec du service IA bascule automatiquement sur la lecture déterministe et l'affiche dans le dossier.

Autres commandes :

```bash
npm run typecheck   # TypeScript strict
npm test            # 25 cas : moteur et analyse de fiche (Vitest)
npm run build       # build Next.js
```

## Architecture

```
src/
  app/
    page.tsx                     site public
    login/ register/             authentification
    app/                         espace authentifié (layout + garde de session)
      page.tsx                   tableau de bord
      produits/                  inventaire, création, fiche produit
      evaluations/               dossiers, atelier, rapport imprimable
      bibliotheque/              règles et sources
      equipe/                    membres et journal
    actions/                     server actions (auth, produits, dossiers, équipe)
  components/                    coquille, badges, sources, impression
  lib/
    engine/                      moteur réglementaire pur et testé
    analysis/                    extraction de fiche (IA ou déterministe)
    db/                          schéma et adaptateur SQLite / D1
    auth/                        mots de passe PBKDF2, sessions, gardes
    data.ts                      dépôts et construction des entrées du moteur
    bootstrap.ts                 locataire de démonstration
    library.ts                   contenu de la bibliothèque
```

Le moteur (`src/lib/engine`) est **pur** : aucune dépendance au framework ni à la base. Il reçoit un `AssessmentInput` typé et renvoie un `AssessmentResult` complet. C'est ce qui permet de le tester exhaustivement et de le réutiliser (CLI, API, import).

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) pour le détail des briques et du schéma.

## Logique réglementaire

- Qualification : article 2(1) et 2(2), critères de la MDCG 2019-11 (stockage, recherche simple, communication et compression sans perte ne qualifient pas à eux seuls).
- Règles d'application : 3.1 (destination), 3.2 (accessoire), 3.3 (pilotage / logiciel indépendant), 3.5 (règle la plus stricte), 3.7 (information décisive).
- Classification : règle 11 et grille MDCG annexe III, règle 15, règle 22. La classe du produit est la plus élevée des modules du périmètre.
- Conséquences : article 52 et annexes IX / XI, obligations des articles 10, 15, 19, 20, 27, 29, 61, 83, 87.

Chaque étape produit des `Step` avec `sourceIds`. Le rapport restitue les extraits. Voir [docs/REGLES-ET-SOURCES.md](docs/REGLES-ET-SOURCES.md).

## Sécurité et données

- Mots de passe : PBKDF2-HMAC-SHA256, 100 000 itérations (plafond de WebCrypto sur Cloudflare Workers), sel aléatoire de 16 octets.
- Sessions : jeton aléatoire de 32 octets, seul son SHA-256 est stocké ; cookie `httpOnly`, `sameSite=lax`, `secure` en production ; expiration à 30 jours.
- Cloisonnement : toutes les lectures et écritures sont filtrées par `org_id`. Les identifiants fournis par le client ne sont jamais utilisés seuls.
- Rôles : `admin` (membres, renommage de l'organisation) et `member`.
- Journal : connexions, produits, modules, dossiers, membres.
- Clé d'analyse : lue uniquement côté serveur (`ANTHROPIC_API_KEY` ou `OPENAI_API_KEY`), jamais exposée au navigateur ni journalisée.
- Aucune donnée de santé réelle : l'outil ne collecte que des descriptions de produits logiciels.

## Tests

`src/lib/engine/assess.test.ts` couvre 19 situations du moteur : aide au diagnostic, surveillance vitale, tri aux urgences, boucle fermée, dispositif piloté, accessoire, logiciel de communication, application de fertilité, module non qualifiant, fonction nécessaire, revendications incohérentes, IA, IVDR, périmètre partiel et classement en classe I. `src/lib/analysis/analysis.test.ts` ajoute 6 cas sur la lecture Rythmo/Pilulo, l'appel Anthropic simulé et la normalisation des faits extraits. Les attendus sont justifiés dans [docs/TESTS.md](docs/TESTS.md).

```bash
npm test
```

## Déploiement

L'application est prévue pour **Cloudflare Workers** via OpenNext et **D1** (la couche SQL est compatible SQLite). La préparation et le déploiement sont décrits dans [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md).

## Limites connues

- Le moteur ne traite pas l'IVDR au-delà de l'orientation : un produit de diagnostic in vitro est signalé et sort du parcours MDR.
- Les règles 9, 10, 12 et 13 ne sont mobilisées qu'indirectement, par la classe du dispositif piloté. Un logiciel embarqué dans un dispositif matériel doit être classé avec ce dispositif.
- L'analyse de l'IA ne remplace pas l'évaluation de conformité au règlement (UE) 2024/1689.
- Pas d'envoi de courriel : les comptes créés par un administrateur supposent une communication du mot de passe temporaire hors de l'outil.
- L'extracteur déterministe est volontairement prudent : il peut manquer une formulation implicite ou mal découper une architecture atypique. Les points à vérifier sont affichés.
- Les données de démonstration sont fictives.

## Licence et cadre

Projet pédagogique du Master SNPS — 2IS, Université de Picardie Jules Verne, 2026-2027. Les textes cités restent la propriété de leurs éditeurs et la référence opposable.
