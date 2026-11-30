// Générateurs du module « Barycentre et moyennes ».
import { F } from '../../core/frac.js';
import { step, N, P, E, U, retry, dec, FMT, NAMES } from '../../core/gen.js';

const NUM = FMT.num();
const sum = (a) => a.reduce((s, x) => s + x, 0);
/** moyenne exacte au centième, ou null */
const exactMean = (total, n) => dec(F(total, n), 2);
const list = (a) => a.map((x) => N(x)).join(' ; ');

const SUBJECTS = ['Maths', 'Français', 'Anglais', 'Histoire', 'Physique', 'Économie', 'Philosophie'];

// ---------------------------------------------------------------------------
// 1. Moyenne simple
// ---------------------------------------------------------------------------

const moySimple = {
  id: 'moy-simple',
  label: 'Moyenne simple et note manquante',
  family: 'simple',
  generate(r) {
    const variant = r.pick(['moyenne', 'manquante', 'manquante', 'serie']);
    if (variant === 'manquante') {
      const { notes, target, need } = retry(() => {
        const n = r.int(3, 6);
        const notes = Array.from({ length: n }, () => r.int(6, 18));
        const target = r.int(10, 15);
        const need = target * (n + 1) - sum(notes);
        return need >= 0 && need <= 20 && need !== target ? { notes, target, need } : null;
      });
      const n = notes.length;
      const name = r.pick(NAMES);
      return {
        statement: `${name} a obtenu les notes suivantes : <b>${list(notes)}</b>.<br>Quelle note doit-${['Alice', 'Chloé', 'Emma', 'Gaëlle', 'Inès', 'Léa', 'Nora', 'Rania', 'Yasmine'].includes(name) ? 'elle' : 'il'} obtenir au prochain contrôle pour avoir exactement <b>${target}</b> de moyenne ?`,
        answer: need,
        format: FMT.num({ allowZero: true }),
        params: { kind: 'manquante', notes, target },
        distractors: [
          { value: 2 * target - exactMeanOr(sum(notes), n), trap: 'Tu as fait comme si les anciennes notes ne comptaient que pour une seule note.' },
          { value: target * n - sum(notes), trap: `Il y aura ${n + 1} notes au total, pas ${n}.` },
          { value: target, trap: 'Avoir la moyenne visée au dernier contrôle ne suffit que si on l’a déjà.' },
          { value: need + 1, trap: null },
        ],
        correction: {
          family: 'simple',
          recognize: 'Moyenne visée → somme visée : somme = moyenne × nombre de notes.',
          steps: [
            step(`Somme nécessaire : ${target} × ${n + 1} = ${target * (n + 1)}.`, 'simple'),
            step(`Somme actuelle : ${notes.join(' + ')} = ${sum(notes)}.`),
            step(`Note nécessaire : ${target * (n + 1)} − ${sum(notes)} = <b>${N(need)}</b>.`),
          ],
          fast: `Méthode des écarts : écarts à ${target} : ${notes.map((x) => (x - target >= 0 ? '+' : '') + (x - target)).join(', ')} → total ${sum(notes) - target * n}. La dernière note doit compenser : ${target} − (${sum(notes) - target * n}) = ${need}.`,
        },
      };
    }
    if (variant === 'serie') {
      const { a, b } = retry(() => {
        const a = r.int(5, 60);
        const b = a + r.int(6, 60);
        return { a, b };
      });
      const ans = (a + b) / 2;
      return {
        statement: `Quelle est la moyenne de tous les entiers de <b>${a}</b> à <b>${b}</b> (inclus) ?`,
        answer: ans,
        format: NUM,
        params: { kind: 'serie', a, b },
        distractors: [
          { value: ((a + b) * (b - a)) / 2 / (b - a + 1), trap: `Il y a ${b - a + 1} entiers (et non ${b - a}) : on compte les deux bornes.` },
          { value: (b - a) / 2, trap: 'C’est la moitié de l’écart, pas la moyenne.' },
          { value: ans + 0.5, trap: null },
          { value: ((a + b) * (b - a + 1)) / 2, trap: 'C’est la somme, pas la moyenne.' },
        ],
        correction: {
          family: 'simple',
          recognize: 'Suite d’entiers régulièrement espacés : la moyenne est au milieu, (premier + dernier)/2.',
          steps: [step(`(${a} + ${b}) / 2 = <b>${N(ans)}</b>.`, 'simple')],
          tip: `Somme = moyenne × nombre de termes = ${N(ans)} × ${b - a + 1} = ${N(ans * (b - a + 1))}.`,
        },
      };
    }
    const { vals } = retry(() => {
      const n = r.int(4, 7);
      const base = r.pick([10, 12, 15, 50, 100, 200, 1000]);
      const spread = base >= 100 ? 9 : 5;
      const vals = Array.from({ length: n }, () => base + r.int(-spread, spread));
      return exactMean(sum(vals), n) !== null ? { vals } : null;
    });
    const n = vals.length;
    const m = exactMean(sum(vals), n);
    const sorted = [...vals].sort((x, y) => x - y);
    return {
      statement: `Quelle est la moyenne des nombres suivants : <b>${list(vals)}</b> ?`,
      answer: m,
      format: NUM,
      params: { kind: 'moyenne', vals },
      distractors: [
        { value: sum(vals) / (n - 1), trap: `Il y a ${n} nombres : on divise par ${n}.` },
        { value: sum(vals) / (n + 1), trap: `Il y a ${n} nombres : on divise par ${n}.` },
        { value: n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, trap: 'C’est la médiane, pas la moyenne.' },
        { value: m + 1, trap: null },
      ],
      correction: {
        family: 'simple',
        recognize: 'Moyenne = somme des valeurs / nombre de valeurs.',
        steps: [step(`Somme : ${vals.join(' + ')} = ${N(sum(vals))}.`), step(`${N(sum(vals))} / ${n} = <b>${N(m)}</b>.`, 'simple')],
        fast: `Méthode des écarts à une valeur de référence (${N(Math.round(sum(vals) / n))}) : on fait la moyenne des écarts, plus petits à additionner.`,
      },
    };
  },
};
function exactMeanOr(total, n) {
  return total / n;
}

