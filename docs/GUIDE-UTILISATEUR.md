# Guide utilisateur

## Se connecter

Ouvrir `/login`. Le compte de démonstration (`demo@guidm.fr` / `Guidm2026!`) donne accès à une organisation fictive, **MediSoft Labs**, contenant quatre produits et un dossier finalisé.

Pour un usage propre : `/register` crée une organisation et son administrateur.

## Décrire un produit

1. **Produits → Nouveau produit**.
2. Renseigner le nom, le fabricant, la version et surtout la **destination revendiquée**. Reprendre la formulation de la notice, du site ou de la boutique d'applications : c'est elle qui fonde la qualification.
3. Cocher, le cas échéant, diagnostic in vitro, fonction de mesure, stérilité.
4. Sur la fiche produit, ajouter les **modules** : une brique fonctionnelle par ligne, y compris les fonctions administratives. Décrire ce que fait le module, pour qui, avec quelles entrées et sorties.
5. Ajouter les **revendications** : support (notice, site, boutique, plaquette), référence, formulation exacte, nature médicale ou non. Plusieurs formulations contradictoires doivent être signalées.

## Conduire un dossier

1. Depuis la fiche produit, cliquer **Nouveau dossier**. Une référence `GUIDM-AAAA-NNNN` est attribuée.
2. Pour chaque module, remplir le questionnaire :
   - **Rôle** : autonome, pilotage, accessoire, nécessaire au DM, hors finalité.
   - **Finalité** : diagnostic, thérapie, surveillance, prévention, traitement, autre, aucune.
   - **Destination précise** : une phrase qui décrit l'apport du module.
   - **Action sur les données** : stockage, recherche, communication, compression, analyse, interprétation, recommandation.
   - **Importance** : l'information éclaire, conduit fortement ou détermine la décision. « Aucune décision médicale » pour un module de classe I.
   - **Gravité** : atteinte possible si la décision est erronée.
   - **Caractéristiques** : surveillance, paramètres vitaux, danger immédiat, boucle fermée, contraception, IA.
   - **Classe pilotée** et **interfaces** lorsqu'elles s'appliquent.
3. Enregistrer chaque module. Le panneau de droite se met à jour : classe, périmètre, complétude, zones grises.
4. Compléter les modules manquants. La complétude signale les informations attendues ; elle n'est pas un critère réglementaire, seulement un contrôle de cohérence.
5. **Finaliser le dossier** lorsque la destination du produit et tous les modules sont renseignés au minimum. La finalisation fige un instantané.

## Lire le résultat

- **Classe** : classe retenue pour le produit, la plus élevée des modules du périmètre.
- **Qualification** : verdict par module (dispositif médical, accessoire, pilotage, nécessaire, hors périmètre, IVDR).
- **Périmètre** : trois colonnes — dans le périmètre, nécessaire au fonctionnement, hors périmètre — et les interfaces.
- **Conséquences** : procédure de conformité, organisme notifié ou non, obligations, jalons.
- **Zones grises** : deux lectures sourcées et une recommandation.
- **Sources** : chaque règle citée avec son article et un extrait.

## Produire le rapport

Depuis un dossier, **Voir le rapport**. Le rapport reprend l'identification, les revendications, les réponses, le raisonnement, le périmètre, la classification, les conséquences, les zones grises, les sources et un bloc de visa. Le bouton **Imprimer le rapport** ouvre l'impression du navigateur (mise en page A4, navigation masquée).

Un dossier non finalisé produit un **aperçu** signalé comme tel. Un dossier finalisé produit le rapport correspondant à l'instantané : une modification ultérieure du produit ne le réécrit pas. Pour intégrer les modifications, rouvrir le dossier et le finaliser de nouveau.

## Gérer l'équipe

**Équipe et journal** :

- un administrateur ajoute un membre avec un mot de passe temporaire (aucun courriel n'est envoyé) ;
- il peut changer un rôle ou retirer un membre ;
- tous les membres consultent le journal des actions.

## Bonnes pratiques

- Décrire les modules **avant** de rédiger les revendications : un écart se voit mieux.
- Ne pas confondre « le logiciel ne fait pas de diagnostic » et « le professionnel reste décideur » : les deux comptent, mais la destination et la gravité de l'erreur déterminent la classe.
- Conserver la version des supports examinés (notice, site) dans la référence de la revendication.
- En cas de zone grise, documenter l'arbitrage et le faire valider par l'organisme notifié avant le dépôt.
- Ne jamais saisir de données de patient : GUIDM ne qualifie que des produits logiciels.
