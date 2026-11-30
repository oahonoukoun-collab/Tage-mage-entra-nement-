// Module « Équations et inéquations ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  lineaire: {
    label: 'Premier degré',
    formula: 'ax + b = c ⇔ x = (c − b) / a',
    when: 'On développe, on regroupe les x d’un côté, les nombres de l’autre.',
    color: 'blue',
  },
  systeme: {
    label: 'Systèmes',
    formula: 'combinaison ou substitution',
    when: 'Deux inconnues, deux informations (tarifs, têtes et pattes…).',
    color: 'violet',
  },
  probleme: {
    label: 'Mise en équation',
    formula: 'choisir x, traduire chaque phrase',
    when: 'Âges, entiers consécutifs, partages, « le triple d’un nombre »…',
    color: 'green',
  },
  second: {
    label: 'Second degré',
    formula: 'S = −b/a ; P = c/a ; Δ = b² − 4ac',
    when: 'Somme/produit des solutions sans résoudre, solution unique (Δ = 0).',
    color: 'orange',
  },
  inequation: {
    label: 'Inéquations',
    formula: '× ou ÷ par un négatif ⇒ on change le sens',
    when: 'Plus grand/petit entier solution, nombre d’entiers dans un intervalle.',
    color: 'pink',
  },
  identite: {
    label: 'Identités remarquables',
    formula: '(a ± b)² = a² ± 2ab + b² ; a² − b² = (a − b)(a + b)',
    when: 'Calcul mental (103², 47 × 53), x + 1/x, a + b et ab connus.',
    color: 'cyan',
  },
  substitution: {
    label: 'Substitution',
    formula: 'remplacer, avec des parenthèses autour des négatifs',
    when: 'f(−3), composées, expression multiple d’une expression connue.',
    color: 'yellow',
  },
  exposant: {
    label: 'Puissances',
    formula: 'aˣ = aʸ ⇔ x = y ; (aᵏ)ˣ = aᵏˣ',
    when: 'On ramène les deux membres à la même base.',
    color: 'lime',
  },
};

function renderMethod() {
  return `
    <h2>Les réflexes</h2>
    <div class="card">
      <ul class="plain">
        <li><b>Tester les réponses</b> : au Tage Mage, remplacer x par chaque proposition est souvent plus rapide que résoudre.</li>
        <li>En passant un terme de l’autre côté, il <b>change de signe</b> ; en divisant une inéquation par un négatif, elle <b>change de sens</b>.</li>
        <li>Second degré : la somme et le produit des solutions se lisent directement (S = −b/a, P = c/a).</li>
        <li>(−3)² = 9 mais −3² = −9 : toujours des parenthèses autour d’un négatif.</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>Les pièges classiques</h2>
    <div class="card">
      <ul class="plain">
        <li>3(x − 2) = 3x − 6 (et non 3x − 2).</li>
        <li>x/2 + x/3 = 5x/6 (et non x/5).</li>
        <li>(a + b)² ≠ a² + b² : il manque 2ab. 103² = 10 000 + 600 + 9 = 10 609.</li>
        <li>−2x &lt; 6 ⇔ x &gt; −3 (le sens change).</li>
        <li>4ˣ = 2ˣ⁺³ : on écrit 4ˣ = 2²ˣ, puis 2x = x + 3.</li>
      </ul>
    </div>`;
}

export const equations = {
  id: 'equations',
  title: 'Équations et inéquations',
  icon: '⚖️',
  description: 'Premier et second degré, systèmes, mises en équation, inéquations, identités, puissances.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