// ---------------------------------------------------------------------------
// 2. Moyenne pondérée
// ---------------------------------------------------------------------------

const moyPonderee = {
  id: 'moy-ponderee',
  label: 'Moyenne pondérée (coefficients)',
  family: 'ponderee',
  generate(r) {
    const variant = r.pick(['notes', 'notes', 'manquante', 'prix']);
    if (variant === 'prix') {
      const { q1, p1, q2, p2 } = retry(() => {
        const q1 = 10 * r.int(1, 8);
        const q2 = 10 * r.int(1, 8);
        const p1 = r.int(5, 25);
        const p2 = r.int(5, 25);
        const m = exactMean(q1 * p1 + q2 * p2, q1 + q2);
        return q1 !== q2 && p1 !== p2 && m !== null && m !== (p1 + p2) / 2 ? { q1, p1, q2, p2 } : null;
      });
      const m = exactMean(q1 * p1 + q2 * p2, q1 + q2);
      return {
        statement: `Un commerçant vend <b>${q1} articles à ${E(p1)}</b> et <b>${q2} articles à ${E(p2)}</b>.<br>Quel est le prix de vente moyen d’un article ?`,
        answer: m,
        format: FMT.eur(),
        params: { kind: 'prix', q1, p1, q2, p2 },
        distractors: [
          { value: (p1 + p2) / 2, trap: 'Moyenne simple des prix : les quantités vendues ne sont pas les mêmes.' },
          { value: (q2 * p1 + q1 * p2) / (q1 + q2), trap: 'Pondérations inversées.' },
          { value: (q1 * p1 + q2 * p2) / 2, trap: 'Il faut diviser par le nombre total d’articles.' },
          { value: m + 1, trap: null },
        ],
        correction: {
          family: 'ponderee',
          recognize: 'Les prix ne concernent pas le même nombre d’articles : moyenne pondérée par les quantités.',
          steps: [
            step(`Recette totale : ${q1} × ${p1} + ${q2} × ${p2} = ${N(q1 * p1 + q2 * p2)} €.`),
            step(`Prix moyen : ${N(q1 * p1 + q2 * p2)} / ${q1 + q2} = <b>${E(m)}</b>.`, 'ponderee'),
          ],
        },
      };
    }
    const { notes, coefs } = retry(() => {
      const k = r.int(3, 4);
      const notes = Array.from({ length: k }, () => r.int(5, 19));
      const coefs = Array.from({ length: k }, () => r.int(1, 5));
      const m = exactMean(sum(notes.map((x, i) => x * coefs[i])), sum(coefs));
      if (variant === 'manquante' && (!Number.isInteger(m) || m === notes[0] || m < 9)) return null;
      return m !== null && new Set(coefs).size > 1 && Math.abs(m - sum(notes) / k) > 0.01 ? { notes, coefs } : null;
    });
    const subs = r.sample(SUBJECTS, notes.length);
    const tot = sum(notes.map((x, i) => x * coefs[i]));
    const C = sum(coefs);
    if (variant === 'manquante') {
      const target = tot / C;
      const x = notes[0];
      const others = subs.slice(1).map((s, i) => `${s} (coef. ${coefs[i + 1]}) : ${notes[i + 1]}`).join(' ; ');
      return {
        statement: `Au bac blanc, Léa a obtenu : ${others}. Il lui reste l’épreuve de <b>${subs[0]} (coef. ${coefs[0]})</b>.<br>Quelle note doit-elle y obtenir pour avoir exactement <b>${target}</b> de moyenne générale ?`,
        answer: x,
        format: FMT.num({ allowZero: true }),
        params: { kind: 'manquante', notes: notes.slice(1), coefs: coefs.slice(1), c0: coefs[0], target },
        distractors: [
          { value: target * notes.length - sum(notes.slice(1)), trap: 'Tu as ignoré les coefficients.' },
          { value: target * C - (tot - notes[0] * coefs[0]), trap: `Tu as oublié de diviser par le coefficient ${coefs[0]}.` },
          { value: target, trap: null },
          { value: x + 1, trap: null },
        ],
        correction: {
          family: 'ponderee',
          recognize: 'Moyenne pondérée visée → total de points visé : moyenne × somme des coefficients.',
          steps: [
            step(`Points nécessaires : ${target} × ${C} = ${target * C}.`, 'ponderee'),
            step(`Points déjà acquis : ${notes.slice(1).map((n, i) => `${n} × ${coefs[i + 1]}`).join(' + ')} = ${tot - notes[0] * coefs[0]}.`),
            step(`Il manque ${target * C - (tot - notes[0] * coefs[0])} points, avec un coefficient ${coefs[0]} : note = <b>${N(x)}</b>.`),
          ],
        },
      };
    }
    const m = exactMean(tot, C);
    return {
      statement: `Notes d’un étudiant : ${subs.map((s, i) => `<b>${s}</b> ${notes[i]} (coef. ${coefs[i]})`).join(', ')}.<br>Quelle est sa moyenne générale ?`,
      answer: m,
      format: NUM,
      params: { kind: 'notes', notes, coefs },
      distractors: [
        { value: sum(notes) / notes.length, trap: 'Moyenne simple : tu as ignoré les coefficients.' },
        { value: tot / notes.length, trap: 'Il faut diviser par la somme des coefficients, pas par le nombre de matières.' },
        { value: sum(notes) / C, trap: 'Il faut multiplier chaque note par son coefficient.' },
        { value: m + 0.5, trap: null },
      ],
      correction: {
        family: 'ponderee',
        recognize: 'Des coefficients : moyenne = Σ(note × coef) / Σ coefs.',
        steps: [
          step(`Σ(note × coef) = ${notes.map((x, i) => `${x} × ${coefs[i]}`).join(' + ')} = ${tot}.`, 'ponderee'),
          step(`Σ coefs = ${coefs.join(' + ')} = ${C}.`),
          step(`Moyenne : ${tot} / ${C} = <b>${N(m)}</b>.`),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Moyenne de groupes
// ---------------------------------------------------------------------------

const moyGroupes = {
  id: 'moy-groupes',
  label: 'Moyenne de plusieurs groupes',
  family: 'ponderee',
  generate(r) {
    const variant = r.pick(['globale', 'globale', 'inverse', 'trois']);
    if (variant === 'trois') {
      const { ns, ms } = retry(() => {
        const ns = [r.int(10, 40), r.int(10, 40), r.int(10, 40)];
        const ms = [r.int(8, 16), r.int(8, 16), r.int(8, 16)];
        const g = exactMean(sum(ns.map((n, i) => n * ms[i])), sum(ns));
        return g !== null && new Set(ms).size === 3 && Math.abs(g - sum(ms) / 3) > 0.01 ? { ns, ms } : null;
      });
      const g = exactMean(sum(ns.map((n, i) => n * ms[i])), sum(ns));
      return {
        statement: `Trois classes passent le même examen : ${ns.map((n, i) => `<b>${n} élèves</b> avec <b>${ms[i]}</b> de moyenne`).join(', ')}.<br>Quelle est la moyenne de l’ensemble des élèves ?`,
        answer: g,
        format: NUM,
        params: { kind: 'trois', ns, ms },
        distractors: [
          { value: sum(ms) / 3, trap: 'Moyenne des moyennes : faux quand les effectifs sont différents.' },
          { value: sum(ns.map((n, i) => n * ms[i])) / 3, trap: 'Il faut diviser par le nombre total d’élèves.' },
          { value: g + 1, trap: null },
          { value: g - 0.5, trap: null },
        ],
        correction: {
          family: 'ponderee',
          recognize: 'Moyenne de groupes d’effectifs différents : on repasse par les totaux de points.',
          steps: [
            step(`Points : ${ns.map((n, i) => `${n} × ${ms[i]}`).join(' + ')} = ${sum(ns.map((n, i) => n * ms[i]))}.`, 'ponderee'),
            step(`Élèves : ${sum(ns)}. Moyenne : <b>${N(g)}</b>.`),
          ],
        },
      };
    }
    const { n1, m1, n2, m2 } = retry(() => {
      const n1 = r.int(5, 40);
      const n2 = r.int(5, 40);
      const m1 = r.int(7, 17);
      const m2 = r.int(7, 17);
      const g = exactMean(n1 * m1 + n2 * m2, n1 + n2);
      return n1 !== n2 && m1 !== m2 && g !== null && g !== (m1 + m2) / 2 ? { n1, m1, n2, m2 } : null;
    });
    const g = exactMean(n1 * m1 + n2 * m2, n1 + n2);
    if (variant === 'inverse') {
      return {
        statement: `Dans une classe de <b>${n1 + n2} élèves</b>, la moyenne générale à un contrôle est de <b>${N(g)}</b>. Les <b>${n1} filles</b> ont <b>${m1}</b> de moyenne.<br>Quelle est la moyenne des garçons ?`,
        answer: m2,
        format: NUM,
        params: { kind: 'inverse', n: n1 + n2, g, n1, m1 },
        distractors: [
          { value: 2 * g - m1, trap: 'La moyenne générale n’est pas la moyenne des deux moyennes (effectifs différents).' },
          { value: (g * (n1 + n2) - m1 * n1) / (n1 + n2), trap: `Il faut diviser par le nombre de garçons (${n2}).` },
          { value: g, trap: null },
          { value: m2 + 1, trap: null },
        ],
        correction: {
          family: 'ponderee',
          recognize: 'On repasse par les totaux : total classe − total filles = total garçons.',
          steps: [
            step(`Total de la classe : ${N(g)} × ${n1 + n2} = ${N(g * (n1 + n2))}.`, 'ponderee'),
            step(`Total des filles : ${m1} × ${n1} = ${m1 * n1}.`),
            step(`Garçons : (${N(g * (n1 + n2))} − ${m1 * n1}) / ${n2} = <b>${N(m2)}</b>.`),
          ],
        },
      };
    }
    return {
      statement: `La classe A (<b>${n1} élèves</b>) a obtenu <b>${m1}</b> de moyenne à un examen ; la classe B (<b>${n2} élèves</b>) a obtenu <b>${m2}</b>.<br>Quelle est la moyenne de l’ensemble des élèves ?`,
      answer: g,
      format: NUM,
      params: { kind: 'globale', n1, m1, n2, m2 },
      distractors: [
        { value: (m1 + m2) / 2, trap: 'Moyenne des moyennes : faux, les deux classes n’ont pas le même effectif.' },
        { value: (n2 * m1 + n1 * m2) / (n1 + n2), trap: 'Pondérations inversées : chaque moyenne est pondérée par l’effectif de SA classe.' },
        { value: (n1 * m1 + n2 * m2) / 2, trap: 'Il faut diviser par le nombre total d’élèves.' },
        { value: g + 0.5, trap: null },
      ],
      correction: {
        family: 'ponderee',
        recognize: 'Deux groupes d’effectifs différents : moyenne pondérée par les effectifs.',
        steps: [
          step(`Total des points : ${n1} × ${m1} + ${n2} × ${m2} = ${n1 * m1 + n2 * m2}.`, 'ponderee'),
          step(`Moyenne : ${n1 * m1 + n2 * m2} / ${n1 + n2} = <b>${N(g)}</b>.`),
        ],
        fast: `La moyenne est plus proche de celle du groupe le plus nombreux (${n1 > n2 ? m1 : m2}).`,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Mélanges
// ---------------------------------------------------------------------------

const moyMelange = {
  id: 'moy-melange',
  label: 'Mélanges, concentrations et dilutions',
  family: 'melange',
  generate(r) {
    const variant = r.pick(['concentration', 'dilution', 'cafe']);
    if (variant === 'dilution') {
      const { V, c1, c2 } = retry(() => {
        const V = r.int(2, 20);
        const c1 = 5 * r.int(2, 12);
        const c2 = 5 * r.int(1, 10);
        const add = (V * (c1 - c2)) / c2;
        return c2 < c1 && dec(F(V * (c1 - c2), c2), 2) !== null && add > 0 ? { V, c1, c2 } : null;
      });
      const add = dec(F(V * (c1 - c2), c2), 2);
      return {
        statement: `On dispose de <b>${U(V, 'L')}</b> de sirop dilué à <b>${P(c1)}</b> de sucre. Quelle quantité d’eau faut-il ajouter pour obtenir un mélange à <b>${P(c2)}</b> ?`,
        answer: add,
        format: FMT.unit('L'),
        params: { kind: 'dilution', V, c1, c2 },
        distractors: [
          { value: (V * (c1 - c2)) / 100, trap: 'Le sucre ne change pas : il faut raisonner sur la quantité de sucre, pas sur l’écart de concentration.' },
          { value: (V * c1) / c2, trap: 'C’est le volume final, pas l’eau à ajouter.' },
          { value: (V * (c1 - c2)) / c1, trap: 'Il faut diviser par la concentration finale.' },
          { value: add * 2, trap: null },
        ],
        correction: {
          family: 'melange',
          recognize: 'Dilution : la quantité de sucre ne change pas, seul le volume augmente.',
          steps: [
            step(`Sucre : ${P(c1)} de ${N(V)} L = ${N((V * c1) / 100)} L.`),
            step(`Volume final pour ${P(c2)} : ${N((V * c1) / 100)} / ${N(c2 / 100)} = ${N((V * c1) / c2)} L.`, 'melange'),
            step(`Eau à ajouter : ${N((V * c1) / c2)} − ${N(V)} = <b>${U(add, 'L')}</b>.`),
          ],
        },
      };
    }
    if (variant === 'cafe') {
      const { p1, p2, p, Q } = retry(() => {
        const p1 = r.int(8, 20);
        const p2 = r.int(p1 + 4, 35);
        const p = r.int(p1 + 1, p2 - 1);
        const Q = r.int(2, 30);
        const x = (Q * (p - p1)) / (p2 - p);
        return Number.isInteger(x * 2) && x > 0 ? { p1, p2, p, Q } : null;
      });
      const x = (Q * (p - p1)) / (p2 - p);
      return {
        statement: `Un torréfacteur possède <b>${Q} kg</b> de café à <b>${p1} €/kg</b>. Combien de kilos de café à <b>${p2} €/kg</b> doit-il y ajouter pour obtenir un mélange à <b>${p} €/kg</b> ?`,
        answer: x,
        format: FMT.unit('kg'),
        params: { kind: 'cafe', p1, p2, p, Q },
        distractors: [
          { value: (Q * (p2 - p)) / (p - p1), trap: 'Règle des mélanges inversée : les quantités sont inversement proportionnelles aux écarts au prix moyen.' },
          { value: Q, trap: 'Autant de chaque café donnerait la moyenne des deux prix.' },
          { value: (Q * (p - p1)) / (p2 - p1), trap: null },
          { value: x + 1, trap: null },
        ],
        correction: {
          family: 'melange',
          recognize: 'Mélange de deux prix : le prix moyen est le barycentre, pondéré par les quantités.',
          steps: [
            step(`Écarts au prix visé : ${p} − ${p1} = ${p - p1} € et ${p2} − ${p} = ${p2 - p} €.`, 'barycentre'),
            step(`Équilibre : ${Q} × ${p - p1} = x × ${p2 - p} → x = <b>${U(x, 'kg')}</b>.`, 'melange'),
          ],
          fast: 'Règle des mélanges : quantité₁ × écart₁ = quantité₂ × écart₂.',
        },
      };
    }
    const { V1, c1, V2, c2 } = retry(() => {
      const V1 = r.int(1, 10);
      const V2 = r.int(1, 10);
      const c1 = 5 * r.int(1, 18);
      const c2 = 5 * r.int(1, 18);
      const c = exactMean(V1 * c1 + V2 * c2, V1 + V2);
      return V1 !== V2 && c1 !== c2 && c !== null && c !== (c1 + c2) / 2 ? { V1, c1, V2, c2 } : null;
    });
    const c = exactMean(V1 * c1 + V2 * c2, V1 + V2);
    return {
      statement: `On mélange <b>${U(V1, 'L')}</b> de jus contenant <b>${P(c1)}</b> de sucre et <b>${U(V2, 'L')}</b> de jus contenant <b>${P(c2)}</b> de sucre.<br>Quel est le pourcentage de sucre du mélange ?`,
      answer: c,
      format: FMT.pct(),
      params: { kind: 'concentration', V1, c1, V2, c2 },
      distractors: [
        { value: (c1 + c2) / 2, trap: 'Moyenne simple : les volumes ne sont pas égaux.' },
        { value: (V2 * c1 + V1 * c2) / (V1 + V2), trap: 'Pondérations inversées.' },
        { value: c1 + c2 <= 100 ? c1 + c2 : Math.abs(c1 - c2), trap: c1 + c2 <= 100 ? 'Les pourcentages ne s’additionnent pas.' : null },
        { value: c + 2, trap: null },
      ],
      correction: {
        family: 'melange',
        recognize: 'Concentration d’un mélange = moyenne des concentrations pondérée par les volumes.',
        steps: [
          step(`Sucre : ${N(V1 * c1 / 100)} L + ${N(V2 * c2 / 100)} L = ${N((V1 * c1 + V2 * c2) / 100)} L.`),
          step(`Concentration : ${N((V1 * c1 + V2 * c2) / 100)} / ${V1 + V2} = <b>${P(c)}</b>.`, 'melange'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Barycentre
// ---------------------------------------------------------------------------

const moyBarycentre = {
  id: 'moy-barycentre',
  label: 'Barycentre de points pondérés',
  family: 'barycentre',
  generate(r) {
    const variant = r.pick(['abscisse', 'segment', 'segment', 'masse']);
    if (variant === 'segment') {
      const { L, a, b } = retry(() => {
        const a = r.int(1, 6);
        const b = r.int(1, 6);
        const L = r.int(2, 30);
        return a !== b && dec(F(L * b, a + b), 2) !== null ? { L, a, b } : null;
      });
      const AG = dec(F(L * b, a + b), 2);
      return {
        statement: `Sur un segment [AB] de longueur <b>${L}</b>, G est le barycentre de <b>(A, ${a})</b> et <b>(B, ${b})</b>.<br>Quelle est la distance AG ?`,
        answer: AG,
        format: NUM,
        params: { kind: 'segment', L, a, b },
        distractors: [
          { value: (L * a) / (a + b), trap: 'G est plus près du point le plus « lourd » : AG = AB × b / (a + b), pas a / (a + b).' },
          { value: L / 2, trap: 'G n’est au milieu que si les deux coefficients sont égaux.' },
          { value: (L * b) / a, trap: null },
          { value: L - (L * a) / (a + b) === AG ? AG + 1 : L - (L * a) / (a + b), trap: null },
        ],
        correction: {
          family: 'barycentre',
          recognize: 'Barycentre de deux points : G est sur [AB], plus près du point de plus grand coefficient, avec a × GA = b × GB.',
          steps: [step(`a × AG = b × GB et AG + GB = ${L}.`, 'barycentre'), step(`AG = ${L} × ${b} / (${a} + ${b}) = <b>${N(AG)}</b>.`)],
          fast: `Découpe [AB] en ${a + b} parts : G est à ${b} parts de A.`,
        },
      };
    }
    if (variant === 'masse') {
      const { a, AG, GB } = retry(() => {
        const a = r.int(1, 8);
        const AG = r.int(1, 12);
        const GB = r.int(1, 12);
        return AG !== GB && dec(F(a * AG, GB), 2) !== null && (a * AG) / GB !== a ? { a, AG, GB } : null;
      });
      const m = dec(F(a * AG, GB), 2);
      return {
        statement: `G est le barycentre de <b>(A, ${a})</b> et <b>(B, m)</b>, avec <b>AG = ${AG}</b> et <b>GB = ${GB}</b>.<br>Quelle est la valeur de m ?`,
        answer: m,
        format: NUM,
        params: { kind: 'masse', a, AG, GB },
        distractors: [
          { value: (a * GB) / AG, trap: 'Inversé : le coefficient le plus grand est du côté le plus proche (a × GA = m × GB).' },
          { value: a, trap: null },
          { value: AG + GB, trap: null },
          { value: m + 1, trap: null },
        ],
        correction: {
          family: 'barycentre',
          recognize: 'Équilibre d’une balance : coefficient × distance identique des deux côtés.',
          steps: [step(`${a} × ${AG} = m × ${GB}.`, 'barycentre'), step(`m = ${a * AG} / ${GB} = <b>${N(m)}</b>.`)],
        },
      };
    }
    const { xs, ws } = retry(() => {
      const k = r.chance(0.6) ? 2 : 3;
      const xs = Array.from({ length: k }, () => r.int(-10, 20));
      const ws = Array.from({ length: k }, () => r.int(1, 6));
      const g = exactMean(sum(xs.map((x, i) => x * ws[i])), sum(ws));
      return new Set(xs).size === k && new Set(ws).size > 1 && g !== null && Math.abs(g - sum(xs) / k) > 0.01 ? { xs, ws } : null;
    });
    const g = exactMean(sum(xs.map((x, i) => x * ws[i])), sum(ws));
    const names = ['A', 'B', 'C'];
    return {
      statement: `Sur une droite graduée, on place ${xs.map((x, i) => `<b>${names[i]}</b> d’abscisse ${N(x)} avec le coefficient <b>${ws[i]}</b>`).join(', ')}.<br>Quelle est l’abscisse du barycentre G ?`,
      answer: g,
      format: FMT.num({ positive: false, allowZero: true }),
      params: { kind: 'abscisse', xs, ws },
      distractors: [
        { value: sum(xs) / xs.length, trap: 'Tu as ignoré les coefficients (c’est l’isobarycentre).' },
        { value: sum(xs.map((x, i) => x * ws[i])) / xs.length, trap: 'Il faut diviser par la somme des coefficients.' },
        { value: xs.length === 2 ? (xs[0] * ws[1] + xs[1] * ws[0]) / sum(ws) : -g, trap: xs.length === 2 ? 'Coefficients inversés.' : 'Erreur de signe.' },
        { value: g + 1, trap: null },
      ],
      correction: {
        family: 'barycentre',
        recognize: 'Abscisse du barycentre = moyenne des abscisses pondérée par les coefficients.',
        steps: [
          step(`Σ coef × abscisse = ${xs.map((x, i) => `${ws[i]} × ${x < 0 ? `(${N(x)})` : N(x)}`).join(' + ')} = ${N(sum(xs.map((x, i) => x * ws[i])))}.`, 'barycentre'),
          step(`x<sub>G</sub> = ${N(sum(xs.map((x, i) => x * ws[i])))} / ${sum(ws)} = <b>${N(g)}</b>.`),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Ajouter, retirer, modifier une valeur
// ---------------------------------------------------------------------------

const moyModif = {
  id: 'moy-modif',
  label: 'Ajouter, retirer ou remplacer une valeur',
  family: 'simple',
  generate(r) {
    const variant = r.pick(['ajout', 'retrait', 'remplace', 'decalage']);
    if (variant === 'decalage') {
      const n = r.int(4, 12);
      const m = r.int(8, 40);
      const k = r.int(2, 6);
      const add = r.chance();
      const ans = add ? m + k : m * k;
      return {
        statement: `La moyenne de <b>${n} nombres</b> est <b>${m}</b>. On ${add ? `ajoute <b>${k}</b> à chacun d’eux` : `multiplie chacun d’eux par <b>${k}</b>`}.<br>Quelle est la nouvelle moyenne ?`,
        answer: ans,
        format: NUM,
        params: { kind: 'decalage', n, m, k, add },
        distractors: add
          ? [
              { value: m + k * n, trap: 'Chaque nombre augmente de ' + k + ' : la moyenne aussi augmente de ' + k + ', pas de ' + k + ' × ' + n + '.' },
              { value: m + k / n, trap: `Tu as ajouté ${k} une seule fois au total.` },
              { value: m * k, trap: null },
              { value: m, trap: null },
            ]
          : [
              { value: m + k, trap: null },
              { value: m * k * n, trap: 'C’est la nouvelle somme, pas la nouvelle moyenne.' },
              { value: m, trap: 'Multiplier tous les nombres multiplie aussi la moyenne.' },
              { value: m * k + 1, trap: null },
            ],
        correction: {
          family: 'simple',
          recognize: add ? 'Ajouter la même valeur à tous les nombres décale la moyenne d’autant.' : 'Multiplier tous les nombres par k multiplie la moyenne par k.',
          steps: [step(`Nouvelle moyenne : ${m} ${add ? '+' : '×'} ${k} = <b>${ans}</b>.`, 'simple')],
        },
      };
    }
    if (variant === 'ajout') {
      const { n, m, v } = retry(() => {
        const n = r.int(4, 15);
        const m = r.int(15, 45);
        const v = r.int(10, 70);
        const g = exactMean(n * m + v, n + 1);
        return g !== null && v !== m && g !== (m + v) / 2 ? { n, m, v } : null;
      });
      const g = exactMean(n * m + v, n + 1);
      return {
        statement: `L’âge moyen des <b>${n} membres</b> d’un club est de <b>${m} ans</b>. Un nouveau membre de <b>${v} ans</b> arrive.<br>Quel est le nouvel âge moyen ?`,
        answer: g,
        format: FMT.unit('ans'),
        params: { kind: 'ajout', n, m, v },
        distractors: [
          { value: (m + v) / 2, trap: 'Le nouveau ne compte que pour 1 sur ' + (n + 1) + ', pas pour la moitié.' },
          { value: (n * m + v) / n, trap: `Il y a maintenant ${n + 1} membres.` },
          { value: m + (v - m) / n, trap: `L’écart (${v - m}) se répartit sur ${n + 1} personnes, pas ${n}.` },
          { value: g + 1, trap: null },
        ],
        correction: {
          family: 'simple',
          recognize: 'Ajouter une valeur : on repasse par la somme totale.',
          steps: [step(`Somme : ${n} × ${m} + ${v} = ${n * m + v}.`, 'simple'), step(`Nouvelle moyenne : ${n * m + v} / ${n + 1} = <b>${U(g, 'ans')}</b>.`)],
          fast: `Écart au moyen : ${v - m >= 0 ? '+' : ''}${v - m} réparti sur ${n + 1} personnes → ${m} ${v > m ? '+' : '−'} ${N(Math.abs(v - m) / (n + 1))}.`,
        },
      };
    }
    if (variant === 'retrait') {
      const { n, m, m2 } = retry(() => {
        const n = r.int(4, 12);
        const m = r.int(10, 30);
        const m2 = m + r.int(-5, 5);
        const v = n * m - (n - 1) * m2;
        return m2 !== m && v > 0 ? { n, m, m2 } : null;
      });
      const v = n * m - (n - 1) * m2;
      return {
        statement: `La moyenne de <b>${n} nombres</b> est <b>${m}</b>. On retire l’un d’eux : la moyenne des <b>${n - 1} nombres</b> restants est <b>${m2}</b>.<br>Quel nombre a-t-on retiré ?`,
        answer: v,
        format: NUM,
        params: { kind: 'retrait', n, m, m2 },
        distractors: [
          { value: Math.abs(m - m2) || 1, trap: 'Il faut raisonner sur les sommes, pas sur les moyennes.' },
          { value: n * m - n * m2 > 0 ? n * m - n * m2 : 2 * m, trap: n * m - n * m2 > 0 ? `Il reste ${n - 1} nombres, pas ${n}.` : null },
          { value: 2 * m - m2, trap: null },
          { value: v + n, trap: null },
        ],
        correction: {
          family: 'simple',
          recognize: 'Retirer une valeur : différence des deux sommes.',
          steps: [step(`Somme initiale : ${n} × ${m} = ${n * m}.`, 'simple'), step(`Somme restante : ${n - 1} × ${m2} = ${(n - 1) * m2}.`), step(`Nombre retiré : ${n * m} − ${(n - 1) * m2} = <b>${v}</b>.`)],
        },
      };
    }
    const { n, a, x, y } = retry(() => {
      const n = r.int(4, 20);
      const a = r.int(18, 35);
      const x = r.int(18, 40);
      const y = r.int(18, 40);
      return x !== y && exactMean(n * a - x + y, n) !== null ? { n, a, x, y } : null;
    });
    const g = exactMean(n * a - x + y, n);
    return {
      statement: `Une équipe de <b>${n} joueurs</b> a un âge moyen de <b>${a} ans</b>. Un joueur de <b>${x} ans</b> est remplacé par un joueur de <b>${y} ans</b>.<br>Quel est le nouvel âge moyen ?`,
      answer: g,
      format: FMT.unit('ans'),
      params: { kind: 'remplace', n, a, x, y },
      distractors: [
        { value: a + (y - x), trap: `L’écart de ${Math.abs(y - x)} ans se répartit sur les ${n} joueurs.` },
        { value: (a + y) / 2, trap: null },
        { value: a - (y - x) / n, trap: 'Erreur de signe sur l’écart.' },
        { value: a, trap: 'Le remplacement change bien la moyenne.' },
      ],
      correction: {
        family: 'simple',
        recognize: 'Remplacer une valeur : la somme varie de (nouvelle − ancienne), répartie sur l’effectif.',
        steps: [step(`Variation de la somme : ${y} − ${x} = ${y - x}.`, 'simple'), step(`Nouvelle moyenne : ${a} ${y > x ? '+' : '−'} ${Math.abs(y - x)}/${n} = <b>${U(g, 'ans')}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Médiane, étendue
// ---------------------------------------------------------------------------

const moyMediane = {
  id: 'moy-mediane',
  label: 'Médiane, étendue et moyenne',
  family: 'position',
  generate(r) {
    const variant = r.pick(['impair', 'pair', 'etendue', 'compare']);
    const n = variant === 'impair' ? 2 * r.int(2, 4) + 1 : variant === 'pair' ? 2 * r.int(2, 4) : r.int(5, 8);
    const vals = retry(() => {
      const v = Array.from({ length: n }, () => r.int(1, 40));
      const s = [...v].sort((a, b) => a - b);
      const unsortedMid = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
      const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
      return new Set(v).size === n && unsortedMid !== med && exactMean(sum(v), n) !== null ? v : null;
    });
    const s = [...vals].sort((a, b) => a - b);
    const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    const mean = exactMean(sum(vals), n);
    const unsortedMid = n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2;
    const sortedStep = step(`Série rangée : ${list(s)}.`, 'position');
    if (variant === 'etendue') {
      return {
        statement: `Voici une série de notes : <b>${list(vals)}</b>.<br>Quelle est son étendue ?`,
        answer: s[n - 1] - s[0],
        format: NUM,
        params: { kind: 'etendue', vals },
        distractors: [
          { value: Math.abs(vals[n - 1] - vals[0]) || 1, trap: 'L’étendue est max − min, pas dernière − première valeur.' },
          { value: s[n - 1], trap: 'C’est le maximum.' },
          { value: mean, trap: 'C’est la moyenne.' },
          { value: s[n - 1] + s[0], trap: null },
        ],
        correction: {
          family: 'position',
          recognize: 'Étendue = plus grande valeur − plus petite valeur.',
          steps: [sortedStep, step(`${s[n - 1]} − ${s[0]} = <b>${s[n - 1] - s[0]}</b>.`)],
        },
      };
    }
    if (variant === 'compare') {
      return {
        statement: `Voici une série : <b>${list(vals)}</b>.<br>Combien vaut <b>moyenne − médiane</b> ?`,
        answer: dec(F(Math.round(mean * 100) - Math.round(med * 100), 100), 2),
        format: FMT.num({ positive: false, allowZero: true }),
        params: { kind: 'compare', vals },
        distractors: [
          { value: med - mean, trap: 'Ordre inversé : on demande moyenne − médiane.' },
          { value: mean - unsortedMid, trap: 'La médiane se lit sur la série <b>rangée</b>.' },
          { value: mean, trap: null },
          { value: mean - med + 1, trap: null },
        ],
        correction: {
          family: 'position',
          recognize: 'Deux indicateurs : moyenne (somme / effectif) et médiane (valeur du milieu de la série rangée).',
          steps: [step(`Moyenne : ${sum(vals)} / ${n} = ${N(mean)}.`, 'simple'), sortedStep, step(`Médiane : ${N(med)}. Différence : <b>${N(mean - med)}</b>.`)],
        },
      };
    }
    return {
      statement: `Voici une série de <b>${n} valeurs</b> : <b>${list(vals)}</b>.<br>Quelle est sa médiane ?`,
      answer: med,
      format: NUM,
      params: { kind: 'mediane', vals },
      distractors: [
        { value: unsortedMid, trap: 'Il faut d’abord <b>ranger</b> la série dans l’ordre croissant.' },
        { value: mean, trap: 'C’est la moyenne, pas la médiane.' },
        { value: n % 2 ? s[(n + 1) / 2] : s[n / 2], trap: n % 2 ? 'Décalage d’un rang.' : 'Avec un effectif pair, la médiane est la moyenne des deux valeurs centrales.' },
        { value: n % 2 ? s[(n - 3) / 2] : s[n / 2 - 1], trap: n % 2 ? 'Décalage d’un rang.' : 'Avec un effectif pair, la médiane est la moyenne des deux valeurs centrales.' },
      ],
      correction: {
        family: 'position',
        recognize: n % 2 ? 'Effectif impair : la médiane est la valeur centrale de la série rangée.' : 'Effectif pair : la médiane est la moyenne des deux valeurs centrales de la série rangée.',
        steps: [sortedStep, step(n % 2 ? `Valeur de rang ${(n + 1) / 2} : <b>${N(med)}</b>.` : `Valeurs de rangs ${n / 2} et ${n / 2 + 1} : (${s[n / 2 - 1]} + ${s[n / 2]}) / 2 = <b>${N(med)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Retrouver une répartition (barycentre inverse)
// ---------------------------------------------------------------------------

const moyProportions = {
  id: 'moy-proportions',
  label: 'Retrouver une répartition à partir d’une moyenne',
  family: 'barycentre',
  generate(r) {
    const variant = r.pick(['pct', 'pct', 'effectif', 'billets']);
    if (variant === 'billets') {
      const { pe, pa, pct } = retry(() => {
        const pe = r.int(5, 12);
        const pa = r.int(pe + 3, 25);
        const pct = 5 * r.int(2, 18);
        return dec(F(pe * (100 - pct) + pa * pct, 100), 2) !== null ? { pe, pa, pct } : null;
      });
      const m = dec(F(pe * (100 - pct) + pa * pct, 100), 2);
      return {
        statement: `Un musée vend des billets enfants à <b>${E(pe)}</b> et des billets adultes à <b>${E(pa)}</b>. Ce mois-ci, la recette moyenne par billet est de <b>${E(m)}</b>.<br>Quel pourcentage des billets vendus sont des billets adultes ?`,
        answer: pct,
        format: FMT.pct(),
        params: { kind: 'billets', pe, pa, m },
        distractors: [
          { value: 100 - pct, trap: 'C’est le pourcentage de billets enfants.' },
          { value: 50, trap: pct === 50 ? null : 'Le prix moyen n’est pas au milieu des deux tarifs.' },
          { value: dec(F(Math.round(m * 100), pa), 2) ?? (m / pa) * 100, trap: 'Tu as divisé le prix moyen par le prix adulte.' },
          { value: pct + 5, trap: null },
        ],
        correction: {
          family: 'barycentre',
          recognize: 'Le prix moyen est le barycentre des deux tarifs : sa position entre les deux donne la répartition.',
          steps: [
            step(`Écart prix moyen − tarif enfant : ${N(m)} − ${pe} = ${N(m - pe)} ; écart entre tarifs : ${pa - pe}.`, 'barycentre'),
            step(`Part d’adultes : ${N(m - pe)} / ${pa - pe} = ${N((m - pe) / (pa - pe), 4)} = <b>${P(pct)}</b>.`),
          ],
        },
      };
    }
    const { mf, mg, p, total } = retry(() => {
      const mf = r.int(9, 17);
      const mg = r.int(7, 16);
      const p = 5 * r.int(2, 18);
      const total = variant === 'effectif' ? 20 * r.int(1, 2) * (p % 10 === 0 ? 1 : 2) : null;
      const g = dec(F(mf * p + mg * (100 - p), 100), 2);
      return mf !== mg && g !== null && (total === null || (total * p) % 100 === 0) ? { mf, mg, p, total } : null;
    });
    const g = dec(F(mf * p + mg * (100 - p), 100), 2);
    if (variant === 'effectif') {
      const nf = (total * p) / 100;
      return {
        statement: `Dans une classe de <b>${total} élèves</b>, la moyenne des filles à un examen est <b>${mf}</b>, celle des garçons <b>${mg}</b>, et la moyenne de la classe <b>${N(g)}</b>.<br>Combien y a-t-il de filles ?`,
        answer: nf,
        format: FMT.int({ allowZero: true }),
        params: { kind: 'effectif', mf, mg, g, total },
        distractors: [
          { value: total - nf, trap: 'C’est le nombre de garçons.' },
          { value: total / 2, trap: nf === total / 2 ? null : 'La moyenne de la classe n’est pas au milieu des deux moyennes.' },
          { value: Math.round((total * Math.abs(mf - g)) / Math.abs(mf - mg)) || 1, trap: 'Écarts inversés : la classe est plus proche du groupe le plus nombreux.' },
          { value: nf + 1, trap: null },
        ],
        correction: {
          family: 'barycentre',
          recognize: 'Moyenne de la classe = barycentre des deux moyennes, pondéré par les effectifs.',
          steps: [
            step(`Proportion de filles : |${N(g)} − ${mg}| / |${mf} − ${mg}| = ${N(Math.abs(g - mg))} / ${Math.abs(mf - mg)} = ${N((g - mg) / (mf - mg), 4)}.`, 'barycentre'),
            step(`Filles : ${N((g - mg) / (mf - mg), 4)} × ${total} = <b>${nf}</b>.`),
          ],
        },
      };
    }
    return {
      statement: `Dans une école, la moyenne des filles à un examen est <b>${mf}</b>, celle des garçons <b>${mg}</b>, et la moyenne générale <b>${N(g)}</b>.<br>Quel est le pourcentage de filles dans l’école ?`,
      answer: p,
      format: FMT.pct(),
      params: { kind: 'pct', mf, mg, g },
      distractors: [
        { value: 100 - p, trap: 'Écarts inversés : c’est le pourcentage de garçons.' },
        { value: 50, trap: p === 50 ? null : 'La moyenne générale n’est pas au milieu : les groupes n’ont pas la même taille.' },
        { value: dec(F(Math.round(g * 100), mf), 2) ?? (g / mf) * 100, trap: 'Tu as divisé la moyenne générale par celle des filles.' },
        { value: p + 10, trap: null },
      ],
      correction: {
        family: 'barycentre',
        recognize: 'Barycentre inverse : on connaît les deux moyennes et la moyenne globale, on cherche les poids.',
        steps: [
          step(`Écart moyenne générale ↔ garçons : |${N(g)} − ${mg}| = ${N(Math.abs(g - mg))} ; écart filles ↔ garçons : |${mf} − ${mg}| = ${Math.abs(mf - mg)}.`, 'barycentre'),
          step(`Part de filles : ${N(Math.abs(g - mg))} / ${Math.abs(mf - mg)} = ${N((g - mg) / (mf - mg), 4)} = <b>${P(p)}</b>.`),
        ],
        fast: 'La moyenne globale est plus proche de la moyenne du groupe le plus nombreux.',
      },
    };
  },
};

export const TYPES = [moySimple, moyPonderee, moyGroupes, moyMelange, moyBarycentre, moyModif, moyMediane, moyProportions];
