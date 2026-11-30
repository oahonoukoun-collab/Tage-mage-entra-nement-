// Module « Dénombrement ».
// Un module expose : id, title, icon, description, families, types, renderCorrection, renderMethod.
import { TYPES } from './generators.js';

export const FAMILIES = {
  puissance: {
    label: 'Puissance',
    formula: 'n<sup>k</sup>',
    when: 'Un élément peut revenir (et l’ordre compte).',
  },
  factorielle: {
    label: 'Factorielle',
    formula: 'n! = n × (n−1) × … × 1',
    when: 'Pas de répétition, l’ordre compte, on place tout le monde.',
  },
  arrangement: {
    label: 'Arrangement',
    formula: 'A(n, k) = n × (n−1) × … (k facteurs) = n! / (n−k)!',
    when: 'Pas de répétition, l’ordre compte, on ne place que k éléments.',
  },
  combinaison: {
    label: 'Combinaison',
    formula: 'C(n, k) = A(n, k) / k! = n! / (k! (n−k)!)',
    when: 'Pas de répétition, l’ordre ne compte pas.',
  },
  anagramme: {
    label: 'Anagramme',
    formula: 'n! / (a! × b! × …)',
    when: 'On place tout le monde, mais certains éléments sont identiques.',
  },
  special: {
    label: 'Cas particulier',
    formula: 'Complémentaire, bloc, rotation…',
    when: 'Au moins un, côte à côte, table ronde, tournois.',
  },
};

const QUESTIONS = [
  ['repetition', 'Un élément peut-il revenir ?'],
  ['ordre', 'L’ordre compte-t-il ?'],
  ['tous', 'Place-t-on tout le monde ?'],
];

function badge(v) {
  if (v === true) return '<span class="yn yn-yes">Oui</span>';
  if (v === false) return '<span class="yn yn-no">Non</span>';
  return '<span class="yn yn-na">—</span>';
}

export function familyChip(fam, text) {
  const f = FAMILIES[fam];
  return `<span class="chip fam-${fam}">${text ?? f.label}</span>`;
}

function renderCorrection(q) {
  const c = q.correction;
  const fam = FAMILIES[c.family];
  const method = QUESTIONS.map(
    ([key, label], i) => `
      <li class="mq">
        <div class="mq-head"><span class="mq-num">${i + 1}</span><span class="mq-label">${label}</span>${badge(c.method[key]?.v)}</div>
        <div class="mq-why">${c.method[key]?.why ?? ''}</div>
      </li>`,
  ).join('');
  const steps = c.steps
    .map((s) => `<li class="step ${s.family ? `fam-border-${s.family}` : ''}">${s.family ? familyChip(s.family) : ''}<span>${s.html}</span></li>`)
    .join('');
  return `
    <section class="method">
      <h3>La méthode en 3 questions</h3>
      <ol class="mq-list">${method}</ol>
      <div class="formula fam-bg-${c.family}">
        <div class="formula-name">⇒ ${fam.label}</div>
        <div class="formula-expr">${fam.formula}</div>
      </div>
    </section>
    <section class="steps">
      <h3>Calcul</h3>
      <ol class="step-list">${steps}</ol>
      ${c.tip ? `<p class="tip">💡 ${c.tip}</p>` : ''}
    </section>`;
}

/** Fiche méthode (page « Méthode ») */
function renderMethod() {
  const fams = Object.entries(FAMILIES)
    .map(
      ([id, f]) => `
      <div class="card fam-border-${id}">
        ${familyChip(id)}
        <div class="formula-expr">${f.formula}</div>
        <p class="muted">${f.when}</p>
      </div>`,
    )
    .join('');
  return `
    <h2>Les 3 questions à se poser</h2>
    <div class="card tree">
      <p><b>1. Un élément peut-il revenir ?</b> (répétition, remise)</p>
      <p class="branch">Oui → ${familyChip('puissance', 'n<sup>k</sup>')}</p>
      <p class="branch">Non → question 2</p>
      <p><b>2. L’ordre compte-t-il ?</b> (places, rôles, classement, « successivement »)</p>
      <p class="branch">Non → ${familyChip('combinaison', 'C(n, k)')}</p>
      <p class="branch">Oui → question 3</p>
      <p><b>3. Place-t-on tout le monde ?</b></p>
      <p class="branch">Oui → ${familyChip('factorielle', 'n!')} (et ${familyChip('anagramme', 'n!/(a!b!…)')} si des éléments sont identiques)</p>
      <p class="branch">Non → ${familyChip('arrangement', 'A(n, k)')}</p>
    </div>
    <h2>Les formules et leur couleur</h2>
    <div class="fam-grid">${fams}</div>
    <h2>Les cas spéciaux</h2>
    <div class="card">
      <ul class="plain">
        <li><b>Table ronde</b> : (n − 1)! ; collier qu’on peut retourner : (n − 1)!/2.</li>
        <li><b>« Au moins un »</b> : Tout − Aucun.</li>
        <li><b>Côte à côte</b> : on colle en bloc → 2 × (n − 1)! en ligne. <b>Séparés</b> : Tout − côte à côte.</li>
        <li><b>Matchs simples / poignées de main</b> : C(n, 2). <b>Aller-retour / messages</b> : n(n − 1).</li>
        <li><b>Élimination directe</b> : n − 1 matchs.</li>
        <li><b>Diagonales</b> d’un polygone à n côtés : C(n, 2) − n = n(n − 3)/2.</li>
        <li><b>Chemins</b> sur un quadrillage (a pas droite, b pas haut) : C(a + b, a).</li>
        <li><b>Mots-clés</b> : « ET » → ×, « OU » → +. « Simultanément » → combinaison ; « successivement sans remise » → arrangement ; « avec remise » → puissance.</li>
      </ul>
    </div>
    <h2>À connaître par cœur</h2>
    <div class="card">
      <table class="facts">
        <tr><th>n</th><td>3</td><td>4</td><td>5</td><td>6</td><td>7</td><td>8</td></tr>
        <tr><th>n!</th><td>6</td><td>24</td><td>120</td><td>720</td><td>5 040</td><td>40 320</td></tr>
        <tr><th>2<sup>n</sup></th><td>8</td><td>16</td><td>32</td><td>64</td><td>128</td><td>256</td></tr>
        <tr><th>C(n, 2)</th><td>3</td><td>6</td><td>10</td><td>15</td><td>21</td><td>28</td></tr>
      </table>
    </div>`;
}

export const denombrement = {
  id: 'denombrement',
  title: 'Dénombrement',
  icon: '🔢',
  description: 'Puissances, factorielles, arrangements, combinaisons, anagrammes et cas spéciaux.',
  families: FAMILIES,
  types: TYPES,
  renderCorrection,
  renderMethod,
};
