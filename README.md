# Tage Mage — Entraînement

Site d’entraînement au Tage Mage (épreuve de calcul / raisonnement), en français, pensé d’abord pour le téléphone.
100 % statique (HTML, CSS, JavaScript) : aucun serveur, aucune dépendance, publiable tel quel sur GitHub Pages.

## Module disponible : Dénombrement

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

Pour chaque type d’exercice, les tests génèrent 300 questions et **recomptent la bonne réponse par force brute** (énumération explicite de tous les codes, permutations, sous-ensembles, dispositions circulaires, anagrammes…), sans réutiliser les formules des générateurs. Ils vérifient aussi que chaque QCM a 5 propositions distinctes, une seule juste, et une correction complète. Ils tournent automatiquement sur GitHub (Actions).

## Structure

```
index.html
css/style.css
js/app.js                      routeur + vues (accueil, module, entraînement, série, stats, méthode)
js/core/                       code commun à tous les modules
  rng.js                       aléatoire reproductible (graine)
  math.js                      factorielle, puissance, A(n,k), C(n,k), multinomial
  qcm.js                       construction des 5 réponses (pièges + valeurs proches)
  storage.js                   statistiques et séries (localStorage)
  format.js                    affichage des nombres à la française
js/modules/index.js            registre des modules
js/modules/denombrement/       module Dénombrement (générateurs + correction)
tests/                         tests (node --test)
```

## Ajouter un module (pourcentages, vitesses, probabilités, fractions…)

1. Créer `js/modules/<id>/index.js` qui exporte :
   ```js
   export const pourcentages = {
     id: 'pourcentages', title: 'Pourcentages', icon: '％', description: '…',
     families: { … },                         // code couleur
     types: [{ id, label, family, generate(rng) { return { statement, answer, distractors, params, correction }; } }],
     renderCorrection(question) { return '<html>'; },
     renderMethod() { return '<html>'; },     // facultatif
   };
   ```
2. L’ajouter à `MODULES` dans `js/modules/index.js`.
3. Écrire `tests/<id>.test.js` qui vérifie chaque réponse générée.

Série, statistiques, points faibles et interface fonctionnent alors automatiquement pour le nouveau module.
