# Déploiement

GUIDM n'exige aucune variable d'environnement obligatoire. Sans clé d'analyse, l'outil utilise la lecture déterministe des fiches. Une clé IA est optionnelle ; elle ne doit jamais être placée dans le code, dans le navigateur ou dans un fichier versionné.

## Clé d'analyse IA (optionnelle)

Configurer les secrets dans l'environnement déployé (Freebuff Sites → Secrets), puis redéployer :

| Variable | Rôle |
| --- | --- |
| `ANTHROPIC_API_KEY` | clé Anthropic, lue uniquement côté serveur |
| `GUIDM_AI_MODEL` | modèle, par défaut `claude-sonnet-5-5` |
| `GUIDM_AI_PROVIDER=anthropic` | à définir si la clé Anthropic est stockée dans `OPENAI_API_KEY` |
| `GUIDM_AI_BASE_URL` | endpoint Anthropic alternatif, facultatif |

Sans ces variables, la page d'analyse affiche le mode déterministe. Si l'appel échoue (clé absente, modèle refusé, réseau), le dossier est quand même créé et l'avertissement est visible dans l'atelier. Pour un modèle Anthropic différent, ajuster `GUIDM_AI_MODEL` sans modifier le code.

## Option 1 — Cloudflare Workers + D1 (recommandé)

L'application est compatible avec le runtime Workers : aucune dépendance native, aucun serveur Node requis, accès base par la liaison D1 `DB`.

1. Créer le projet d'hébergement et une base D1 liée sous le nom **`DB`**. Ajouter, si nécessaire, la clé d'analyse dans les secrets de l'environnement.
2. Préparer le build Next.js pour Workers (adaptateur OpenNext). Le script de préparation génère un manifeste de déploiement et une configuration Wrangler locale.
3. Déployer le manifeste produit.
4. Vérifier sur l'URL générée : page publique, connexion, création d'un produit, dossier, rapport.
5. Le schéma est créé automatiquement au premier accès (instructions `CREATE TABLE IF NOT EXISTS`). Le locataire de démonstration est créé une seule fois, lorsque la base ne contient aucun utilisateur.

Avec les outils Freebuff Sites :

```
sites_create          → identifiant du site
sites_add_storage     → kind: d1, name: DB, environnement: preview
sites_prepare_next    → build + manifestPath
sites_deploy          → manifestPath, environnement: preview
```

Puis inspecter `sites_inspect` pour confirmer l'état `published` avant de communiquer l'adresse.

### Points de vigilance Workers

- `node:sqlite` n'est jamais importé sur Workers : la détection D1 est tentée d'abord, puis l'adaptateur local prend le relais.
- Les server actions utilisent `crypto.subtle` (PBKDF2) et `crypto.randomUUID`, disponibles dans Workers.
- Les cookies de session sont `secure` lorsque `NODE_ENV=production` : l'URL doit être en HTTPS.
- La base D1 est isolée par environnement (preview / production). Les données de démonstration y sont créées séparément.
- WebCrypto sur Workers plafonne PBKDF2 à **100 000 itérations** : au-delà, `deriveBits` échoue avec `NotSupportedError`. Le code utilise donc 100 000 itérations, y compris pour le locataire de démonstration.

### Déploiement actuel (prévisualisation)

- URL : https://site-bf067f5159744951a61a27733ebccded.freebuff.page
- Next.js 16.4.5, adaptateur `@opennextjs/cloudflare` 1.20.12, liaison D1 `DB`.
- Environnement `preview` publié ; la base est isolée de la production.

## Option 2 — Serveur Node / VPS / Docker

```bash
npm ci
npm run build
npm start        # 0.0.0.0:3000
```

La base est un fichier SQLite dans `.data/guidm.db`. Monter ce répertoire sur un volume persistant et le sauvegarder.

Derrière un reverse proxy, conserver HTTPS pour que le cookie `secure` soit accepté.

## Sauvegarde et restauration

- SQLite : arrêter l'écriture, copier `.data/guidm.db` (et `-wal` / `-shm` le cas échéant).
- D1 : utiliser les mécanismes de sauvegarde de la plateforme.

## Mise à jour du schéma

Le schéma est additif et idempotent. Pour une évolution :

1. ajouter l'instruction `CREATE TABLE IF NOT EXISTS` ou `ALTER TABLE` correspondante dans `src/lib/db/schema.ts` (par exemple `analysis_runs` pour l'analyse de fiche) ;
2. tester sur une copie de base ;
3. redéployer. Les instructions sont rejouées au démarrage et ignorées si déjà appliquées.

## Contrôles après déploiement

- [ ] Page publique accessible, mention « Outil pédagogique, sans valeur réglementaire ».
- [ ] Connexion avec le compte de démonstration, puis déconnexion.
- [ ] Création d'un produit et d'un module.
- [ ] Ouverture d'un dossier, enregistrement d'un module, résultat mis à jour.
- [ ] Analyse d'une fiche : création du dossier, extraits visibles, mode IA ou déterministe affiché.
- [ ] Finalisation, rapport imprimable, sources présentes.
- [ ] Cloisonnement : un second compte ne voit pas les produits du premier.
- [ ] Journal : les actions apparaissent dans « Équipe et journal ».
