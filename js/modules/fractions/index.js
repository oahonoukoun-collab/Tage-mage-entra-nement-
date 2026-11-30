// Module « Fractions et calcul ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  addition: {
    label: 'Somme de fractions',
    formula: 'a/b + c/d = (a·d + c·b) / (b·d) — ou avec le PPCM',
    when: 'Additions, soustractions : toujours un dénominateur commun.',
    color: 'blue',
  },
  produit: {
    label: 'Produit / quotient',
    formula: 'a/b × c/d = ac/bd ; a/b ÷ c/d = a/b × d/c',
    when: 'Multiplications, divisions, « fraction d’une fraction ».',
    color: 'violet',
  },
  priorite: {
    label: 'Priorités',
    formula: '( ) puis × ÷ puis + −',
    when: 'Expressions mélangées, fractions étagées (de l’intérieur vers l’extérieur).',
    color: 'orange',
  },
  part: {
    label: 'Parts successives',
    formula: 'reste = (1 − p₁) × (1 − p₂)',
    when: '« Puis une part de ce qui reste », capacité d’un réservoir…',
    color: 'green',
  },
  comparaison: {
    label: 'Comparaison',
    formula: 'a/b &lt; c/d ⇔ a × d &lt; c × b',
    when: 'Ranger, trouver la plus grande, encadrer.',
    color: 'pink',
  },
  conversion: {
    label: 'Écritures d’un nombre',
    formula: 'a/b = a ÷ b ; × 100 pour un pourcentage',
    when: 'Passer d’une fraction à un décimal ou à un pourcentage, et inversement.',
    color: 'cyan',
  },
  puissance: {
    label: 'Puissances et racines',
    formula: 'aⁿ × aᵐ = aⁿ⁺ᵐ ; a⁻ⁿ = 1/aⁿ ; √(a²) = a',
    when: 'Exposants, bases 2/4/8 ou 3/9/27, racines de décimaux.',
    color: 'yellow',
  },
  proportion: {
    label: 'Proportionnalité',
    formula: 'on ramène à l’unité, puis on multiplie',
    when: 'Prix, recettes, échelles, consommation.',
    color: 'lime',
  },
};

function renderMethod() {
  return `
    <h2>Les réflexes de calcul</h2>
    <div class="card">
      <ul class="plain">
        <li><b>Simplifier avant de multiplier</b> : 4/9 × 15/8 = (4 × 15)/(9 × 8) → barre 4 et 8, 3 et 15 → 5/6.</li>
        <li><b>Dénominateur commun</b> : le PPCM, pas forcément le produit (1/6 + 1/4 → dénominateur 12).</li>
        <li><b>Diviser par une fraction</b> = multiplier par son inverse.</li>
        <li><b>« Une part du reste »</b> : on multiplie les fractions qui restent.</li>
        <li><b>Comparer</b> : produit en croix, ou écart à 1 (7/8 et 8/9 : il manque 1/8 contre 1/9 → 8/9 est plus grand).</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>À connaître par cœur</h2>
    <div class="card">
      <table class="facts">
        <tr><th>Fraction</th><td>1/8</td><td>3/8</td><td>5/8</td><td>1/16</td><td>1/20</td><td>1/25</td><td>1/40</td></tr>
        <tr><th>Décimal</th><td>0,125</td><td>0,375</td><td>0,625</td><td>0,0625</td><td>0,05</td><td>0,04</td><td>0,025</td></tr>
      </table>
      <table class="facts">
        <tr><th>n</th><td>2⁵</td><td>2⁶</td><td>2⁷</td><td>2¹⁰</td><td>3⁴</td><td>3⁵</td><td>5⁴</td></tr>
        <tr><th>valeur</th><td>32</td><td>64</td><td>128</td><td>1 024</td><td>81</td><td>243</td><td>625</td></tr>
      </table>
      <table class="facts">
        <tr><th>n²</th><td>11² = 121</td><td>12² = 144</td><td>13² = 169</td><td>14² = 196</td><td>15² = 225</td></tr>
      </table>
    </div>`;
}

export const fractions = {
  id: 'fractions',
  title: 'Fractions et calcul',
  icon: '½',
  description: 'Opérations, priorités, parts successives, comparaisons, conversions, puissances, proportionnalité.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
