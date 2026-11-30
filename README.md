# Tage Mage — Entraînement

Site d’entraînement au Tage Mage (épreuve de calcul / raisonnement), en français, pensé d’abord pour le téléphone.
100 % statique (HTML, CSS, JavaScript) : aucun serveur, aucune dépendance, publiable tel quel sur GitHub Pages.

## Les modules

| Module | Types d’exercices |
|---|---|
| 🧮 **Épreuve mixte** | toutes les notions mélangées, comme le sous-test Calcul (15 questions / 20 min) |
| 🔢 **Dénombrement** | 19 types (détail ci-dessous) |
| ％ **Pourcentages** | prendre t % d’un nombre, taux d’évolution, évolutions successives, évolution réciproque, valeur de départ (hausse, remise, TVA), proportions et part d’une part, points de pourcentage, taux moyen |
| 🚆 **Vitesses, distances, débits** | d = v × t, conversions (km/h ↔ m/s, heures décimales), vitesse moyenne (aller-retour, étapes), croisement et rattrapage, courant / vent / tapis roulant, trains et tunnels, robinets et débits, travail en commun, horaires |
| 🎲 **Probabilités** | deux dés, urnes, tirages sans remise, épreuves répétées, « au moins un », réunion A ou B (cartes, multiples), comités et loto, arbres pondérés, probabilités conditionnelles |
| ½ **Fractions et calcul** | sommes, produits et quotients, priorités et fractions étagées, parts successives, comparer et encadrer, fractions ↔ décimaux ↔ %, puissances et racines, proportionnalité |
| ⚖️ **Équations et inéquations** | premier degré, systèmes (tarifs, têtes et pattes), mises en équation (âges, partages…), second degré (somme/produit des racines, Δ), inéquations, identités remarquables et calcul mental, substitution et composées, équations avec puissances |
| ⚙️ **Barycentre et moyennes** | moyenne simple et note manquante, coefficients, moyenne de groupes, mélanges et dilutions, barycentre, ajout/retrait d’une valeur, médiane et étendue, barycentre inverse (retrouver une répartition) |

Chaque module a sa page **Méthode** (formules, code couleur, pièges, valeurs à connaître), son **entraînement libre** (par type ou au hasard), sa **série chronométrée** et ses **statistiques**. Chaque question propose 5 réponses dont les fausses sont construites sur les **pièges classiques**, et la correction explique comment **reconnaître la situation**, détaille le calcul et donne souvent une **méthode plus rapide**.

### Détail du module Dénombrement

- **19 types d’exercices** générés au hasard (chiffres, contextes et prénoms différents à chaque fois) :
  - **Puissance n^k** : codes, digicodes, cadenas, tirages avec remise, identifiants lettres + chiffres, QCM et sondages, répartitions (boîtes, clubs, hôtels), sous-ensembles (2ⁿ) ;
  - **Factorielle n!** : ranger des livres, files d’attente, ordres de passage, rangement par blocs ;
  - **Arrangement A(n, k)** : podium, tiercé et quinté dans l’ordre, tirage successif sans remise, bureau (président, trésorier…), chaises, drapeaux, nombres à chiffres distincts ;
  - **Combinaison C(n, k)** : comités, délégations, tiercé dans le désordre, tirage simultané, cartes, loterie, poignées de main (y compris « on a compté N poignées, combien de personnes ? »), comités mixtes, menus, chemins sur quadrillage, diagonales, segments, triangles ;
  - **Anagrammes** avec lettres (ou chiffres) répétées ;
  - **Cas spéciaux** : table ronde et colliers, « au moins un » (complémentaire), côte à côte / séparés, matchs (simple, aller-retour, poules, élimination directe), messages.
