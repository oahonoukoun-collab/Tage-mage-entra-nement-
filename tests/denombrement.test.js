// Vérification mathématique du module Dénombrement.
// Pour chaque type, on génère des centaines d'exercices avec des graines différentes et on
// RECOMPTE la bonne réponse par force brute (énumération explicite des cas), indépendamment
// des formules utilisées par les générateurs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { denombrement } from '../js/modules/denombrement/index.js';
import { createRng } from '../js/core/rng.js';
import { makeQuestion, NB_CHOICES } from '../js/core/qcm.js';

const ITERATIONS = 300;
const BRUTE_LIMIT = 400_000; // au-delà, l'énumération serait trop lente pour un test

// ---------------------------------------------------------------------------
// Outils d'énumération
// ---------------------------------------------------------------------------

/** Parcourt tous les tuples (x0, …, xk-1) avec xi ∈ [0, sizes[i]) */
function forEachTuple(sizes, fn) {
  const k = sizes.length;
  const t = new Array(k).fill(0);
  if (sizes.some((s) => s <= 0)) return;
  while (true) {
    fn(t);
    let i = k - 1;
    while (i >= 0 && ++t[i] === sizes[i]) t[i--] = 0;
    if (i < 0) return;
  }
}

/** Parcourt toutes les permutations de [0..n-1] (algorithme de Heap) */
function forEachPermutation(n, fn) {
  const a = Array.from({ length: n }, (_, i) => i);
  const c = new Array(n).fill(0);
  fn(a);
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      [a[j], a[i]] = [a[i], a[j]];
      fn(a);
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
}

/** Parcourt toutes les parties à k éléments de [0..n-1] */
function forEachSubset(n, k, fn) {
  const s = [];
  const rec = (start) => {
    if (s.length === k) return fn(s);
    for (let i = start; i < n; i++) {
      s.push(i);
      rec(i + 1);
      s.pop();
    }
  };
  rec(0);
}

function countTuples(sizes, pred = () => true) {
  let c = 0;
  forEachTuple(sizes, (t) => {
    if (pred(t)) c++;
  });
  return c;
}

function countPermutations(n, pred = () => true) {
  let c = 0;
  forEachPermutation(n, (p) => {
    if (pred(p)) c++;
  });
  return c;
}

function countSubsets(n, k, pred = () => true) {
  let c = 0;
  forEachSubset(n, k, (s) => {
    if (pred(s)) c++;
  });
  return c;
}

/** k-uplets d'éléments distincts pris dans [0..n-1] */
function countDistinctTuples(n, k) {
  return countTuples(Array(k).fill(n), (t) => new Set(t).size === k);
}

/** Anagrammes distinctes : on construit réellement chaque mot distinct (DFS sur le multiensemble). */
function countDistinctArrangementsOfMultiset(items) {
  const counts = new Map();
  for (const x of items) counts.set(x, (counts.get(x) || 0) + 1);
  const keys = [...counts.keys()];
  let total = 0;
  const rec = (left) => {
    if (left === 0) return void total++;
    for (const k of keys) {
      if (counts.get(k) > 0) {
        counts.set(k, counts.get(k) - 1);
        rec(left - 1);
        counts.set(k, counts.get(k) + 1);
      }
    }
  };
  rec(items.length);
  return total;
}

/** Nombre de dispositions circulaires distinctes (à rotation près, et à retournement près si mirror) */
function countCircular(n, pred = () => true, mirror = false) {
  const seen = new Set();
  forEachPermutation(n, (p) => {
    if (!pred(p)) return;
    const variants = [p];
    if (mirror) variants.push([...p].reverse());
    let best = null;
    for (const v of variants) {
      const i0 = v.indexOf(0);
      const rot = [...v.slice(i0), ...v.slice(0, i0)].join(',');
      if (best === null || rot < best) best = rot;
    }
    seen.add(best);
  });
  return seen.size;
}

const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
const product = (arr) => arr.reduce((a, b) => a * b, 1);

// ---------------------------------------------------------------------------
// Vérificateurs : { cost(params), count(params) } — count() énumère les cas
// ---------------------------------------------------------------------------

const sequences = {
  cost: (p) => product(p.alphabets),
  count: (p) => countTuples(p.alphabets),
};

