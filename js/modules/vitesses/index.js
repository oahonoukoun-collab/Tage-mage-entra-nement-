// Module « Vitesses, distances, débits ».
import { TYPES } from './generators.js';
import { makeRenderCorrection, familyGrid } from '../../core/correction.js';

export const FAMILIES = {
  dvt: {
    label: 'd = v × t',
    formula: 'd = v × t ; v = d / t ; t = d / v',
    when: 'Toujours, avec des unités cohérentes (km, h, km/h ou m, s, m/s).',
    color: 'blue',
  },
  conversion: {
    label: 'Conversions',
    formula: 'km/h ÷ 3,6 = m/s ; 0,1 h = 6 min ; 1 m³ = 1 000 L',
    when: 'Dès que les unités de l’énoncé ne sont pas cohérentes.',
    color: 'orange',
  },
  moyenne: {
    label: 'Vitesse moyenne',
    formula: 'v<sub>moy</sub> = distance totale / temps total',
    when: 'Plusieurs étapes, aller-retour (≠ moyenne des vitesses !).',
    color: 'violet',
  },
  relatif: {
    label: 'Vitesses relatives',
    formula: 'l’un vers l’autre : v₁ + v₂ ; même sens : v₂ − v₁',
    when: 'Croisement, rattrapage, deux mobiles.',
    color: 'green',
  },
  courant: {
    label: 'Courant, vent, tapis',
    formula: 'avec : v + c ; contre : v − c',
    when: 'Bateau sur une rivière, avion et vent, tapis roulant.',
    color: 'cyan',
  },
  longueur: {
    label: 'Objets longs',
    formula: 'distance = L<sub>train</sub> + L<sub>à franchir</sub>',
    when: 'Train qui franchit un tunnel, un pont, un autre train.',
    color: 'yellow',
  },
  debit: {
    label: 'Débits et travail',
    formula: '1/T = 1/T₁ + 1/T₂ (les débits s’additionnent)',
    when: 'Robinets, pompes, personnes qui travaillent ensemble.',
    color: 'pink',
  },
  proportion: {
    label: 'Proportionnalité',
    formula: 'ouvriers × durée = constante',
    when: 'Ouvriers, machines : on ramène à « 1 ouvrier pendant 1 jour ».',
    color: 'lime',
  },
  horaire: {
    label: 'Horaires',
    formula: 'arrivée = départ + durée',
    when: 'Heures de départ et d’arrivée.',
    color: 'indigo',
  },
};

function renderMethod() {
  return `
    <h2>La base : d = v × t</h2>
    <div class="card">
      <ul class="plain">
        <li>Toujours vérifier les <b>unités</b> : km avec h et km/h ; m avec s et m/s.</li>
        <li><b>2 h 15 min = 2,25 h</b> (et non 2,15 h) : minutes ÷ 60.</li>
        <li><b>1,4 h = 1 h 24 min</b> (et non 1 h 40) : partie décimale × 60.</li>
        <li>km/h → m/s : <b>÷ 3,6</b> ; m/s → km/h : <b>× 3,6</b>.</li>
      </ul>
    </div>
    <h2>Les formules et leur couleur</h2>
    ${familyGrid(FAMILIES)}
    <h2>Les pièges classiques</h2>
    <div class="card">
      <ul class="plain">
        <li><b>Moyenne des vitesses</b> : aller à 60, retour à 40 → 48 km/h (et non 50). On divise la distance totale par le temps total.</li>
        <li><b>Croisement</b> : on additionne les vitesses ; <b>rattrapage</b> : on les soustrait.</li>
        <li><b>Train et tunnel</b> : ne pas oublier la longueur du train.</li>
        <li><b>Robinets</b> : 3 h et 6 h ensemble → 2 h (on additionne les débits 1/3 + 1/6 = 1/2), ni 4 h 30 ni 9 h.</li>
        <li><b>Ouvriers</b> : 2 fois plus d’ouvriers → 2 fois moins de temps (proportionnalité inverse).</li>
      </ul>
    </div>
    <h2>À connaître par cœur</h2>
    <div class="card">
      <table class="facts">
        <tr><th>min</th><td>6</td><td>12</td><td>15</td><td>20</td><td>24</td><td>30</td><td>36</td><td>45</td></tr>
        <tr><th>h</th><td>0,1</td><td>0,2</td><td>0,25</td><td>1/3</td><td>0,4</td><td>0,5</td><td>0,6</td><td>0,75</td></tr>
      </table>
      <table class="facts">
        <tr><th>km/h</th><td>18</td><td>36</td><td>54</td><td>72</td><td>90</td><td>108</td></tr>
        <tr><th>m/s</th><td>5</td><td>10</td><td>15</td><td>20</td><td>25</td><td>30</td></tr>
      </table>
    </div>`;
}

export const vitesses = {
  id: 'vitesses',
  title: 'Vitesses, distances, débits',
  icon: '🚆',
  description: 'd = v × t, conversions, vitesse moyenne, croisements, trains, robinets et travail en commun.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection: makeRenderCorrection(FAMILIES),
  renderMethod,
};