- **QCM à 5 réponses** rangées par ordre croissant. Les mauvaises réponses sont construites sur les **pièges classiques** (base et exposant inversés, oubli de diviser par k!, arrangement au lieu de combinaison, oubli du ×2 dans un bloc, double comptage dans « au moins un »…). Quand tu tombes dans un piège, la correction te dit lequel.
- **Correction** après chaque réponse avec la **méthode des 3 questions** (un élément peut-il revenir ? l’ordre compte-t-il ? place-t-on tout le monde ?), un **code couleur par formule** et le calcul détaillé.
- **Série chronométrée** : 15 questions en 20 minutes, barème Tage Mage (+4 / −1 / 0, note sur 60), correction après chaque question ou à la fin.
- **Statistiques** par type d’exercice (localStorage) : taux de réussite, temps moyen, 10 dernières réponses, **points faibles** et **série ciblée** sur ces points faibles.
- Une page **Méthode** (arbre de décision, formules, cas spéciaux, valeurs à connaître).

## Lancer en local

Les modules ES ne se chargent pas en ouvrant `index.html` directement (file://). Lance un petit serveur :

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Publier sur GitHub Pages

Settings → Pages → *Source : Deploy from a branch* → branche `main`, dossier `/ (root)` → *Save*.

Adresse du site : **https://oahonoukoun-collab.github.io/Tage-mage-entra-nement-/**

Chaque push sur `main` republie le site automatiquement (1 à 2 minutes).

## Tests

```bash
npm test     # Node 18+ ; aucune installation nécessaire
```

Pour chaque type d’exercice, les tests génèrent des centaines de questions et **recalculent la bonne réponse par une méthode indépendante** des générateurs :
- Dénombrement : énumération explicite (codes, permutations, sous-ensembles, anagrammes…) ;
- Probabilités : énumération de tout l’univers (couples de dés, séquences, mains de cartes, populations fictives) ;
- Pourcentages, Vitesses, Moyennes : simulation (on applique réellement les évolutions, on fait avancer les mobiles) ou recherche numérique de la valeur qui vérifie l’énoncé ;
- Équations : recherche exhaustive des entiers solutions ; Fractions : arithmétique rationnelle indépendante (BigInt).

Ils vérifient aussi que chaque QCM a 5 propositions distinctes, une seule juste, des pièges expliqués et une correction complète. Ils tournent automatiquement sur GitHub (Actions).

## Structure

```
index.html
css/style.css
js/app.js                      routeur + vues (accueil, module, entraînement, série, stats, méthode)
js/core/                       code commun à tous les modules
  rng.js                       aléatoire reproductible (graine)
  math.js                      factorielle, puissance, A(n,k), C(n,k), multinomial
  frac.js                      fractions exactes
  qcm.js                       construction des 5 réponses (pièges + valeurs proches) et formats
                               de réponse (entier, décimal, %, fraction, durée, heure)
  correction.js                rendu générique des corrections et des fiches méthode
  gen.js                       petits outils pour écrire les générateurs
  storage.js                   statistiques et séries (localStorage)
  format.js                    affichage des nombres à la française, fractions, durées
js/modules/index.js            registre des modules + épreuve mixte
js/modules/<module>/           un dossier par module (generators.js + index.js)
tests/                         tests (node --test)
```

## Ajouter un module

1. Créer `js/modules/<id>/generators.js` : chaque type d’exercice a un `generate(rng)` qui renvoie
   `{ statement, answer, format, distractors: [{ value, trap }], params, correction: { family, recognize, steps, fast?, tip? } }`.
   `format` décrit la réponse (`FMT.pct()`, `FMT.frac()`, `FMT.duree()`… dans `js/core/gen.js`).
2. Créer `js/modules/<id>/index.js` qui exporte le module :
   ```js
   export const monModule = {
     id: 'mon-module', title: 'Mon module', icon: '📐', description: '…',
     families: { … },                          // { label, formula, when, color }
     types: TYPES,
     renderCorrection: makeRenderCorrection(FAMILIES),   // js/core/correction.js
     renderMethod() { return '<html>'; },
   };
   ```
3. L’ajouter à `MODULES` dans `js/modules/index.js` (il rejoint automatiquement l’épreuve mixte).
4. Écrire `tests/<id>.test.js` avec un vérificateur indépendant par type, puis `checkModule(module, VERIFIERS)` (voir `tests/helpers.js`).

Série, statistiques, points faibles, épreuve mixte et interface fonctionnent alors automatiquement pour le nouveau module.
