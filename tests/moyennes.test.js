// Module Moyennes : chaque réponse est recalculée en construisant explicitement la série
// (liste de toutes les valeurs, de tous les élèves…) ou par recherche numérique de la valeur
// qui vérifie la condition de l'énoncé.
import { moyennes } from '../js/modules/moyennes/index.js';
import { checkModule } from './helpers.js';

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const repeat = (v, n) => Array(n).fill(v);
const close = (u, v) => Math.abs(u - v) < 1e-9;
/** valeur x de [lo, hi] (pas step) vérifiant pred, unique */
function scan(pred, lo, hi, step) {
  const out = [];
  for (let i = 0; lo + i * step <= hi + 1e-9; i++) {
    const x = Math.round((lo + i * step) * 1e6) / 1e6;
    if (pred(x)) out.push(x);
  }
  return out.length === 1 ? out[0] : null;
}
/** dichotomie : f monotone sur [lo, hi], f(x) = 0 */
function solve(f, lo, hi) {
  const up = f(lo) < f(hi);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0 === up) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
function median(a) {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

const VERIFIERS = {
  'moy-simple': (p) => {
    if (p.kind === 'moyenne') return mean(p.vals);
    if (p.kind === 'serie') return mean(Array.from({ length: p.b - p.a + 1 }, (_, i) => p.a + i));
    return scan((x) => close(mean([...p.notes, x]), p.target), 0, 20, 0.5);
  },

  'moy-ponderee': (p) => {
    if (p.kind === 'prix') return mean([...repeat(p.p1, p.q1), ...repeat(p.p2, p.q2)]);
    // une note de coefficient c compte comme c notes identiques
    const expand = (notes, coefs) => notes.flatMap((n, i) => repeat(n, coefs[i]));
    if (p.kind === 'notes') return mean(expand(p.notes, p.coefs));
    return scan((x) => close(mean([...expand(p.notes, p.coefs), ...repeat(x, p.c0)]), p.target), 0, 20, 0.5);
  },

  'moy-groupes': (p) => {
    if (p.kind === 'globale') return mean([...repeat(p.m1, p.n1), ...repeat(p.m2, p.n2)]);
    if (p.kind === 'trois') return mean(p.ns.flatMap((n, i) => repeat(p.ms[i], n)));
    return scan((m2) => close(mean([...repeat(p.m1, p.n1), ...repeat(m2, p.n - p.n1)]), p.g), 0, 20, 0.01);
  },

  'moy-melange': (p) => {
    if (p.kind === 'concentration') return (((p.V1 * p.c1) / 100 + (p.V2 * p.c2) / 100) / (p.V1 + p.V2)) * 100;
    if (p.kind === 'dilution') {
      const sugar = (p.V * p.c1) / 100;
      return solve((w) => p.c2 / 100 - sugar / (p.V + w), 0, 1e4);
    }
    return solve((x) => (p.Q * p.p1 + x * p.p2) / (p.Q + x) - p.p, 0, 1e4);
  },

  'moy-barycentre': (p) => {
    if (p.kind === 'abscisse') return mean(p.xs.flatMap((x, i) => repeat(x, p.ws[i])));
    if (p.kind === 'segment') return solve((g) => p.a * g - p.b * (p.L - g), 0, p.L);
    return solve((m) => m * p.GB - p.a * p.AG, 0, 1e4);
  },

  'moy-modif': (p) => {
    if (p.kind === 'ajout') return mean([...repeat(p.m, p.n), p.v]);
    if (p.kind === 'retrait') return p.n * p.m - (p.n - 1) * p.m2;
    if (p.kind === 'remplace') return mean([...repeat(p.a, p.n - 1), p.n * p.a - (p.n - 1) * p.a - p.x + p.y]);
    const base = Array.from({ length: p.n }, (_, i) => p.m + (i % 2 ? 3 : -3) * (i === p.n - 1 && p.n % 2 ? 0 : 1));
    return mean(base.map((x) => (p.add ? x + p.k : x * p.k)));
  },

  'moy-mediane': (p) => {
    if (p.kind === 'etendue') return Math.max(...p.vals) - Math.min(...p.vals);
    if (p.kind === 'compare') return mean(p.vals) - median(p.vals);
    return median(p.vals);
  },

  'moy-proportions': (p) => {
    if (p.kind === 'pct') return solve((x) => (p.mf * x + p.mg * (100 - x)) / 100 - p.g, 0, 100);
    if (p.kind === 'effectif') return scan((nf) => close(mean([...repeat(p.mf, nf), ...repeat(p.mg, p.total - nf)]), p.g), 0, p.total, 1);
    return solve((x) => (p.pa * x + p.pe * (100 - x)) / 100 - p.m, 0, 100);
  },
};

checkModule(moyennes, VERIFIERS);
