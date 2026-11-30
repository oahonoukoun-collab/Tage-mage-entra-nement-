import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fact, pow, A, C, multinomial } from '../js/core/math.js';
import { createRng } from '../js/core/rng.js';
import { buildChoices, NB_CHOICES } from '../js/core/qcm.js';
import { fmt } from '../js/core/format.js';
import { MODULES } from '../js/modules/index.js';

test('factorielles connues', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(fact), [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800]);
});

test('puissances', () => {
  assert.equal(pow(10, 4), 10000);
  assert.equal(pow(2, 10), 1024);
  assert.equal(pow(7, 0), 1);
});

test('A(n, k) = n! / (n−k)! et C(n, k) = A(n, k) / k! pour tous n ≤ 20', () => {
  for (let n = 0; n <= 20; n++) {
    for (let k = 0; k <= n; k++) {
      assert.equal(A(n, k), fact(n) / fact(n - k), `A(${n}, ${k})`);
      assert.equal(C(n, k), A(n, k) / fact(k), `C(${n}, ${k})`);
      assert.equal(C(n, k), C(n, n - k));
    }
  }
  assert.ok(Number.isNaN(A(3, 5)));
  assert.ok(Number.isNaN(C(3, 5)));
});

test('triangle de Pascal : C(n, k) = C(n−1, k−1) + C(n−1, k)', () => {
  for (let n = 1; n <= 40; n++) for (let k = 1; k < n; k++) assert.equal(C(n, k), C(n - 1, k - 1) + C(n - 1, k));
});

test('multinomial', () => {
  assert.equal(multinomial([3, 2, 1]), 60); // ANANAS
  assert.equal(multinomial([1, 4, 4, 2]), 34650); // MISSISSIPPI
  assert.equal(multinomial([2, 2, 1, 1]), 180); // BANANE
});

test('rng reproductible et bornes respectées', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
  const r = createRng(1);
  for (let i = 0; i < 1000; i++) {
    const x = r.int(3, 7);
    assert.ok(x >= 3 && x <= 7 && Number.isInteger(x));
  }
});

test('buildChoices complète toujours à 5 réponses distinctes', () => {
  const r = createRng(3);
  for (const ans of [1, 2, 3, 5, 7, 10, 120, 999999]) {
    const ch = buildChoices(r, ans, [{ value: ans, trap: 'doublon' }, { value: -4 }, { value: 2.5 }]);
    assert.equal(ch.length, NB_CHOICES);
    assert.equal(new Set(ch.map((c) => c.value)).size, NB_CHOICES);
    assert.equal(ch.filter((c) => c.correct).length, 1);
  }
});

test('format français des nombres', () => {
  assert.match(fmt(1234567), /^1\s234\s567$/u);
});

test('registre des modules : chaque module respecte le contrat', () => {
  for (const m of MODULES) {
    assert.ok(m.id && m.title && Array.isArray(m.types) && m.types.length > 0);
    assert.equal(typeof m.renderCorrection, 'function');
    for (const t of m.types) {
      assert.ok(t.id && t.label && typeof t.generate === 'function');
    }
  }
});

test('épreuve mixte : tous les types de tous les modules, rattachés à leur module d’origine', async () => {
  const { MIXTE, getModule } = await import('../js/modules/index.js');
  const { makeQuestion } = await import('../js/core/qcm.js');
  const total = MODULES.reduce((s, m) => s + m.types.length, 0);
  assert.equal(MIXTE.types.length, total);
  assert.ok(MODULES.length >= 7);
  const r = createRng(11);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = MIXTE.pick(r);
    const q = makeQuestion(MIXTE, t, r);
    const m = getModule(q.moduleId);
    assert.ok(m && m.id !== 'mixte', 'la question doit appartenir à un vrai module');
    assert.ok(m.types.some((x) => x.id === q.typeId));
    assert.ok(MIXTE.renderCorrection(q).length > 100);
    seen.add(q.moduleId);
  }
  assert.equal(seen.size, MODULES.length, 'chaque module doit sortir dans l’épreuve mixte');
});

test('fractions exactes et formats de réponse', async () => {
  const { Frac, F } = await import('../js/core/frac.js');
  const { formatValue, valueKey } = await import('../js/core/qcm.js');
  assert.equal(F(6, -8).key(), '-3/4');
  assert.ok(F(1, 3).add(F(1, 6)).eq(F(1, 2)));
  assert.ok(F(2, 3).div(F(4, 9)).eq(F(3, 2)));
  assert.ok(F(2, 3).pow(-2).eq(F(9, 4)));
  assert.equal(Frac.from(0.375).key(), '3/8');
  assert.equal(F(3, 8).toDecimal(3), 0.375);
  assert.equal(F(1, 3).toDecimal(4), null);
  assert.equal(formatValue(-4, { kind: 'num', unit: '%', signed: true, positive: false }), '−4 %');
  assert.equal(formatValue(21, { kind: 'num', unit: '%', signed: true, positive: false }), '+21 %');
  assert.equal(formatValue(135, { kind: 'duree' }), '2 h 15 min');
  assert.equal(formatValue(545, { kind: 'heure' }), '9 h 05');
  assert.equal(valueKey(12.499999999, { kind: 'num', decimals: 2 }), '12.5');
  assert.equal(valueKey(F(2, 4), { kind: 'frac' }), '1/2');
  assert.equal(valueKey(F(3, 2), { kind: 'frac', max: 1 }), null);
});
