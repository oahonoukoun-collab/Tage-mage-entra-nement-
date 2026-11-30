// Module Pourcentages : chaque réponse est recalculée indépendamment, en flottants,
// par simulation (on applique réellement les évolutions à une valeur) ou par recherche
// numérique (dichotomie), sans réutiliser les formules des générateurs.
import { pourcentages } from '../js/modules/pourcentages/index.js';
import { checkModule } from './helpers.js';

/** Résout f(x) = 0 par dichotomie sur [lo, hi] (f monotone). */
function solve(f, lo, hi) {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (Math.sign(fm) === Math.sign(flo)) {
      lo = mid;
      flo = fm;
    } else hi = mid;
  }
  return (lo + hi) / 2;
}

const apply = (v, rates) => rates.reduce((x, t) => x + (x * t) / 100, v);

const VERIFIERS = {
  'pct-de': (p) => {
    if (p.kind === 'direct') return (p.n * p.t) / 100;
    if (p.kind === 'chaine') return (((p.n * p.t2) / 100) * p.t1) / 100;
    return p.p - (p.p * p.t) / 100; // remise
  },
  'pct-taux': (p) => ((p.vf - p.vi) / p.vi) * 100,
  'pct-successifs': (p) => (apply(10000, p.evs) / 10000 - 1) * 100,
  // taux x tel qu'appliquer t puis x ramène au départ
  'pct-reciproque': (p) => solve((x) => apply(100, [p.t, x]) - 100, -99.99, 5000),
  'pct-initial': (p) => {
    if (p.kind === 'ecart') {
      const old = solve((v) => (v * p.t) / 100 - p.d, 0, 1e6);
      return old + p.d;
    }
    return solve((v) => apply(v, [p.t]) - p.vf, 0, 1e6);
  },
  'pct-part': (p) => {
    if (p.kind === 'ratio') return (p.a / p.b) * 100;
    if (p.kind === 'partPart') return (((10000 * p.p1) / 100) * p.p2) / 100 / 100;
    if (p.kind === 'mix') {
      const total = 10000;
      const cadres = (total * p.p) / 100;
      const speak = (cadres * p.a) / 100 + ((total - cadres) * p.b) / 100;
      return (speak / total) * 100;
    }
    // effectif : on cherche le plus petit total entier qui colle à l'énoncé
    for (let T = 1; T < 100000; T++) {
      const men = (T * p.p) / 100;
      if (Number.isInteger(men) && T - men - men === p.diff) return T;
    }
    return null;
  },
  'pct-points': (p) => {
    if (p.kind === 'points') return p.b - p.a;
    if (p.kind === 'relatif') return ((p.b - p.a) / p.a) * 100;
    return apply(p.a, [p.t]);
  },
  'pct-moyen': (p) => solve((x) => apply(1, Array(p.n).fill(x)) - (1 + p.total / 100), -99.99, 1000),
};

checkModule(pourcentages, VERIFIERS);
