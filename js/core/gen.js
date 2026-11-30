// Petits outils partagés par les générateurs d'exercices.
import { Frac } from './frac.js';
import { fmtNum, fracHtml, fmtDuree, fmtHeure } from './format.js';

export const step = (html, family) => ({ html, family });

/** Nombre à la française (au plus 2 décimales par défaut) */
export const N = (x, dec = 2) => fmtNum(x instanceof Frac ? x.n / x.d : x, dec);
/** Pourcentage : 12.5 → « 12,5 % » */
export const P = (x, dec = 2) => `${N(x, dec)} %`;
/** Pourcentage signé : 12 → « +12 % », −4 → « −4 % » */
export const PS = (x, dec = 2) => `${x > 0 ? '+' : ''}${N(x, dec)} %`;
/** Montant : 12.5 → « 12,5 € » */
export const E = (x) => `${N(x)} €`;
/** Valeur avec unité */
export const U = (x, unit, dec = 2) => `${N(x, dec)} ${unit}`;
/** Fraction empilée (accepte Frac ou entier) */
export const fr = (x) => fracHtml(Frac.from(x));
/** « 6/36 = 1/6 » (en gras le résultat simplifié ; pas de répétition si déjà irréductible) */
export function frEq(n, d) {
  const f = new Frac(n, d);
  return f.n === n && f.d === d ? `<b>${fracHtml(f)}</b>` : `${fmtNum(n, 0)}/${fmtNum(d, 0)} = <b>${fracHtml(f)}</b>`;
}
export const D = fmtDuree;
export const H = fmtHeure;

/** Écrit un nombre entre parenthèses s'il est négatif : −3 → « (−3) » */
export const par = (x) => (x < 0 ? `(${N(x)})` : N(x));

/** Coefficient multiplicateur d'un taux en % : 20 → 1,2 ; −15 → 0,85 */
export const cm = (t) => Frac.from(t).div(100).add(1);

/** Rejoue fn jusqu'à obtenir un résultat non nul (tirage avec contraintes). */
export function retry(fn, max = 5000) {
  for (let i = 0; i < max; i++) {
    const out = fn();
    if (out !== null && out !== undefined && out !== false) return out;
  }
  throw new Error('Tirage impossible : contraintes trop fortes');
}

/** Valeur décimale exacte (≤ dec décimales) d'une Frac, ou null. */
export function dec(f, d = 2) {
  return Frac.from(f).toDecimal(d);
}

export const NAMES = [
  'Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo', 'Inès', 'Jules',
  'Karim', 'Léa', 'Malik', 'Nora', 'Oscar', 'Paul', 'Rania', 'Sami', 'Théo', 'Yasmine',
];

/** Monome signé pour écrire une expression : (3, 'x', true) → « + 3x », (−1, 'x') → « −x » */
export function term(coef, v = '', first = false) {
  if (coef === 0) return '';
  const abs = Math.abs(coef);
  const body = v && abs === 1 ? v : `${N(abs)}${v}`;
  if (first) return coef < 0 ? `−${body}` : body;
  return coef < 0 ? ` − ${body}` : ` + ${body}`;
}

/** Écrit a·x + b proprement (« 3x − 2 », « −x + 5 », « 7 ») */
export function lin(a, b, v = 'x') {
  const s = term(a, v, true) + (a === 0 ? term(b, '', true) : term(b));
  return s || '0';
}

export const FMT = {
  num: (o = {}) => ({ kind: 'num', decimals: 2, ...o }),
  pct: (o = {}) => ({ kind: 'num', decimals: 2, unit: '%', ...o }),
  pctSigned: (o = {}) => ({ kind: 'num', decimals: 2, unit: '%', signed: true, positive: false, allowZero: true, ...o }),
  eur: (o = {}) => ({ kind: 'num', decimals: 2, unit: '€', ...o }),
  unit: (unit, o = {}) => ({ kind: 'num', decimals: 2, unit, ...o }),
  int: (o = {}) => ({ kind: 'num', decimals: 0, integer: true, ...o }),
  intSigned: (o = {}) => ({ kind: 'num', decimals: 0, integer: true, positive: false, allowZero: true, ...o }),
  frac: (o = {}) => ({ kind: 'frac', ...o }),
  proba: (o = {}) => ({ kind: 'frac', max: 1, ...o }),
  duree: () => ({ kind: 'duree' }),
  heure: () => ({ kind: 'heure' }),
};
