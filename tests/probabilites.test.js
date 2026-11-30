// Module Probabilités : chaque réponse est recalculée par ÉNUMÉRATION EXPLICITE de l'univers
// (tous les couples de dés, toutes les séquences, tous les tirages, tout le jeu de cartes,
// une population fictive…), avec des prédicats réécrits ici, sans réutiliser les générateurs.
import { probabilites } from '../js/modules/probabilites/index.js';
import { Frac } from '../js/core/frac.js';
import { checkModule } from './helpers.js';

const ratio = (fav, tot) => new Frac(fav, tot);

/** Toutes les suites de longueur n à valeurs dans [0, base) */
function tuples(base, n) {
  const out = [];
  const rec = (t) => {
    if (t.length === n) return void out.push(t.slice());
    for (let i = 0; i < base; i++) {
      t.push(i);
      rec(t);
      t.pop();
    }
  };
  rec([]);
  return out;
}
/** Toutes les parties à k éléments de [0, n) */
function subsets(n, k) {
  const out = [];
  const rec = (start, t) => {
    if (t.length === k) return void out.push(t.slice());
    for (let i = start; i < n; i++) {
      t.push(i);
      rec(i + 1, t);
      t.pop();
    }
  };
  rec(0, []);
  return out;
}
const count = (arr, pred) => arr.filter(pred).length;
/** probabilité sur un univers équiprobable */
const prob = (univ, pred) => ratio(count(univ, pred), univ.length);

function dice(f = 6) {
  return tuples(f, 2).map(([a, b]) => [a + 1, b + 1]);
}

const DICE = {
  sumEq: (k) => ([a, b]) => a + b === k,
  sumGe: (k) => ([a, b]) => a + b >= k,
  double: () => ([a, b]) => a === b,
  prodPair: () => ([a, b]) => (a * b) % 2 === 0,
  auMoins: (k) => ([a, b]) => a === k || b === k,
  ecart: (k) => ([a, b]) => Math.abs(a - b) === k,
};
const COND = {
  double: ([a, b]) => a === b,
  auMoins6: ([a, b]) => a === 6 || b === 6,
  premierPair: ([a]) => a % 2 === 0,
};
const condPred = (x) => (typeof x === 'string' ? COND[x] : DICE[x.k](x.v));

function makeDeck(size) {
  const values = size === 32 ? ['7', '8', '9', '10', 'V', 'D', 'R', 'A'] : ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'];
  const cards = [];
  for (const suit of ['♠', '♥', '♦', '♣']) for (const v of values) cards.push({ v, suit });
  return cards;
}
const CARD = {
  roi: (c) => c.v === 'R',
  as: (c) => c.v === 'A',
  dame: (c) => c.v === 'D',
  figure: (c) => c.v === 'V' || c.v === 'D' || c.v === 'R',
  coeur: (c) => c.suit === '♥',
  pique: (c) => c.suit === '♠',
  rouge: (c) => c.suit === '♥' || c.suit === '♦',
};

/** urne : liste de couleurs */
const urn = (counts) => counts.flatMap((c, i) => Array(c).fill(i));

