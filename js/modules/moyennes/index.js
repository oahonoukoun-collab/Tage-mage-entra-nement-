// Module « Barycentre et moyennes ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  simple: {
    label: 'Moyenne simple',
    formula: 'moyenne = somme / effectif ⇔ somme = moyenne × effectif',
    when: 'Note manquante, valeur ajoutée ou retirée : on raisonne sur les sommes.',
    color: 'blue',
  },
  ponderee: {
    label: 'Moyenne pondérée',
    formula: 'Σ(valeur × poids) / Σ poids',
    when: 'Coefficients, groupes d’effectifs différents, quantités différentes.',
    color: 'violet',
  },
  melange: {
    label: 'Mélanges',
    formula: 'concentration = quantité de soluté / volume total',
    when: 'Mélanges de solutions, dilution, mélange de produits à prix différents.',
    color: 'cyan',
  },
  barycentre: {
    label: 'Barycentre',
    formula: 'x<sub>G</sub> = Σ aᵢ xᵢ / Σ aᵢ ; a × GA = b × GB',
    when: 'Points pondérés, et « barycentre inverse » pour retrouver une répartition.',
    color: 'orange',
  },
  position: {
    label: 'Médiane et étendue',
    formula: 'médiane = valeur du milieu de la série rangée ; étendue = max − min',
    when: 'Indicateurs de position et de dispersion.',
    color: 'pink',
  },
};

function renderMethod() {
  return `
    <h2>Les réflexes</h2>
    <div class="card">
      <ul class="plain">
        <li>Une moyenne cache une <b>somme</b> : somme = moyenne × effectif. Presque tous les exercices se résolvent en repassant par les sommes.</li>
        <li><b>Moyenne des moyennes</b> : juste seulement si les groupes ont le même effectif.</li>
        <li>La moyenne globale est toujours <b>plus proche</b> de celle du groupe le plus nombreux.</li>
        <li><b>Méthode des écarts</b> : pour 98, 103, 101, 97, 106, on fait la moyenne des écarts à 100 (−2, +3, +1, −3, +6 → +1) : 101.</li>
        <li><b>Médiane</b> : toujours ranger la série d’abord.</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>La règle des mélanges (barycentre inverse)</h2>
    <div class="card">
      <p>Filles : 14 de moyenne, garçons : 11, classe : 12,8. La proportion de filles est l’écart (12,8 − 11) rapporté à l’écart total (14 − 11) : 1,8 / 3 = <b>60 %</b>.</p>
      <p class="muted">Même logique pour un mélange de cafés à 12 €/kg et 18 €/kg vendu 15 €/kg : autant de chaque.</p>
    </div>`;
}

export const moyennes = {
  id: 'moyennes',
  title: 'Barycentre et moyennes',
  icon: '⚙️',
  description: 'Moyennes simples et pondérées, groupes, mélanges, barycentre, médiane.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