const VERIFIERS = {
  'puissance-code': sequences,
  'puissance-qcm': sequences,
  'puissance-repartition': sequences,
  'puissance-parties': {
    cost: (p) => 2 ** p.n,
    // chaque masque de bits = un sous-ensemble
    count: (p) => countTuples(Array(p.n).fill(2), (t) => !p.nonEmpty || t.some((x) => x === 1)),
  },
  'factorielle-rangement': {
    cost: (p) => factorial(p.kind === 'groupes' ? p.a + p.b : p.n),
    count: (p) => {
      if (p.kind === 'simple') return countPermutations(p.n);
      // objets 0..a-1 = romans, a..a+b-1 = BD ; chaque catégorie doit être contiguë
      const contiguous = (perm, test) => {
        const pos = perm.map((x, i) => (test(x) ? i : -1)).filter((i) => i >= 0);
        return pos[pos.length - 1] - pos[0] === pos.length - 1;
      };
      return countPermutations(p.a + p.b, (perm) => contiguous(perm, (x) => x < p.a) && contiguous(perm, (x) => x >= p.a));
    },
  },
  'arrangement-podium': { cost: (p) => p.n ** p.k, count: (p) => countDistinctTuples(p.n, p.k) },
  'arrangement-postes': { cost: (p) => p.n ** p.k, count: (p) => countDistinctTuples(p.n, p.k) },
  'arrangement-chiffres': {
    cost: (p) => (p.kind === 'restreint' ? p.m : 10) ** p.k,
    count: (p) => {
      if (p.kind === 'restreint') return countTuples(Array(p.k).fill(p.m), (t) => new Set(t).size === p.k);
      let c = 0;
      const lo = p.kind === 'nombre' ? 10 ** (p.k - 1) : 0;
      for (let x = lo; x < 10 ** p.k; x++) {
        const s = String(x).padStart(p.k, '0');
        if (new Set(s).size === p.k) c++;
      }
      return c;
    },
  },
  'combinaison-comite': { cost: (p) => p.n ** p.k, count: (p) => countSubsets(p.n, p.k) },
  'combinaison-tirage': { cost: (p) => (p.n ** p.k) / factorial(p.k), count: (p) => countSubsets(p.n, p.k) },
  'combinaison-poignees': {
    cost: () => 1000,
    count: (p) => {
      if (p.kind === 'direct') return countSubsets(p.n, 2);
      // inverse : on cherche le nombre de personnes n tel que le nombre de paires vaut total
      for (let n = 2; n < 200; n++) if (countSubsets(n, 2) === p.total) return n;
      return -1;
    },
  },
  'combinaison-mixte': {
    cost: (p) => (p.kind === 'menu' ? product(p.sizes) : (p.H + p.F) ** (p.a + p.b) / factorial(p.a + p.b)),
    count: (p) => {
      if (p.kind === 'menu') return countTuples(p.sizes);
      // personnes 0..H-1 = hommes ; comité = partie de taille a+b avec exactement a hommes
      return countSubsets(p.H + p.F, p.a + p.b, (s) => s.filter((x) => x < p.H).length === p.a);
    },
  },
  'combinaison-chemins': {
    cost: (p) => 2 ** (p.a + p.b),
    // on parcourt tous les mots binaires de longueur a+b (1 = droite) et on garde ceux qui arrivent en B
    count: (p) => countTuples(Array(p.a + p.b).fill(2), (t) => t.filter((x) => x === 1).length === p.a),
  },
  'combinaison-geometrie': {
    cost: (p) => p.n ** 3,
    count: (p) => {
      if (p.kind === 'triangles') return countSubsets(p.n, 3);
      if (p.kind === 'segments') return countSubsets(p.n, 2);
      // diagonales : paires de sommets non adjacents d'un n-gone
      return countSubsets(p.n, 2, ([i, j]) => j - i !== 1 && !(i === 0 && j === p.n - 1));
    },
  },
  anagramme: {
    // coût estimé (sert uniquement à décider si l'énumération est assez rapide)
    cost: (p) => {
      if (p.items.length <= 8) return factorial(p.items.length);
      const counts = {};
      for (const x of p.items) counts[x] = (counts[x] || 0) + 1;
      return factorial(p.items.length) / product(Object.values(counts).map(factorial));
    },
    count: (p) => {
      // double vérification : construction des mots distincts (Set) quand c'est faisable
      if (p.items.length <= 8) {
        const words = new Set();
        forEachPermutation(p.items.length, (perm) => words.add(perm.map((i) => p.items[i]).join('')));
        return words.size;
      }
      return countDistinctArrangementsOfMultiset(p.items);
    },
  },
  'special-table-ronde': {
    cost: (p) => factorial(p.n),
    count: (p) => {
      if (p.kind === 'table') return countCircular(p.n);
      if (p.kind === 'collier') return countCircular(p.n, () => true, true);
      // couple : les personnes 0 et 1 sont voisines sur le cercle
      return countCircular(p.n, (perm) => {
        const i = perm.indexOf(0), j = perm.indexOf(1);
        const d = Math.abs(i - j);
        return d === 1 || d === p.n - 1;
      });
    },
  },
  'special-au-moins-un': {
    cost: (p) => (p.kind === 'comite' ? (p.H + p.F) ** p.k : p.base ** p.k),
    count: (p) => {
      if (p.kind === 'comite') return countSubsets(p.H + p.F, p.k, (s) => s.some((x) => x >= p.H));
      return countTuples(Array(p.k).fill(p.base), (t) => t.includes(p.target));
    },
  },
  'special-cote-a-cote': {
    cost: (p) => factorial(p.n),
    count: (p) => {
      const adjacent = (perm, a, b) => Math.abs(perm.indexOf(a) - perm.indexOf(b)) === 1;
      if (p.kind === 'ensemble') return countPermutations(p.n, (perm) => adjacent(perm, 0, 1));
      if (p.kind === 'separes') return countPermutations(p.n, (perm) => !adjacent(perm, 0, 1));
      // trio : les positions de 0, 1, 2 forment un bloc contigu
      return countPermutations(p.n, (perm) => {
        const pos = [0, 1, 2].map((x) => perm.indexOf(x)).sort((a, b) => a - b);
        return pos[2] - pos[0] === 2;
      });
    },
  },
  'special-matchs': {
    cost: () => 1000,
    count: (p) => {
      if (p.kind === 'simple') return countSubsets(p.n, 2);
      if (p.kind === 'ordonne') return countDistinctTuples(p.n, 2);
      if (p.kind === 'poules') {
        // équipe x appartient à la poule floor(x / m)
        return countSubsets(p.p * p.m, 2, ([x, y]) => Math.floor(x / p.m) === Math.floor(y / p.m));
      }
      // élimination directe : on simule le tableau
      let players = p.n, matches = 0;
      while (players > 1) {
        matches += Math.floor(players / 2);
        players = Math.ceil(players / 2);
      }
      return matches;
    },
  },
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('chaque type possède un vérificateur par force brute', () => {
  for (const t of denombrement.types) assert.ok(VERIFIERS[t.id], `vérificateur manquant pour ${t.id}`);
});

test('les identifiants de types sont uniques et les familles existent', () => {
  const ids = denombrement.types.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const t of denombrement.types) assert.ok(denombrement.families[t.family], `famille inconnue ${t.family}`);
});