const VERIFIERS = {
  'proba-de': (p) => prob(dice(p.f), DICE[p.kind](p.k)),

  'proba-urne': (p) => {
    if (p.kind === 'ajout') {
      for (let x = 1; x < 10000; x++) if ((p.red + x) * p.b === (p.red + p.other + x) * p.a) return x;
      return null;
    }
    const balls = urn(p.counts);
    if (p.kind === 'one') return prob(balls, (c) => c === 0);
    if (p.kind === 'not') return prob(balls, (c) => c !== 0);
    return prob(balls, (c) => c === 0 || c === 1);
  },

  'proba-sans-remise': (p) => {
    const balls = urn([p.red, p.blue]); // 0 = rouge, 1 = bleue
    const pairs = tuples(balls.length, 2).filter(([i, j]) => i !== j).map(([i, j]) => [balls[i], balls[j]]);
    const pred = {
      deuxRouges: ([x, y]) => x === 0 && y === 0,
      uneDeChaque: ([x, y]) => x !== y,
      memeCouleur: ([x, y]) => x === y,
      deuxiemeRouge: ([, y]) => y === 0,
    }[p.kind];
    return prob(pairs, pred);
  },

  'proba-repetee': (p) => {
    if (p.kind === 'piece') return prob(tuples(2, p.n), (s) => count(s, (x) => x === 1) === p.k);
    if (p.kind === 'pieceAuMoins') return prob(tuples(2, p.n), (s) => count(s, (x) => x === 1) >= p.k);
    if (p.kind === 'de') return prob(tuples(6, p.n), (s) => count(s, (x) => x === 5) === 1);
    const balls = urn([p.red, p.blue]);
    const draws = tuples(balls.length, 2).map(([i, j]) => [balls[i], balls[j]]);
    return p.kind === 'urneRR' ? prob(draws, ([x, y]) => x === 0 && y === 0) : prob(draws, ([x, y]) => x !== y);
  },

  'proba-contraire': (p) => {
    if (p.kind === 'de') return prob(tuples(6, p.n), (s) => s.includes(5));
    if (p.kind === 'piece') return prob(tuples(2, p.n), (s) => s.includes(1));
    if (p.kind === 'urne') {
      const balls = urn([p.red, p.blue]);
      return prob(subsets(balls.length, p.k), (s) => s.some((i) => balls[i] === 0));
    }
    return prob(tuples(7, p.k), (s) => new Set(s).size < s.length);
  },

  'proba-union': (p) => {
    if (p.kind === 'cartes') return prob(makeDeck(p.size), (c) => CARD[p.a](c) || CARD[p.b](c));
    const ints = Array.from({ length: p.n }, (_, i) => i + 1);
    return prob(ints, (x) => x % p.a === 0 || x % p.b === 0);
  },

  'proba-comite': (p) => {
    if (p.kind === 'groupe') {
      const people = urn([p.h, p.f]); // 1 = femme
      return prob(subsets(people.length, p.k), (s) => count(s, (i) => people[i] === 1) === p.j);
    }
    if (p.kind === 'cartes') {
      const deck = makeDeck(32);
      const hands = subsets(32, 2).map(([i, j]) => [deck[i], deck[j]]);
      const pred = {
        deuxAs: ([x, y]) => x.v === 'A' && y.v === 'A',
        deuxCoeurs: ([x, y]) => x.suit === '♥' && y.suit === '♥',
        asRoi: ([x, y]) => (x.v === 'A' && y.v === 'R') || (x.v === 'R' && y.v === 'A'),
        paire: ([x, y]) => x.v === y.v,
      }[p.ev];
      return prob(hands, pred);
    }
    const grids = subsets(p.n, p.k);
    const winning = grids[0]; // une grille gagnante quelconque : une seule grille lui est égale
    return prob(grids, (g) => g.every((x, i) => x === winning[i]));
  },

  'proba-arbre': (p) => {
    if (p.kind === 'usine') {
      // population de 10 000 pièces
      const a = 100 * p.pa;
      const b = 10000 - a;
      const bad = (a * p.da) / 100 + (b * p.db) / 100;
      return (bad / 10000) * 100;
    }
    if (p.kind === 'meteo') {
      const [pr, pb, pnb] = [p.pr, p.pb, p.pnb].map((k) => k.split('/').map(Number));
      // population fictive de taille commune, puis comptage
      const N = pr[1] * pb[1] * pnb[1];
      const rain = (N * pr[0]) / pr[1];
      const bus = (rain * pb[0]) / pb[1] + ((N - rain) * pnb[0]) / pnb[1];
      return ratio(bus, N);
    }
    // urnes : univers (face du dé ou de la pièce, boule) pondéré
    const faces = p.m === null ? [1, 2] : [1, 2, 3, 4, 5, 6];
    const limit = p.m === null ? 1 : p.m;
    let total = new Frac(0);
    for (const face of faces) {
      const [red, n] = face <= limit ? [p.r1, p.n1] : [p.r2, p.n2];
      for (let ball = 0; ball < n; ball++) if (ball < red) total = total.add(new Frac(1, faces.length * n));
    }
    return total;
  },

  'proba-conditionnelle': (p) => {
    if (p.kind === 'des') {
      const given = dice().filter(condPred(p.b));
      return prob(given, condPred(p.a));
    }
    if (p.kind === 'bayes') {
      const men = 100 * p.pm;
      const women = 10000 - men;
      const cadresH = (men * p.a) / 100;
      const cadresF = (women * p.b) / 100;
      return ratio(cadresF, cadresH + cadresF);
    }
    if (p.kind === 'enfants') {
      const SPEC = [
        [2, (s) => s.includes(1), (s) => count(s, (x) => x === 1) === 2],
        [2, (s) => s[0] === 1, (s) => count(s, (x) => x === 1) === 2],
        [3, (s) => s.includes(1), (s) => count(s, (x) => x === 1) === 3],
        [3, (s) => s.includes(1), (s) => count(s, (x) => x === 1) === 2],
        [3, (s) => count(s, (x) => x === 1) >= 2, (s) => count(s, (x) => x === 1) === 3],
      ][p.idx];
      return prob(tuples(2, SPEC[0]).filter(SPEC[1]), SPEC[2]);
    }
    // tableau : population explicite
    const pop = [
      ...Array(p.both).fill({ en: true, es: true }),
      ...Array(p.en - p.both).fill({ en: true, es: false }),
      ...Array(p.es - p.both).fill({ en: false, es: true }),
      ...Array(p.tot - p.en - p.es + p.both).fill({ en: false, es: false }),
    ];
    return prob(pop.filter((x) => x.en), (x) => x.es);
  },
};

checkModule(probabilites, VERIFIERS, { iterations: 200 });
