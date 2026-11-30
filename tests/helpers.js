// Vérifications communes à tous les modules « à formats » (pourcentages, probabilités…).
// Pour chaque type : des centaines de questions générées avec des graines différentes ;
// on contrôle la structure du QCM, la correction, et on RECALCULE la bonne réponse avec
// une méthode indépendante (vérificateur propre à chaque type, fourni par le test du module).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/core/rng.js';
import { makeQuestion, NB_CHOICES, valueKey, valueNum, formatValue } from '../js/core/qcm.js';

const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const BAD = /NaN|undefined|Infinity|\[object/;

export function checkModule(mod, verifiers, { iterations = 300, variety = 10 } = {}) {
  test(`${mod.id} : un vérificateur indépendant par type`, () => {
    for (const t of mod.types) assert.equal(typeof verifiers[t.id], 'function', `vérificateur manquant pour ${t.id}`);
    assert.equal(new Set(mod.types.map((t) => t.id)).size, mod.types.length, 'identifiants de types en double');
    for (const t of mod.types) assert.ok(mod.families[t.family], `famille inconnue pour le type ${t.id}`);
  });

  for (const type of mod.types) {
    test(`${mod.id} — ${type.label}`, () => {
      const verify = verifiers[type.id];
      let trapped = 0;
      for (let seed = 1; seed <= iterations; seed++) {
        const rng = createRng(seed * 7919 + type.id.length);
        const q = makeQuestion(mod, type, rng);
        const ctx = `${type.id} (graine ${seed}) : ${strip(q.statement)}`;
        const f = q.format;

        // 1. Énoncé propre
        assert.ok(!BAD.test(q.statement), `énoncé suspect — ${ctx}`);

        // 2. QCM : 5 propositions distinctes (valeurs et affichages), une seule juste
        assert.equal(q.choices.length, NB_CHOICES, ctx);
        const keys = q.choices.map((c) => valueKey(c.value, f));
        assert.ok(keys.every((k) => k !== null), `proposition invalide ${keys} — ${ctx}`);
        assert.equal(new Set(keys).size, NB_CHOICES, `propositions en double ${keys} — ${ctx}`);
        const shown = q.choices.map((c) => formatValue(c.value, f));
        assert.equal(new Set(shown).size, NB_CHOICES, `affichages en double ${shown} — ${ctx}`);
        for (const s of shown) assert.ok(s && !BAD.test(s), `affichage suspect ${s} — ${ctx}`);
        assert.equal(q.choices.filter((c) => c.correct).length, 1, ctx);
        assert.equal(keys[q.correctIndex], valueKey(q.answer, f), ctx);
        if (f.order !== 'shuffle') {
          const nums = q.choices.map((c) => valueNum(c.value, f));
          for (let i = 1; i < nums.length; i++) assert.ok(nums[i - 1] < nums[i], `ordre croissant non respecté ${nums} — ${ctx}`);
        }
        if (q.choices.some((c) => !c.correct && c.trap)) trapped++;

        // 3. Correction complète
        const c = q.correction;
        assert.ok(mod.families[c.family], `famille inconnue ${c.family} — ${ctx}`);
        assert.ok(typeof c.recognize === 'string' && c.recognize.length > 10, `« reconnaître » manquant — ${ctx}`);
        assert.ok(Array.isArray(c.steps) && c.steps.length >= 1, ctx);
        for (const s of c.steps) {
          assert.ok(typeof s.html === 'string' && !BAD.test(s.html), `étape suspecte « ${s.html} » — ${ctx}`);
          if (s.family) assert.ok(mod.families[s.family], `famille d’étape inconnue ${s.family} — ${ctx}`);
        }
        for (const ch of q.choices) if (ch.trap) assert.ok(!BAD.test(ch.trap), `piège suspect — ${ctx}`);
        const html = mod.renderCorrection(q);
        assert.ok(html.includes('Reconnaître') && !BAD.test(html), `rendu de correction suspect — ${ctx}`);

        // 4. Exactitude : recalcul indépendant
        const expected = verify(q.params, q);
        assert.equal(
          valueKey(expected, f),
          keys[q.correctIndex],
          `recalcul indépendant (${expected}) ≠ réponse (${q.answer}) — ${ctx}`,
        );
      }
      // La plupart des questions doivent proposer au moins un piège expliqué.
      assert.ok(trapped >= iterations * 0.8, `${type.id} : seulement ${trapped}/${iterations} questions avec un piège expliqué`);
    });
  }

  test(`${mod.id} : des énoncés variés à chaque tirage`, () => {
    for (const type of mod.types) {
      const statements = new Set();
      for (let seed = 1; seed <= 60; seed++) statements.add(makeQuestion(mod, type, createRng(seed)).statement);
      assert.ok(statements.size >= variety, `${type.id} : seulement ${statements.size} énoncés différents sur 60`);
    }
  });

  test(`${mod.id} : page Méthode`, () => {
    const html = mod.renderMethod();
    assert.ok(html.length > 500 && !BAD.test(html));
  });
}

/** Outils pour les vérificateurs */
export function* range(a, b) {
  for (let i = a; i <= b; i++) yield i;
}
