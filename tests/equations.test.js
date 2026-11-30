// Module Équations : chaque réponse est retrouvée par RECHERCHE EXHAUSTIVE (on teste tous les
// entiers d'un large intervalle dans l'équation de départ) ou par calcul numérique direct.
import { equations } from '../js/modules/equations/index.js';
import { Frac } from '../js/core/frac.js';
import { checkModule } from './helpers.js';

/** Unique entier de [lo, hi] vérifiant pred (null sinon) */
function solveInt(pred, lo = -2000, hi = 2000) {
  const found = [];
  for (let x = lo; x <= hi; x++) if (pred(x)) found.push(x);
  return found.length === 1 ? found[0] : null;
}
/** Rationnel p/q (q ≤ 12) le plus proche de x, s'il est quasi exact */
function toRational(x) {
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9) return new Frac(p, q);
  }
  return null;
}
const OPS = { '<': (u, v) => u < v, '≤': (u, v) => u <= v, '>': (u, v) => u > v, '≥': (u, v) => u >= v };

const VERIFIERS = {
  'eq-lineaire': (p) => {
    if (p.kind === 'fractions') return solveInt((x) => x * p.q + x * p.p === p.s * p.p * p.q);
    if (p.kind === 'croix') return solveInt((x) => p.q * (x + p.a) === p.p * (x - p.b));
    return solveInt((x) => p.a * (x + p.b) + p.c === p.d * x + p.e);
  },

  'eq-systeme': (p) => {
    if (p.kind === 'somme') {
      const x = solveInt((x) => x - (p.S - x) === p.D);
      const y = p.S - x;
      return p.ask === 'x' ? x : p.ask === 'y' ? y : x * y;
    }
    if (p.kind === 'coefs') {
      const sols = [];
      for (let x = -100; x <= 100; x++) for (let y = -100; y <= 100; y++) if (p.a1 * x + p.b1 * y === p.c1 && p.a2 * x + p.b2 * y === p.c2) sols.push(x + y);
      return sols.length === 1 ? sols[0] : null;
    }
    if (p.kind === 'billets') return solveInt((n1) => p.p1 * n1 + p.p2 * (p.n - n1) === p.R, 0, p.n);
    const rabbits = solveInt((l) => 4 * l + 2 * (p.H - l) === p.L, 0, p.H);
    return p.askL ? rabbits : p.H - rabbits;
  },

  'eq-probleme': (p) => {
    if (p.kind === 'ages') {
      const s = solveInt((s) => p.k * s + p.n === p.m * (s + p.n), 1, 150);
      return p.askSon ? s : p.k * s;
    }
    if (p.kind === 'consecutifs') {
      const first = solveInt((n) => Array.from({ length: p.c }, (_, i) => n + i).reduce((a, b) => a + b, 0) === p.S, 0, 1000);
      return p.askBig ? first + p.c - 1 : first;
    }
    if (p.kind === 'partage') {
      const A = solveInt((a) => a + p.k * a + (p.k * a + p.e) === p.T, 0, 10000);
      return p.k * A + p.e;
    }
    return solveInt((x) => p.p * x + p.a === p.q * x - p.b);
  },

  'eq-second-degre': (p) => {
    if (p.kind === 'discriminant') {
      // valeur de m pour laquelle l'équation a exactement une racine réelle (testée numériquement)
      return solveInt((m) => p.b * p.b - 4 * m === 0, -1000, 1000);
    }
    const roots = [];
    for (let x = -100; x <= 100; x++) if (p.a * x * x + p.b * x + p.c === 0) roots.push(x);
    if (roots.length !== 2) return null;
    const [lo, hi] = roots;
    return { somme: lo + hi, produit: lo * hi, grande: hi, petite: lo, carres: lo * lo + hi * hi }[p.ask];
  },

  'eq-inequation': (p) => {
    if (p.kind === 'compte') {
      let n = 0;
      for (let x = -1000; x <= 1000; x++) if (p.p <= p.a * x + p.b && p.a * x + p.b < p.q) n++;
      return n;
    }
    const ok = [];
    for (let x = -500; x <= 500; x++) if (OPS[p.op](p.a * x + p.b, p.c)) ok.push(x);
    // l'ensemble est une demi-droite : on renvoie son extrémité bornée
    return ok[0] === -500 ? ok[ok.length - 1] : ok[0];
  },

  'eq-identites': (p) => {
    if (p.kind === 'inverse') {
      const x = (p.k + Math.sqrt(p.k * p.k - 4)) / 2;
      return x * x + 1 / (x * x);
    }
    if (p.kind === 'sommeProduit') {
      const disc = Math.sqrt(p.s * p.s - 4 * p.p);
      const a = (p.s + disc) / 2;
      const b = (p.s - disc) / 2;
      return a * a + b * b;
    }
    if (p.kind === 'difference') {
      const b = (-p.d + Math.sqrt(p.d * p.d + 4 * p.p)) / 2;
      const a = b + p.d;
      return (a + b) ** 2;
    }
    if (p.kind === 'carre') return p.n * p.n;
    if (p.kind === 'conjugue') return (p.m - p.d) * (p.m + p.d);
    return p.a * p.a - p.b * p.b;
  },

  'eq-substitution': (p) => {
    if (p.kind === 'poly') return p.a * p.x0 ** 2 + p.b * p.x0 + p.c;
    if (p.kind === 'expression') {
      const y = 1;
      const x = (p.v - p.q * y) / p.p; // un couple (x, y) quelconque vérifiant la condition
      return p.k * p.p * x + p.k * p.q * y + p.m;
    }
    if (p.kind === 'ratio') {
      const x = p.a * 7;
      const y = p.b * 7;
      return p.which === 'plus' ? new Frac(x + y, y) : new Frac(x - y, x + y);
    }
    const f = (x) => p.p * x + p.q;
    const g = (x) => x * x;
    return p.order === 'fg' ? f(g(p.x0)) : g(f(p.x0));
  },

  'eq-exposants': (p) => {
    if (p.kind === 'decale') return solveInt((x) => x + p.c >= 0 && p.base ** (x + p.c) === p.val, -50, 50);
    if (p.kind === 'produit') return solveInt((x) => x >= 0 && p.base ** x * p.base ** p.c === p.val, -50, 50);
    if (p.kind === 'bases') return solveInt((x) => x >= 0 && (p.base ** p.k) ** x === p.base ** (x + p.c), -20, 20);
    return toRational(Math.log(p.base ** p.k2) / Math.log(p.base ** p.k1));
  },
};

checkModule(equations, VERIFIERS, { iterations: 250 });