for (const type of denombrement.types) {
  test(`${type.id} : réponses justes (force brute) et QCM bien formé`, () => {
    const v = VERIFIERS[type.id];
    let bruteChecked = 0;
    for (let seed = 1; seed <= ITERATIONS; seed++) {
      const rng = createRng(seed * 7919 + type.id.length);
      const q = makeQuestion(denombrement, type, rng);
      const ctx = `${type.id} (graine ${seed}) : ${q.statement.replace(/<[^>]+>/g, '')}`;

      // 1. Réponse : entier positif exact
      assert.ok(Number.isSafeInteger(q.answer) && q.answer > 0, `réponse invalide ${q.answer} — ${ctx}`);

      // 2. QCM : 5 propositions, toutes distinctes, une seule juste, rangées par ordre croissant
      assert.equal(q.choices.length, NB_CHOICES, ctx);
      const values = q.choices.map((c) => c.value);
      assert.equal(new Set(values).size, NB_CHOICES, `propositions en double ${values} — ${ctx}`);
      assert.equal(q.choices.filter((c) => c.correct).length, 1, ctx);
      assert.equal(q.choices[q.correctIndex].value, q.answer, ctx);
      assert.equal(values.filter((x) => x === q.answer).length, 1, ctx);
      for (const x of values) assert.ok(Number.isSafeInteger(x) && x > 0, `proposition invalide ${x} — ${ctx}`);
      assert.deepEqual([...values].sort((a, b) => a - b), values, ctx);

      // 3. Correction présente et cohérente
      const c = q.correction;
      assert.ok(denombrement.families[c.family], ctx);
      for (const key of ['repetition', 'ordre', 'tous']) {
        assert.ok(c.method[key] && typeof c.method[key].why === 'string', `méthode « ${key} » manquante — ${ctx}`);
        assert.ok([true, false, null].includes(c.method[key].v), ctx);
      }
      assert.ok(c.steps.length >= 1, ctx);
      assert.ok(denombrement.renderCorrection(q).includes('La méthode en 3 questions'), ctx);

      // 4. Exactitude mathématique : recomptage par énumération
      if (v.cost(q.params) <= BRUTE_LIMIT) {
        assert.equal(v.count(q.params), q.answer, `force brute ≠ réponse — ${ctx}`);
        bruteChecked++;
      }
    }
    // On exige qu'une large part des exercices ait été recomptée explicitement.
    assert.ok(bruteChecked >= ITERATIONS * 0.3, `${type.id} : seulement ${bruteChecked} vérifications par force brute`);
  });
}

test('les distracteurs pièges ne coïncident jamais avec la bonne réponse', () => {
  for (const type of denombrement.types) {
    for (let seed = 1; seed <= 200; seed++) {
      const q = makeQuestion(denombrement, type, createRng(seed));
      for (const ch of q.choices) if (!ch.correct) assert.notEqual(ch.value, q.answer);
    }
  }
});

test('la variété est au rendez-vous : des énoncés différents à chaque tirage', () => {
  for (const type of denombrement.types) {
    const statements = new Set();
    for (let seed = 1; seed <= 60; seed++) statements.add(makeQuestion(denombrement, type, createRng(seed)).statement);
    assert.ok(statements.size >= 10, `${type.id} : seulement ${statements.size} énoncés différents sur 60`);
  }
});
