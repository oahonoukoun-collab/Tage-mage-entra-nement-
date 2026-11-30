// Module « Probabilités ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  simple: {
    label: 'Cas favorables / cas possibles',
    formula: 'P = favorables / possibles (issues équiprobables)',
    when: 'Un seul tirage, deux dés, une urne : on compte.',
    color: 'blue',
  },
  independant: {
    label: 'Indépendance (ET)',
    formula: 'P(A et B) = P(A) × P(B)',
    when: 'Lancers répétés, tirages avec remise.',
    color: 'violet',
  },
  tirage: {
    label: 'Tirages successifs',
    formula: 'on multiplie le long d’une branche, on additionne les branches',
    when: 'Tirages sans remise : l’urne change après chaque tirage.',
    color: 'pink',
  },
  contraire: {
    label: 'Événement contraire',
    formula: 'P(au moins un) = 1 − P(aucun)',
    when: '« Au moins un », « au moins deux le même »…',
    color: 'orange',
  },
  union: {
    label: 'Réunion (OU)',
    formula: 'P(A ou B) = P(A) + P(B) − P(A et B)',
    when: '« A ou B » quand les deux peuvent arriver ensemble.',
    color: 'green',
  },
  denombrement: {
    label: 'Avec dénombrement',
    formula: 'P = C(favorables) / C(n, k)',
    when: 'Tirages simultanés : comités, mains de cartes, loto.',
    color: 'cyan',
  },
  arbre: {
    label: 'Probabilités totales',
    formula: 'P(B) = P(A) × P(B | A) + P(Ā) × P(B | Ā)',
    when: 'Deux étapes (choix d’une urne, d’une machine, météo…).',
    color: 'yellow',
  },
  conditionnel: {
    label: 'Probabilité conditionnelle',
    formula: 'P(A | B) = P(A et B) / P(B)',
    when: '« On sait que… », « parmi les… », « sachant que… ».',
    color: 'lime',
  },
};

function renderMethod() {
  return `
    <h2>Les réflexes</h2>
    <div class="card">
      <ul class="plain">
        <li>Identifier des <b>issues équiprobables</b> : avec deux dés, les 36 couples (pas les 11 sommes).</li>
        <li><b>ET</b> (indépendants ou à la suite) → on multiplie. <b>OU</b> (incompatibles) → on additionne.</li>
        <li><b>Au moins un</b> → 1 − P(aucun).</li>
        <li><b>Simultanément</b> → combinaisons ; <b>successivement sans remise</b> → arbre, l’urne change.</li>
        <li><b>Sachant que</b> → on réduit l’univers aux cas où l’information est vraie.</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>Les pièges classiques</h2>
    <div class="card">
      <ul class="plain">
        <li>« Somme = 7 avec deux dés » vaut 6/36 = 1/6, pas 1/11.</li>
        <li>« Au moins un 6 en 2 lancers » vaut 11/36, pas 2/6 (le double 6 serait compté deux fois).</li>
        <li>« Une boule de chaque couleur » : ne pas oublier les deux ordres.</li>
        <li>P(A | B) ≠ P(B | A) : 30 % des femmes sont cadres ≠ 30 % des cadres sont des femmes.</li>
        <li>Un jeu de 32 cartes : 4 couleurs × 8 valeurs (7, 8, 9, 10, V, D, R, A) ; 12 figures.</li>
      </ul>
    </div>
    <h2>Deux dés : nombre de couples par somme</h2>
    <div class="card">
      <table class="facts">
        <tr><th>Somme</th><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td><td>7</td><td>8</td><td>9</td><td>10</td><td>11</td><td>12</td></tr>
        <tr><th>Couples</th><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td><td>5</td><td>4</td><td>3</td><td>2</td><td>1</td></tr>
      </table>
    </div>`;
}

export const probabilites = {
  id: 'probabilites',
  title: 'Probabilités',
  icon: '🎲',
  description: 'Dés, urnes, cartes, tirages avec ou sans remise, contraire, arbres, conditionnelles.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
