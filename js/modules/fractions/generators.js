// Générateurs du module « Fractions et calcul ».
import { F, lcm } from '../../core/frac.js';
import { step, N, P, E, U, fr, retry, dec, FMT } from '../../core/gen.js';

const SIGNED = FMT.frac({ positive: false });
/** Fraction « empilée » avec numérateur / dénominateur HTML quelconques */
const stack = (num, den) => `<span class="frac"><span class="frac-n">${num}</span><span class="frac-d">${den}</span></span>`;
/** Fraction (positive) toujours écrite en fraction, même entière */
const frRaw = (n, d) => stack(N(n, 0), N(d, 0));
/** Fraction aléatoire irréductible, non entière, dénominateur dans [2, maxD] */
function randFrac(r, maxD = 12, maxN = null) {
  return retry(() => {
    const d = r.int(2, maxD);
    const n = r.int(1, maxN ?? 2 * d);
    const f = F(n, d);
    return f.d === d && f.n === n && !f.isInt() ? f : null;
  });
}
const signTxt = (s) => (s < 0 ? ' − ' : ' + ');

// ---------------------------------------------------------------------------
// 1. Additions et soustractions
// ---------------------------------------------------------------------------

const fracSomme = {
  id: 'frac-somme',
  label: 'Additionner et soustraire des fractions',
  family: 'addition',
  generate(r) {
    const { terms, signs } = retry(() => {
      const k = r.chance(0.6) ? 2 : 3;
      const terms = Array.from({ length: k }, () => randFrac(r, 12));
      const signs = [1, ...Array.from({ length: k - 1 }, () => (r.chance(0.55) ? 1 : -1))];
      const res = terms.reduce((s, t, i) => s.add(t.mul(signs[i])), F(0));
      const dens = new Set(terms.map((t) => t.d));
      return res.n !== 0 && dens.size === k && Math.abs(res.d) <= 200 ? { terms, signs } : null;
    });
    const res = terms.reduce((s, t, i) => s.add(t.mul(signs[i])), F(0));
    const expr = terms.map((t, i) => (i === 0 ? fr(t) : `${signTxt(signs[i])}${fr(t)}`)).join('');
    const sumN = terms.reduce((s, t, i) => s + signs[i] * t.n, 0);
    const sumD = terms.reduce((s, t) => s + t.d, 0);
    const prodD = terms.reduce((s, t) => s * t.d, 1);
    const L = terms.reduce((l, t) => lcm(l, t.d), 1);
    const flipped = signs.map((s, i) => (i === signs.length - 1 ? -s : s));
    const wrongSign = terms.reduce((s, t, i) => s.add(t.mul(flipped[i])), F(0));
    return {
      statement: `Calculer : ${expr}`,
      answer: res,
      format: SIGNED,
      params: { terms: terms.map((t) => [t.n, t.d]), signs },
      distractors: [
        { value: sumN !== 0 ? F(sumN, sumD) : F(1, sumD), trap: sumN !== 0 ? 'Tu as additionné les numérateurs entre eux et les dénominateurs entre eux : il faut d’abord un dénominateur commun.' : null },
        { value: sumN !== 0 ? F(sumN, prodD) : F(1, prodD), trap: sumN !== 0 ? 'Tu as mis au même dénominateur sans multiplier les numérateurs.' : null },
        { value: wrongSign.n !== 0 ? wrongSign : F(1, L), trap: wrongSign.n !== 0 ? 'Erreur de signe sur le dernier terme.' : null },
        { value: res.neg(), trap: 'Erreur de signe sur le résultat.' },
      ],
      correction: {
        family: 'addition',
        recognize: 'Somme de fractions : on réduit au même dénominateur (le plus petit multiple commun), puis on additionne les numérateurs.',
        steps: [
          step(`Dénominateur commun : ${L}.`, 'addition'),
          step(`${terms.map((t, i) => `${i ? signTxt(signs[i]) : ''}${frRaw(t.n * (L / t.d), L)}`).join('')} = ${stack(N(terms.reduce((s, t, i) => s + signs[i] * t.n * (L / t.d), 0), 0), N(L, 0))}.`),
          step(`Simplifié : <b>${fr(res)}</b>.`),
        ],
        tip: 'Prends le PPCM des dénominateurs plutôt que leur produit : les nombres restent petits.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 2. Multiplications et divisions
// ---------------------------------------------------------------------------

const fracProduit = {
  id: 'frac-produit',
  label: 'Multiplier et diviser des fractions',
  family: 'produit',
  generate(r) {
    const variant = r.pick(['mult', 'div', 'div', 'triple']);
    if (variant === 'triple') {
      const fs = retry(() => {
        const fs = [randFrac(r, 10, 15), randFrac(r, 10, 15), randFrac(r, 10, 15)];
        const p = fs.reduce((s, f) => s.mul(f), F(1));
        return p.d <= 12 && p.n <= 30 ? fs : null;
      });
      const p = fs.reduce((s, f) => s.mul(f), F(1));
      const withInv = fs[0].mul(fs[1]).mul(fs[2].inv());
      return {
        statement: `Calculer : ${fs.map(fr).join(' × ')}`,
        answer: p,
        format: FMT.frac(),
        params: { kind: 'triple', fs: fs.map((f) => [f.n, f.d]) },
        distractors: [
          { value: fs.reduce((s, f) => s.add(f), F(0)), trap: 'Tu as additionné au lieu de multiplier.' },
          { value: withInv, trap: 'Tu as inversé la dernière fraction.' },
          { value: F(fs.reduce((s, f) => s + f.n, 0), fs.reduce((s, f) => s * f.d, 1)), trap: null },
          { value: p.mul(2), trap: null },
        ],
        correction: {
          family: 'produit',
          recognize: 'Produit de fractions : numérateurs entre eux, dénominateurs entre eux — en simplifiant AVANT de multiplier.',
          steps: [
            step(`${stack(fs.map((f) => f.n).join(' × '), fs.map((f) => f.d).join(' × '))} : on simplifie les facteurs communs en haut et en bas.`, 'produit'),
            step(`Résultat : <b>${fr(p)}</b>.`),
          ],
          fast: 'Décompose chaque nombre en facteurs premiers (6 = 2 × 3, 15 = 3 × 5…) et barre les facteurs communs.',
        },
      };
    }
    const a = randFrac(r, 9, 12);
    const b = randFrac(r, 9, 12);
    if (variant === 'mult') {
      const p = a.mul(b);
      return {
        statement: `Calculer : ${fr(a)} × ${fr(b)}`,
        answer: p,
        format: FMT.frac(),
        params: { kind: 'mult', a: [a.n, a.d], b: [b.n, b.d] },
        distractors: [
          { value: a.div(b), trap: 'Tu as divisé au lieu de multiplier.' },
          { value: F(a.n + b.n, a.d + b.d), trap: 'Tu as additionné numérateurs et dénominateurs.' },
          { value: a.add(b), trap: 'Tu as additionné les fractions.' },
          { value: F(a.n * b.n, a.d + b.d), trap: null },
        ],
        correction: {
          family: 'produit',
          recognize: 'On multiplie les numérateurs entre eux et les dénominateurs entre eux.',
          steps: [step(`${fr(a)} × ${fr(b)} = ${stack(`${a.n} × ${b.n}`, `${a.d} × ${b.d}`)} = <b>${fr(p)}</b>.`, 'produit')],
        },
      };
    }
    const q = a.div(b);
    return {
      statement: `Calculer : ${fr(a)} ÷ ${fr(b)}`,
      answer: q,
      format: FMT.frac(),
      params: { kind: 'div', a: [a.n, a.d], b: [b.n, b.d] },
      distractors: [
        { value: a.mul(b), trap: 'Diviser par une fraction, c’est multiplier par son <b>inverse</b>.' },
        { value: q.inv(), trap: 'Tu as inversé la mauvaise fraction : on garde la première et on inverse la seconde.' },
        { value: F(a.n * b.n, a.d), trap: null },
        { value: a.sub(b).n > 0 ? a.sub(b) : b.sub(a), trap: null },
      ],
      correction: {
        family: 'produit',
        recognize: 'Diviser par une fraction = multiplier par son inverse.',
        steps: [step(`${fr(a)} ÷ ${fr(b)} = ${fr(a)} × ${frRaw(b.d, b.n)}.`, 'produit'), step(`= ${stack(`${a.n} × ${b.d}`, `${a.d} × ${b.n}`)} = <b>${fr(q)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Priorités et fractions étagées
// ---------------------------------------------------------------------------

const fracPriorites = {
  id: 'frac-priorites',
  label: 'Priorités opératoires et fractions étagées',
  family: 'priorite',
  generate(r) {
    const variant = r.pick(['etagee', 'etagee', 'prio', 'parentheses']);
    if (variant === 'etagee') {
      const p = r.int(1, 3);
      const q = r.int(1, 3);
      const k = r.int(2, 9);
      const inner = F(q).add(F(1, k)); // q + 1/k
      const val = F(p).add(inner.inv());
      return {
        statement: `Calculer : ${p} + ${stack('1', `${q} + ${stack('1', k)}`)}`,
        answer: val,
        format: FMT.frac(),
        params: { kind: 'etagee', p, q, k },
        distractors: [
          { value: F(p).add(inner), trap: 'Tu as oublié d’inverser : 1 / (a/b) = b/a.' },
          { value: F(p + 1).div(inner), trap: 'Tu as additionné avant de diviser : la barre de fraction s’applique d’abord.' },
          { value: F(p).add(F(1, q + k)), trap: 'Tu as additionné q et k comme des entiers : q + 1/k ≠ (q + k).' },
          { value: F(p).add(F(1, q)).add(F(k)), trap: 'On ne peut pas « inverser » une somme terme à terme.' },
        ],
        correction: {
          family: 'priorite',
          recognize: 'Fraction étagée : on calcule de l’intérieur vers l’extérieur.',
          steps: [
            step(`${q} + ${fr(F(1, k))} = ${fr(inner)}.`, 'addition'),
            step(`1 ÷ ${fr(inner)} = ${fr(inner.inv())}.`, 'produit'),
            step(`${p} + ${fr(inner.inv())} = <b>${fr(val)}</b>.`, 'addition'),
          ],
        },
      };
    }
    const a = randFrac(r, 8, 9);
    const b = randFrac(r, 8, 9);
    const c = randFrac(r, 8, 9);
    if (variant === 'prio') {
      const val = a.add(b.mul(c));
      return {
        statement: `Calculer : ${fr(a)} + ${fr(b)} × ${fr(c)}`,
        answer: val,
        format: FMT.frac(),
        params: { kind: 'prio', a: [a.n, a.d], b: [b.n, b.d], c: [c.n, c.d] },
        distractors: [
          { value: a.add(b).mul(c), trap: 'Priorité : la multiplication se fait <b>avant</b> l’addition.' },
          { value: a.add(b).add(c), trap: null },
          { value: a.mul(b).add(c), trap: 'Tu as multiplié les deux premières fractions.' },
          { value: a.add(b.div(c)), trap: 'Tu as divisé au lieu de multiplier.' },
        ],
        correction: {
          family: 'priorite',
          recognize: 'Sans parenthèses : × et ÷ avant + et −.',
          steps: [step(`${fr(b)} × ${fr(c)} = ${fr(b.mul(c))}.`, 'produit'), step(`${fr(a)} + ${fr(b.mul(c))} = <b>${fr(val)}</b>.`, 'addition')],
        },
      };
    }
    const [x, y] = a.cmp(b) >= 0 ? [a, b] : [b, a];
    const diff = x.sub(y).n === 0 ? x.add(y) : x.sub(y);
    const op = x.sub(y).n === 0 ? '+' : '−';
    const val = diff.div(c);
    return {
      statement: `Calculer : (${fr(x)} ${op} ${fr(y)}) ÷ ${fr(c)}`,
      answer: val,
      format: SIGNED,
      params: { kind: 'parentheses', x: [x.n, x.d], y: [y.n, y.d], c: [c.n, c.d], op },
      distractors: [
        { value: op === '−' ? x.sub(y.div(c)) : x.add(y.div(c)), trap: 'Les parenthèses se calculent en premier.' },
        { value: diff.mul(c), trap: 'Diviser par une fraction, c’est multiplier par son inverse (et non par elle-même).' },
        { value: val.inv(), trap: 'Tu as inversé la mauvaise fraction.' },
        { value: val.neg(), trap: null },
      ],
      correction: {
        family: 'priorite',
        recognize: 'Les parenthèses d’abord, puis la division (= multiplication par l’inverse).',
        steps: [step(`${fr(x)} ${op} ${fr(y)} = ${fr(diff)}.`, 'addition'), step(`${fr(diff)} × ${frRaw(c.d, c.n)} = <b>${fr(val)}</b>.`, 'produit')],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Parts successives
// ---------------------------------------------------------------------------

const PARTS = [F(1, 2), F(1, 3), F(2, 3), F(1, 4), F(3, 4), F(1, 5), F(2, 5), F(3, 5), F(1, 6), F(5, 6), F(1, 8), F(3, 8)];

const fracPart = {
  id: 'frac-part',
  label: 'Parts successives et reste',
  family: 'part',
  generate(r) {
    const variant = r.pick(['reste', 'salaire', 'reservoir', 'nombre']);
    if (variant === 'reste' || variant === 'salaire') {
      const [p1, p2] = retry(() => {
        const p1 = r.pick(PARTS);
        const p2 = r.pick(PARTS);
        return p1.add(p2).cmp(1) < 0 && !p1.eq(p2) ? [p1, p2] : null;
      });
      const rem = F(1).sub(p1).mul(F(1).sub(p2));
      const intro = `Karim dépense ${fr(p1)} de son salaire pour son loyer, puis ${fr(p2)} de <b>ce qui lui reste</b> pour ses courses.`;
      const steps = [
        step(`Après le loyer, il reste 1 − ${fr(p1)} = ${fr(F(1).sub(p1))} du salaire.`, 'part'),
        step(`Les courses en prennent ${fr(p2)} : il reste ${fr(F(1).sub(p2))} × ${fr(F(1).sub(p1))} = ${fr(rem)} du salaire.`, 'produit'),
      ];
      if (variant === 'reste') {
        return {
          statement: `${intro}<br>Quelle fraction de son salaire lui reste-t-il ?`,
          answer: rem,
          format: FMT.proba(),
          params: { kind: 'reste', p1: p1.key(), p2: p2.key() },
          distractors: [
            { value: F(1).sub(p1).sub(p2), trap: `Les ${fr(p2)} portent sur le <b>reste</b>, pas sur le salaire entier.` },
            { value: F(1).sub(rem), trap: 'C’est la part dépensée, pas ce qui reste.' },
            { value: p1.mul(p2), trap: 'Tu as multiplié les deux parts dépensées.' },
            { value: F(1).sub(p2), trap: null },
          ],
          correction: {
            family: 'part',
            recognize: '« Une part du reste » : on multiplie les fractions restantes successives.',
            steps: [steps[0], step(`Les courses en prennent ${fr(p2)} : il reste ${fr(F(1).sub(p2))} × ${fr(F(1).sub(p1))} = <b>${fr(rem)}</b> du salaire.`, 'produit')],
          },
        };
      }
      const S = rem.d * r.int(2, 12) * (r.chance() ? 10 : 20);
      const R = rem.mul(S).value();
      return {
        statement: `${intro} Il lui reste alors <b>${E(R)}</b>.<br>Quel est son salaire ?`,
        answer: S,
        format: FMT.eur(),
        params: { kind: 'salaire', p1: p1.key(), p2: p2.key(), R },
        distractors: [
          { value: F(R).div(F(1).sub(p1).sub(p2)).value(), trap: `Les ${fr(p2)} portent sur le reste, pas sur le salaire entier.` },
          { value: F(R).div(F(1).sub(rem)).value(), trap: 'Tu as divisé par la part dépensée au lieu de la part restante.' },
          { value: F(R).mul(F(1).sub(rem).add(1)).value(), trap: null },
          { value: 2 * S, trap: null },
        ],
        correction: {
          family: 'part',
          recognize: 'On calcule d’abord la fraction restante, puis : salaire = reste ÷ fraction restante.',
          steps: [...steps, step(`${fr(rem)} du salaire = ${E(R)} → salaire = ${N(R)} ÷ ${fr(rem)} = <b>${E(S)}</b>.`)],
        },
      };
    }
    if (variant === 'reservoir') {
      const { f1, f2, cap } = retry(() => {
        const f1 = r.pick(PARTS);
        const f2 = r.pick(PARTS);
        if (f2.cmp(f1) <= 0) return null;
        const g = f2.sub(f1);
        const cap = g.d * r.int(1, 8) * (g.d < 10 ? 10 : 1);
        return g.mul(cap).isInt() && cap <= 400 ? { f1, f2, cap } : null;
      });
      const V = f2.sub(f1).mul(cap).value();
      return {
        statement: `Un réservoir est rempli aux ${fr(f1)}. On y ajoute <b>${U(V, 'L')}</b> ; il est alors rempli aux ${fr(f2)}.<br>Quelle est la capacité du réservoir ?`,
        answer: cap,
        format: FMT.unit('L'),
        params: { kind: 'reservoir', f1: f1.key(), f2: f2.key(), V },
        distractors: [
          { value: F(V).div(f2).value(), trap: `Les ${N(V)} L ne représentent pas ${fr(f2)} du réservoir, mais seulement l’écart ${fr(f2)} − ${fr(f1)}.` },
          { value: F(V).div(f1).value(), trap: null },
          { value: F(V).mul(f2.sub(f1)).value(), trap: 'Tu as multiplié au lieu de diviser.' },
          { value: F(V).div(f2.add(f1)).value(), trap: null },
        ],
        correction: {
          family: 'part',
          recognize: 'Ce qu’on ajoute correspond à la différence des deux fractions.',
          steps: [step(`${fr(f2)} − ${fr(f1)} = ${fr(f2.sub(f1))} du réservoir = ${N(V)} L.`, 'addition'), step(`Capacité : ${N(V)} ÷ ${fr(f2.sub(f1))} = <b>${U(cap, 'L')}</b>.`, 'part')],
        },
      };
    }
    const { a, c, x } = retry(() => {
      const a = r.pick(PARTS);
      const c = r.pick(PARTS);
      const x = a.d * c.d * r.int(1, 6) * r.pick([1, 2, 3, 5]);
      return !a.eq(c) && x <= 1000 ? { a, c, x } : null;
    });
    const known = a.mul(x).value();
    const ans = c.mul(x).value();
    return {
      statement: `Les ${fr(a)} d’un nombre valent <b>${N(known)}</b>.<br>Combien valent les ${fr(c)} de ce nombre ?`,
      answer: ans,
      format: FMT.num(),
      params: { kind: 'nombre', a: a.key(), c: c.key(), known },
      distractors: [
        { value: c.mul(known).value(), trap: `Tu as pris les ${fr(c)} de ${N(known)}, au lieu des ${fr(c)} du nombre de départ.` },
        { value: x, trap: 'C’est le nombre lui-même.' },
        { value: F(known).mul(a).div(c).value(), trap: 'Tu as inversé les rôles des deux fractions.' },
        { value: ans * 2, trap: null },
      ],
      correction: {
        family: 'part',
        recognize: 'On retrouve d’abord le nombre entier (on divise par la fraction), puis on en prend la nouvelle fraction.',
        steps: [step(`Le nombre : ${N(known)} ÷ ${fr(a)} = ${N(x)}.`, 'produit'), step(`Ses ${fr(c)} : ${fr(c)} × ${N(x)} = <b>${N(ans)}</b>.`, 'part')],
        fast: `En une ligne : ${N(known)} × ${fr(c.div(a))} = ${N(ans)}.`,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Comparer et encadrer
// ---------------------------------------------------------------------------

function closeFractions(r, count, lo, hi) {
  return retry(() => {
    const out = [];
    const seen = new Set();
    for (let tries = 0; tries < 200 && out.length < count; tries++) {
      const d = r.int(3, 19);
      const n = r.int(1, d - 1);
      const f = F(n, d);
      if (f.d !== d || seen.has(f.key())) continue;
      const v = f.value();
      if (v < lo || v > hi) continue;
      seen.add(f.key());
      out.push(f);
    }
    return out.length === count ? out : null;
  });
}

const fracComparer = {
  id: 'frac-comparer',
  label: 'Comparer et encadrer des fractions',
  family: 'comparaison',
  generate(r) {
    const variant = r.pick(['max', 'min', 'entre']);
    if (variant === 'entre') {
      const { lo, hi, inside, outs } = retry(() => {
        const lo = F(r.int(1, 7), r.int(3, 9));
        const hi = lo.add(F(1, r.int(4, 12)));
        if (lo.cmp(1) >= 0 || hi.cmp(1) > 0 || lo.d === 1 || hi.d === 1) return null;
        const fs = closeFractions(r, 12, lo.value() - 0.15, hi.value() + 0.15);
        const inside = fs.filter((f) => f.cmp(lo) > 0 && f.cmp(hi) < 0);
        const outs = fs.filter((f) => f.cmp(lo) < 0 || f.cmp(hi) > 0);
        return inside.length >= 1 && outs.length >= 4 ? { lo, hi, inside: inside[0], outs: outs.slice(0, 4) } : null;
      });
      return {
        statement: `Laquelle de ces fractions est comprise <b>strictement entre ${fr(lo)} et ${fr(hi)}</b> ?`,
        answer: inside,
        format: FMT.frac({ order: 'shuffle' }),
        params: { kind: 'entre', lo: lo.key(), hi: hi.key() },
        distractors: outs.map((f) => ({ value: f, trap: `${fr(f)} ≈ ${N(f.value(), 3)} est ${f.cmp(lo) < 0 ? `plus petite que ${fr(lo)} ≈ ${N(lo.value(), 3)}` : `plus grande que ${fr(hi)} ≈ ${N(hi.value(), 3)}`}.` })),
        correction: {
          family: 'comparaison',
          recognize: 'Encadrement : on compare chaque fraction aux deux bornes (valeur décimale approchée ou produit en croix).',
          steps: [
            step(`Bornes : ${fr(lo)} ≈ ${N(lo.value(), 3)} et ${fr(hi)} ≈ ${N(hi.value(), 3)}.`),
            step(`${fr(inside)} ≈ ${N(inside.value(), 3)} → <b>dans l’intervalle</b>.`, 'comparaison'),
          ],
          fast: 'Produit en croix : a/b &lt; c/d ⇔ a × d &lt; c × b (dénominateurs positifs).',
        },
      };
    }
    const fs = retry(() => {
      const center = 0.3 + 0.6 * r.next();
      const fs = closeFractions(r, 5, center - 0.07, center + 0.07);
      return fs;
    });
    const sorted = [...fs].sort((x, y) => x.cmp(y));
    const ans = variant === 'max' ? sorted[4] : sorted[0];
    const others = fs.filter((f) => !f.eq(ans));
    return {
      statement: `Quelle est la plus ${variant === 'max' ? 'grande' : 'petite'} de ces fractions ?`,
      answer: ans,
      format: FMT.frac({ order: 'shuffle' }),
      params: { kind: variant, fs: fs.map((f) => f.key()) },
      distractors: others.map((f) => ({
        value: f,
        trap: `${fr(f)} ${variant === 'max' ? '&lt;' : '&gt;'} ${fr(ans)} : ${f.n} × ${ans.d} = ${f.n * ans.d} ${variant === 'max' ? '&lt;' : '&gt;'} ${ans.n} × ${f.d} = ${ans.n * f.d}.`,
      })),
      correction: {
        family: 'comparaison',
        recognize: 'Fractions proches : on les compare deux à deux par produit en croix, ou avec leur valeur décimale.',
        steps: [
          step(sorted.map((f) => `${fr(f)} ≈ ${N(f.value(), 3)}`).join(' ; ') + '.', 'comparaison'),
          step(`La plus ${variant === 'max' ? 'grande' : 'petite'} : <b>${fr(ans)}</b>.`),
        ],
        fast: 'a/b > c/d ⇔ a × d > c × b. Autre astuce : compare l’écart à 1 (1 − a/b) quand les fractions sont proches de 1.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Fractions, décimaux, pourcentages
// ---------------------------------------------------------------------------

const KNOWN = [
  [1, 8], [3, 8], [5, 8], [7, 8], [1, 5], [2, 5], [3, 5], [4, 5], [1, 4], [3, 4], [1, 20], [3, 20], [7, 20], [9, 20],
  [1, 25], [2, 25], [3, 25], [4, 25], [5, 4], [7, 4], [5, 2], [1, 16], [3, 16], [5, 16], [1, 40], [3, 40], [6, 5], [9, 8],
].map(([n, d]) => F(n, d));

const fracConversion = {
  id: 'frac-conversion',
  label: 'Fractions, décimaux et pourcentages',
  family: 'conversion',
  generate(r) {
    const f = r.pick(KNOWN);
    const d = dec(f, 4);
    const variant = r.pick(['dec2frac', 'frac2pct', 'pct2frac', 'frac2dec']);
    const digits = String(d).split('.')[1] || '';
    if (variant === 'dec2frac' || variant === 'pct2frac') {
      const pct = dec(f.mul(100), 2);
      const shown = variant === 'dec2frac' ? N(d, 4) : P(pct);
      return {
        statement: `Quelle fraction est égale à <b>${shown}</b> ?`,
        answer: f,
        format: FMT.frac(),
        params: { kind: variant, value: variant === 'dec2frac' ? d : pct },
        distractors: [
          { value: F(Math.round(d * 10 ** digits.length), 10 ** Math.max(1, digits.length - 1)), trap: 'Mauvaise puissance de 10 : il y a autant de zéros que de chiffres après la virgule.' },
          { value: f.inv(), trap: 'C’est l’inverse.' },
          { value: F(f.n + 1, f.d), trap: null },
          { value: F(f.n, f.d + 1), trap: null },
        ],
        correction: {
          family: 'conversion',
          recognize: `${variant === 'pct2frac' ? `${P(pct)} = ${N(d, 4)} ; ` : ''}un décimal s’écrit comme une fraction de dénominateur 10, 100, 1 000…, que l’on simplifie.`,
          steps: [step(`${N(d, 4)} = ${frRaw(Math.round(d * 10 ** digits.length), 10 ** digits.length)} = <b>${fr(f)}</b>.`, 'conversion')],
          tip: 'À connaître : 1/8 = 0,125 ; 1/16 = 0,0625 ; 1/20 = 0,05 ; 1/25 = 0,04 ; 1/40 = 0,025.',
        },
      };
    }
    if (variant === 'frac2pct') {
      const pct = dec(f.mul(100), 2);
      return {
        statement: `Combien vaut ${fr(f)} en pourcentage ?`,
        answer: pct,
        format: FMT.pct(),
        params: { kind: 'frac2pct', f: f.key() },
        distractors: [
          { value: pct / 10, trap: 'Erreur de virgule.' },
          { value: dec(F(100 * f.d, f.n), 2) ?? (100 * f.d) / f.n, trap: 'Tu as calculé l’inverse (dénominateur ÷ numérateur).' },
          { value: Number(`${f.n}${f.d}`) <= 1000 ? Number(`${f.n}${f.d}`) / (f.n >= f.d ? 1 : 10) : pct * 2, trap: null },
          { value: pct + 5, trap: null },
        ],
        correction: {
          family: 'conversion',
          recognize: 'En pourcentage : on multiplie par 100.',
          steps: [step(`${fr(f)} = ${f.n} ÷ ${f.d} = ${N(d, 4)} = <b>${P(pct)}</b>.`, 'conversion')],
        },
      };
    }
    return {
      statement: `Quelle est l’écriture décimale de ${fr(f)} ?`,
      answer: d,
      format: FMT.num({ decimals: 4 }),
      params: { kind: 'frac2dec', f: f.key() },
      distractors: [
        { value: Number(`${f.n}.${f.d}`), trap: 'Une fraction n’est pas « numérateur virgule dénominateur ».' },
        { value: f.d / f.n, trap: 'Tu as divisé le dénominateur par le numérateur.' },
        { value: d * 10, trap: 'Erreur de virgule.' },
        { value: d / 10, trap: 'Erreur de virgule.' },
      ],
      correction: {
        family: 'conversion',
        recognize: 'a/b = a ÷ b.',
        steps: [step(`${f.n} ÷ ${f.d} = <b>${N(d, 4)}</b>.`, 'conversion')],
        fast: f.d === 8 || f.d === 16 ? 'Pars de 1/8 = 0,125 (et 1/16 = 0,0625).' : f.d === 25 ? '1/25 = 4/100 = 0,04.' : null,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Puissances et racines
// ---------------------------------------------------------------------------

const fracPuissances = {
  id: 'frac-puissances',
  label: 'Puissances et racines',
  family: 'puissance',
  generate(r) {
    const variant = r.pick(['pow', 'pow', 'regles', 'racine']);
    if (variant === 'pow') {
      const { a, b, k, neg } = retry(() => {
        const a = r.int(1, 5);
        const b = r.int(2, 5);
        const k = r.pick([2, 3, -1, -2, -3]);
        const neg = r.chance(0.3) && k > 0;
        return F(a, b).d === b && a !== b && Math.abs(k) <= (Math.max(a, b) >= 4 ? 2 : 3) ? { a, b, k, neg } : null;
      });
      const base = F(neg ? -a : a, b);
      const val = base.pow(k);
      const kk = Math.abs(k);
      const baseHtml = `(${neg ? '−' : ''}${fr(F(a, b))})`;
      const distractors =
        k < 0
          ? [
              { value: base.pow(kk), trap: 'Un exposant négatif signifie qu’on prend l’<b>inverse</b> : a<sup>−n</sup> = 1/a<sup>n</sup>.' },
              { value: val.neg(), trap: 'Un exposant négatif ne rend pas le nombre négatif.' },
              { value: F(b * kk, a), trap: 'Tu as multiplié par l’exposant au lieu d’élever à la puissance.' },
              { value: F(b ** kk, a), trap: 'Le dénominateur aussi doit être élevé à la puissance.' },
            ]
          : [
              { value: F((neg ? -1 : 1) ** k * a ** k, b), trap: 'Le dénominateur aussi doit être élevé à la puissance.' },
              { value: F((neg ? -1 : 1) * a * k, b), trap: 'Tu as multiplié par l’exposant au lieu d’élever à la puissance.' },
              { value: val.neg(), trap: neg ? `Signe : un nombre négatif élevé à une puissance ${k % 2 ? 'impaire reste négatif' : 'paire devient positif'}.` : null },
              { value: val.inv(), trap: 'C’est l’inverse.' },
            ];
      return {
        statement: `Calculer : ${baseHtml}<sup>${k < 0 ? '−' : ''}${kk}</sup>`,
        answer: val,
        format: SIGNED,
        params: { kind: 'pow', base: base.key(), k },
        distractors,
        correction: {
          family: 'puissance',
          recognize: k < 0 ? 'Exposant négatif : on inverse la fraction, puis on élève à la puissance positive.' : 'On élève le numérateur ET le dénominateur à la puissance.',
          steps:
            k < 0
              ? kk === 1
                ? [step(`${baseHtml}<sup>−1</sup> est l’inverse de ${fr(base)} : <b>${fr(val)}</b>.`, 'puissance')]
                : [step(`${baseHtml}<sup>−${kk}</sup> = (${fr(base.inv())})<sup>${kk}</sup>.`, 'puissance'), step(`= ${stack(`${b}<sup>${kk}</sup>`, `${a}<sup>${kk}</sup>`)} = <b>${fr(val)}</b>.`)]
              : [step(`${baseHtml}<sup>${k}</sup> = ${neg ? (k % 2 ? '−' : '+') : ''}${stack(`${a}<sup>${k}</sup>`, `${b}<sup>${k}</sup>`)} = <b>${fr(val)}</b>.`, 'puissance')],
        },
      };
    }
    if (variant === 'regles') {
      const [base, b2, b3] = r.pick([[2, 4, 8], [3, 9, 27], [5, 25, 125]]);
      const { x, y, z } = retry(() => {
        const x = r.int(1, 7);
        const y = r.int(1, 4);
        const z = r.int(1, 4);
        const e = x + 2 * y - 3 * z;
        const lim = base === 2 ? 7 : base === 3 ? 4 : 3;
        return Math.abs(e) <= lim && e !== x + y - z ? { x, y, z } : null;
      });
      const e = x + 2 * y - 3 * z;
      const pw = (ex) => F(base).pow(ex);
      return {
        statement: `Calculer : ${stack(`${base}<sup>${x}</sup> × ${b2}<sup>${y}</sup>`, `${b3}<sup>${z}</sup>`)}`,
        answer: pw(e),
        format: FMT.frac(),
        params: { kind: 'regles', base, x, y, z },
        distractors: [
          { value: pw(x + y - z), trap: `Il faut d’abord tout écrire en base ${base} : ${b2} = ${base}², ${b3} = ${base}³.` },
          { value: base ** (x + 2 * y + 3 * z) < 1e7 ? pw(x + 2 * y + 3 * z) : pw(e + 2), trap: base ** (x + 2 * y + 3 * z) < 1e7 ? 'Diviser par une puissance, c’est <b>soustraire</b> l’exposant.' : null },
          { value: pw(e + 1), trap: null },
          { value: pw(-e).eq(pw(e)) ? pw(e - 1) : pw(-e), trap: 'Erreur de signe sur l’exposant.' },
        ],
        correction: {
          family: 'puissance',
          recognize: 'Puissances de bases différentes mais « cousines » : on ramène tout à la même base.',
          steps: [
            step(`${b2}<sup>${y}</sup> = ${base}<sup>${2 * y}</sup> et ${b3}<sup>${z}</sup> = ${base}<sup>${3 * z}</sup>.`, 'puissance'),
            step(`${base}<sup>${x} + ${2 * y} − ${3 * z}</sup> = ${base}<sup>${e}</sup> = <b>${fr(pw(e))}</b>.`),
          ],
          tip: 'aⁿ × aᵐ = aⁿ⁺ᵐ ; aⁿ / aᵐ = aⁿ⁻ᵐ ; (aⁿ)ᵐ = aⁿᵐ.',
        },
      };
    }
    const { n, d } = retry(() => {
      const n = r.int(1, 15);
      const d = r.pick([10, 100]);
      return n % 10 !== 0 ? { n, d } : null;
    });
    const sq = dec(F(n * n, d * d), 4);
    const root = dec(F(n, d), 2);
    return {
      statement: `Calculer : √${N(sq, 4)}`,
      answer: root,
      format: FMT.num({ decimals: 4 }),
      params: { kind: 'racine', sq },
      distractors: [
        { value: root / 10, trap: `Erreur de virgule : ${N(root, 4)}² = ${N(sq, 4)}, alors que (${N(root / 10, 4)})² = ${N((root / 10) ** 2, 6)}.` },
        { value: root * 10, trap: 'Erreur de virgule.' },
        { value: sq / 2, trap: 'La racine carrée n’est pas la moitié.' },
        { value: root * 2, trap: null },
      ],
      correction: {
        family: 'puissance',
        recognize: 'Racine d’un décimal : on l’écrit comme une fraction de puissances de 10.',
        steps: [step(`${N(sq, 4)} = ${frRaw(n * n, d * d)} = (${frRaw(n, d)})².`, 'puissance'), step(`√${N(sq, 4)} = <b>${N(root, 4)}</b>.`)],
        tip: 'Le nombre de décimales d’un carré est le double de celui de sa racine.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Proportionnalité
// ---------------------------------------------------------------------------

const fracProportion = {
  id: 'frac-proportion',
  label: 'Proportionnalité et règle de trois',
  family: 'proportion',
  generate(r) {
    const variant = r.pick(['prix', 'recette', 'echelle', 'conso']);
    if (variant === 'echelle') {
      const scale = r.pick([10000, 20000, 25000, 50000, 100000, 200000]);
      const cm = r.pick([1.5, 2, 2.4, 3, 3.5, 4, 4.8, 5, 6, 7.2, 8, 12]);
      const km = dec(F(Math.round(cm * 10) * scale, 10 * 100000), 3);
      if (km === null) return fracProportion.generate(r);
      return {
        statement: `Sur une carte à l’échelle <b>1/${N(scale)}</b>, deux villages sont séparés de <b>${U(cm, 'cm')}</b>.<br>Quelle est la distance réelle entre eux ?`,
        answer: km,
        format: FMT.unit('km', { decimals: 3 }),
        params: { kind: 'echelle', scale, cm },
        distractors: [
          { value: km * 10, trap: 'Erreur de conversion : 1 km = 100 000 cm.' },
          { value: km / 10, trap: 'Erreur de conversion : 1 km = 100 000 cm.' },
          { value: km * 100, trap: null },
          { value: (cm * scale) / 1000, trap: 'Tu as converti en mètres au lieu de kilomètres.' },
        ],
        correction: {
          family: 'proportion',
          recognize: `Échelle 1/${N(scale)} : 1 cm sur la carte = ${N(scale)} cm en réalité.`,
          steps: [step(`${N(cm)} × ${N(scale)} = ${N(cm * scale)} cm.`, 'proportion'), step(`${N(cm * scale)} cm = ${N((cm * scale) / 100)} m = <b>${U(km, 'km', 3)}</b>.`, 'conversion')],
          tip: `Astuce : 1 cm = ${N(scale / 100000, 3)} km sur cette carte.`,
        },
      };
    }
    if (variant === 'conso') {
      const c = r.pick([4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 9]);
      const dist = 10 * r.int(5, 80);
      const L = dec(F(Math.round(c * 10) * dist, 1000), 2);
      return {
        statement: `Une voiture consomme <b>${N(c)} L aux 100 km</b>.<br>Combien de litres consomme-t-elle pour parcourir <b>${U(dist, 'km')}</b> ?`,
        answer: L,
        format: FMT.unit('L'),
        params: { kind: 'conso', c, dist },
        distractors: [
          { value: (c * dist) / 10, trap: 'Erreur de virgule : on divise par 100 (consommation « aux 100 km »).' },
          { value: dist / c, trap: 'Tu as divisé la distance par la consommation.' },
          { value: (c * 100) / dist, trap: 'Rapport inversé.' },
          { value: L + c, trap: null },
        ],
        correction: {
          family: 'proportion',
          recognize: 'Consommation proportionnelle à la distance.',
          steps: [step(`Pour 1 km : ${N(c)} / 100 = ${N(c / 100, 4)} L.`, 'proportion'), step(`Pour ${N(dist)} km : ${N(c / 100, 4)} × ${N(dist)} = <b>${U(L, 'L')}</b>.`)],
        },
      };
    }
    const { q1, q2, p1 } = retry(() => {
      const q1 = r.int(2, 8);
      const q2 = r.int(2, 15);
      const p1 = variant === 'prix' ? dec(F(r.pick([12, 15, 18, 24, 25, 30, 32, 36, 45, 48, 60, 75, 80]) * q1, 10), 2) : 50 * r.int(1, 12);
      const p2 = dec(F(Math.round(p1 * 10) * q2, 10 * q1), 2);
      return q1 !== q2 && p2 !== null ? { q1, q2, p1 } : null;
    });
    const p2 = dec(F(Math.round(p1 * 10) * q2, 10 * q1), 2);
    const isPrix = variant === 'prix';
    const what = isPrix ? r.pick(['kg de pommes', 'kg de cerises', 'litres d’huile d’olive', 'mètres de tissu']) : null;
    return {
      statement: isPrix
        ? `<b>${q1} ${what}</b> coûtent <b>${E(p1)}</b>.<br>Combien coûtent <b>${q2} ${what}</b> ?`
        : `Une recette pour <b>${q1} personnes</b> demande <b>${N(p1)} g</b> de farine.<br>Quelle quantité de farine faut-il pour <b>${q2} personnes</b> ?`,
      answer: p2,
      format: isPrix ? FMT.eur() : FMT.unit('g'),
      params: { kind: variant, q1, q2, p1 },
      distractors: [
        { value: p1 + (q2 - q1), trap: 'La proportionnalité se traduit par une multiplication, pas par un ajout.' },
        { value: p1 * q2, trap: `Tu as oublié de ramener d’abord à 1 (division par ${q1}).` },
        { value: (p1 * q1) / q2, trap: 'Rapport inversé.' },
        { value: p2 * 2, trap: null },
      ],
      correction: {
        family: 'proportion',
        recognize: 'Situation de proportionnalité : on ramène à l’unité (règle de trois).',
        steps: [
          step(`Pour 1 ${isPrix ? what.split(' ')[0] : 'personne'} : ${N(p1)} / ${q1} = ${N(p1 / q1, 4)}${isPrix ? ' €' : ' g'}.`, 'proportion'),
          step(`Pour ${q2} : ${N(p1 / q1, 4)} × ${q2} = <b>${isPrix ? E(p2) : U(p2, 'g')}</b>.`),
        ],
        fast: `Coefficient : × ${q2}/${q1} = × ${fr(F(q2, q1))}.`,
      },
    };
  },
};

export const TYPES = [fracSomme, fracProduit, fracPriorites, fracPart, fracComparer, fracConversion, fracPuissances, fracProportion];
