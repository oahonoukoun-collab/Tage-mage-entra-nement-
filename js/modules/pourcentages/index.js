// Module « Pourcentages ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  part: {
    label: 'Part d’un tout',
    formula: 't % de N = N × t / 100 ; proportion = partie / tout',
    when: '« t % de… », « quel pourcentage représente… », une part d’une part (on multiplie).',
    color: 'green',
  },
  coef: {
    label: 'Coefficient multiplicateur',
    formula: '+t % ⇔ × (1 + t/100) ; −t % ⇔ × (1 − t/100)',
    when: 'Toute hausse ou baisse : on la remplace par une multiplication.',
    color: 'violet',
  },
  taux: {
    label: 'Taux d’évolution',
    formula: 'taux = (V<sub>arrivée</sub> − V<sub>départ</sub>) / V<sub>départ</sub>',
    when: 'On connaît les deux valeurs et on cherche le pourcentage de variation.',
    color: 'blue',
  },
  successif: {
    label: 'Évolutions successives',
    formula: 'CM<sub>global</sub> = CM<sub>1</sub> × CM<sub>2</sub> × …',
    when: 'Plusieurs hausses/baisses à la suite : on multiplie, on n’additionne jamais les taux.',
    color: 'orange',
  },
  reciproque: {
    label: 'Évolution réciproque',
    formula: 'CM<sub>retour</sub> = 1 / CM',
    when: '« Pour revenir à la valeur de départ… »',
    color: 'pink',
  },
  initial: {
    label: 'Valeur de départ',
    formula: 'V<sub>départ</sub> = V<sub>arrivée</sub> ÷ CM',
    when: '« Après une hausse / une remise / la TVA, ça coûte… ; combien avant ? »',
    color: 'cyan',
  },
  points: {
    label: 'Points de pourcentage',
    formula: 'écart en points = b − a ; variation en % = (b − a) / a',
    when: 'Quand la grandeur est elle-même un pourcentage (taux de chômage, part de marché…).',
    color: 'yellow',
  },
  moyen: {
    label: 'Taux moyen',
    formula: '(CM<sub>moyen</sub>)<sup>n</sup> = CM<sub>global</sub>',
    when: '« Taux annuel moyen » sur plusieurs années.',
    color: 'lime',
  },
};

function renderMethod() {
  return `
    <h2>Le réflexe : le coefficient multiplicateur</h2>
    <div class="card">
      <p>Toute évolution en % se traduit par une <b>multiplication</b> :</p>
      <ul class="plain">
        <li>hausse de 20 % → × 1,2 ; hausse de 5 % → × 1,05 ; hausse de 100 % → × 2</li>
        <li>baisse de 20 % → × 0,8 ; baisse de 5 % → × 0,95 ; baisse de 50 % → × 0,5</li>
        <li>Plusieurs évolutions → on <b>multiplie</b> les coefficients (+10 % puis +10 % = × 1,21 = +21 %).</li>
        <li>Retrouver la valeur de départ → on <b>divise</b> par le coefficient (jamais « on retire t % »).</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>Les pièges classiques</h2>
    <div class="card">
      <ul class="plain">
        <li><b>Additionner des taux successifs</b> : +20 % puis −20 % ≠ 0 %, c’est × 1,2 × 0,8 = × 0,96 → −4 %.</li>
        <li><b>Diviser par la mauvaise valeur</b> : un taux se calcule toujours par rapport à la valeur de <b>départ</b>.</li>
        <li><b>Retirer t % pour revenir en arrière</b> : après +25 %, il faut −20 % (et non −25 %) pour revenir.</li>
        <li><b>Points ≠ %</b> : un taux qui passe de 8 % à 10 % augmente de 2 points, mais de 25 %.</li>
        <li><b>Taux moyen</b> : +21 % en 2 ans, c’est +10 % par an (1,1² = 1,21), pas +10,5 %.</li>
      </ul>
    </div>
    <h2>À connaître par cœur</h2>
    <div class="card">
      <table class="facts">
        <tr><th>Fraction</th><td>1/2</td><td>1/3</td><td>1/4</td><td>1/5</td><td>1/8</td><td>3/4</td><td>2/3</td></tr>
        <tr><th>%</th><td>50</td><td>33,3</td><td>25</td><td>20</td><td>12,5</td><td>75</td><td>66,7</td></tr>
      </table>
      <table class="facts">
        <tr><th>Évolution</th><td>−20 %</td><td>−25 %</td><td>−50 %</td><td>+25 %</td><td>+50 %</td><td>+100 %</td></tr>
        <tr><th>Réciproque</th><td>+25 %</td><td>+33,3 %</td><td>+100 %</td><td>−20 %</td><td>−33,3 %</td><td>−50 %</td></tr>
      </table>
    </div>`;
}

export const pourcentages = {
  id: 'pourcentages',
  title: 'Pourcentages',
  icon: '％',
  description: 'Coefficients multiplicateurs, évolutions successives et réciproques, proportions, points.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
