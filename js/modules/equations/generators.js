// Générateurs du module « Équations et inéquations ».
import { F, lcm } from '../../core/frac.js';
import { step, N, fr, retry, term, lin, par, FMT, NAMES } from '../../core/gen.js';

const INT = FMT.intSigned();
const POS = FMT.int();
const stack = (num, den) => `<span class="frac"><span class="frac-n">${num}</span><span class="frac-d">${den}</span></span>`;
const nz = (r, a, b) => retry(() => {
  const x = r.int(a, b);
  return x !== 0 ? x : null;
});
const isInt = (x) => Number.isInteger(x);
/** Écrit a·x² + b·x + c */
const quad = (a, b, c) => term(a, 'x²', true) + term(b, 'x') + term(c);
const MULT = { 2: 'double', 3: 'triple', 4: 'quadruple', 5: 'quintuple' };

// ---------------------------------------------------------------------------
// 1. Équations du premier degré
// ---------------------------------------------------------------------------

const eqLineaire = {
  id: 'eq-lineaire',
  label: 'Équations du premier degré',
  family: 'lineaire',
  generate(r) {
    const variant = r.pick(['dev', 'dev', 'fractions', 'croix']);
    if (variant === 'fractions') {
      const { p, q, x } = retry(() => {
        const p = r.int(2, 6);
        const q = r.int(2, 6);
        if (p === q) return null;
        const x = lcm(p, q) * r.int(1, 6);
        return isInt((x * (p + q)) / (p * q)) ? { p, q, x } : null;
      });
      const s = (x * (p + q)) / (p * q);
      return {
        statement: `Résoudre : ${stack('x', p)} + ${stack('x', q)} = ${s}<br>Quelle est la valeur de x ?`,
        answer: x,
        format: INT,
        params: { kind: 'fractions', p, q, s },
        distractors: [
          { value: s * (p + q), trap: `On n’additionne pas les dénominateurs : x/${p} + x/${q} ≠ x/${p + q}.` },
          { value: s * p * q, trap: `Tu as multiplié par ${p * q} sans multiplier chaque terme : ${q}x + ${p}x = ${s * p * q}.` },
          { value: -x, trap: 'Erreur de signe.' },
          { value: (s * p * q) / 2, trap: null },
        ],
        correction: {
          family: 'lineaire',
          recognize: 'Équation avec des fractions : on multiplie tout par le dénominateur commun.',
          steps: [
            step(`× ${lcm(p, q)} : ${N(lcm(p, q) / p)}x + ${N(lcm(p, q) / q)}x = ${N(s * lcm(p, q))}.`, 'lineaire'),
            step(`${N(lcm(p, q) / p + lcm(p, q) / q)}x = ${N(s * lcm(p, q))} → x = <b>${N(x)}</b>.`),
          ],
          fast: `Vérifie : ${N(x)}/${p} + ${N(x)}/${q} = ${N(x / p)} + ${N(x / q)} = ${s}. ✔`,
        },
      };
    }
    if (variant === 'croix') {
      const { p, q, x, a, b } = retry(() => {
        const p = r.int(2, 7);
        const q = r.int(2, 7);
        const x = nz(r, -12, 15);
        const k = nz(r, -5, 6);
        const a = p * k - x;
        const b = x - q * k;
        return p !== q && a !== 0 && b !== 0 ? { p, q, x, a, b } : null;
      });
      const wrong = (-q * b - p * a) / (p - q);
      return {
        statement: `Résoudre : ${stack(lin(1, a), p)} = ${stack(lin(1, -b), q)}<br>Quelle est la valeur de x ?`,
        answer: x,
        format: INT,
        params: { kind: 'croix', p, q, a, b },
        distractors: [
          { value: -x, trap: 'Erreur de signe en regroupant les termes.' },
          { value: isInt(wrong) && wrong !== x ? wrong : x + 2, trap: isInt(wrong) && wrong !== x ? 'Produit en croix inversé : a/b = c/d ⇔ a × d = b × c.' : null },
          { value: isInt((q * a + p * b) / (q - p)) ? (q * a + p * b) / (q - p) : x - 3, trap: isInt((q * a + p * b) / (q - p)) ? 'Erreur de signe en développant.' : null },
          { value: x + 1, trap: null },
        ],
        correction: {
          family: 'lineaire',
          recognize: 'Égalité de deux fractions : produit en croix.',
          steps: [
            step(`${q}(${lin(1, a)}) = ${p}(${lin(1, -b)}) → ${lin(q, q * a)} = ${lin(p, -p * b)}.`, 'lineaire'),
            step(`${N(q - p)}x = ${N(-p * b - q * a)} → x = <b>${N(x)}</b>.`),
          ],
        },
      };
    }
    const { a, b, c, d, x } = retry(() => {
      const a = r.int(2, 6);
      const d = r.int(1, 7);
      const b = nz(r, -9, 9);
      const c = r.int(-9, 9);
      const x = nz(r, -12, 12);
      return a !== d ? { a, b, c, d, x } : null;
    });
    const e = a * (x + b) + c - d * x;
    const alt1 = (e - b - c) / (a - d);
    const alt2 = (e - a * b + c) / (a - d);
    const alt3 = (e - a * b - c) / (a + d);
    return {
      statement: `Résoudre : ${a}(${lin(1, b)})${term(c)} = ${lin(d, e)}<br>Quelle est la valeur de x ?`,
      answer: x,
      format: INT,
      params: { kind: 'dev', a, b, c, d, e },
      distractors: [
        { value: -x, trap: 'Erreur de signe en changeant un terme de côté.' },
        { value: isInt(alt1) ? alt1 : x + 2, trap: isInt(alt1) ? `En développant, il faut multiplier ${par(b)} par ${a} aussi : ${a}(${lin(1, b)}) = ${lin(a, a * b)}.` : null },
        { value: c !== 0 && isInt(alt2) ? alt2 : x - 2, trap: c !== 0 && isInt(alt2) ? `Tu n’as pas changé le signe de ${par(c)} en le passant de l’autre côté.` : null },
        { value: isInt(alt3) ? alt3 : x + 1, trap: isInt(alt3) ? `Tu as ajouté ${d}x au lieu de le soustraire.` : null },
      ],
      correction: {
        family: 'lineaire',
        recognize: 'Premier degré : on développe, on regroupe les x d’un côté et les nombres de l’autre.',
        steps: [
          step(`Développement : ${lin(a, a * b)}${term(c)} = ${lin(d, e)}.`),
          step(`${a}x − ${d}x = ${N(e)} − ${par(a * b + c)} → ${term(a - d, 'x', true)} = ${N(e - a * b - c)}.`, 'lineaire'),
          step(`x = ${N(e - a * b - c)} / ${par(a - d)} = <b>${N(x)}</b>.`),
        ],
        fast: 'Au Tage Mage, tester les réponses proposées est souvent plus rapide que résoudre.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 2. Systèmes
// ---------------------------------------------------------------------------

const eqSysteme = {
  id: 'eq-systeme',
  label: 'Systèmes de deux équations',
  family: 'systeme',
  generate(r) {
    const variant = r.pick(['somme', 'coefs', 'billets', 'animaux']);
    if (variant === 'somme') {
      const x = r.int(-10, 30);
      const y = retry(() => {
        const y = r.int(-10, 25);
        return y !== x && x + y !== 0 && x - y !== 0 ? y : null;
      });
      const ask = r.pick(['x', 'y', 'xy']);
      const S = x + y;
      const Dd = x - y;
      const ans = ask === 'x' ? x : ask === 'y' ? y : x * y;
      return {
        statement: `On sait que <b>x + y = ${N(S)}</b> et <b>x − y = ${N(Dd)}</b>.<br>Combien vaut ${ask === 'xy' ? 'le produit xy' : ask} ?`,
        answer: ans,
        format: INT,
        params: { kind: 'somme', S, D: Dd, ask },
        distractors:
          ask === 'xy'
            ? [
                { value: S * Dd, trap: '(x + y)(x − y) = x² − y², pas xy.' },
                { value: x * x - y * y, trap: 'C’est x² − y².' },
                { value: -ans, trap: 'Erreur de signe.' },
                { value: x + y, trap: null },
              ]
            : [
                { value: ask === 'x' ? y : x, trap: `Tu as calculé ${ask === 'x' ? 'y' : 'x'}.` },
                { value: ask === 'x' ? S + Dd : S - Dd, trap: 'Tu as oublié de diviser par 2.' },
                { value: -ans, trap: 'Erreur de signe.' },
                { value: ans + 1, trap: null },
              ],
        correction: {
          family: 'systeme',
          recognize: 'Somme et différence : on additionne (ou soustrait) les deux équations.',
          steps: [
            step(`(x + y) + (x − y) = 2x = ${N(S + Dd)} → x = ${N(x)}.`, 'systeme'),
            step(`y = ${N(S)} − ${par(x)} = ${N(y)}.`),
            step(`Réponse : <b>${N(ans)}</b>.`),
          ],
        },
      };
    }
    if (variant === 'coefs') {
      const { a1, b1, a2, b2, x, y } = retry(() => {
        const a1 = r.int(1, 5);
        const b1 = nz(r, -4, 5);
        const a2 = nz(r, -4, 5);
        const b2 = nz(r, -4, 5);
        const x = r.int(-6, 9);
        const y = r.int(-6, 9);
        return a1 * b2 - a2 * b1 !== 0 && x !== y && x + y !== 0 ? { a1, b1, a2, b2, x, y } : null;
      });
      const c1 = a1 * x + b1 * y;
      const c2 = a2 * x + b2 * y;
      return {
        statement: `On considère le système :<br><b>${lin(a1, 0).replace(/^0$/, '')}${term(b1, 'y')} = ${N(c1)}</b><br><b>${lin(a2, 0).replace(/^0$/, '')}${term(b2, 'y')} = ${N(c2)}</b><br>Combien vaut x + y ?`,
        answer: x + y,
        format: INT,
        params: { kind: 'coefs', a1, b1, c1, a2, b2, c2 },
        distractors: [
          { value: x - y, trap: 'C’est x − y.' },
          { value: x * y, trap: 'C’est xy.' },
          { value: -(x + y), trap: 'Erreur de signe.' },
          { value: c1 + c2, trap: 'Ajouter les deux équations ne donne x + y que si les coefficients s’y prêtent.' },
        ],
        correction: {
          family: 'systeme',
          recognize: 'Système linéaire : combinaison (on élimine une inconnue) ou substitution.',
          steps: [
            step(`On élimine y : ${par(b2)} × (1) − ${par(b1)} × (2) → ${N(a1 * b2 - a2 * b1)}x = ${N(c1 * b2 - c2 * b1)} → x = ${N(x)}.`, 'systeme'),
            step(`On remplace dans (1) : y = ${N(y)}.`),
            step(`x + y = <b>${N(x + y)}</b>.`),
          ],
          fast: 'Teste les couples (x, y) : vérifier une réponse est plus rapide que résoudre.',
        },
      };
    }
    if (variant === 'billets') {
      const { p1, p2, n1, n2 } = retry(() => {
        const p1 = r.pick([8, 9, 10, 12, 14, 15, 18, 20, 25]);
        const p2 = r.pick([4, 5, 6, 7, 8, 10, 12]);
        const n1 = r.int(10, 150);
        const n2 = r.int(10, 150);
        return p1 > p2 && n1 !== n2 ? { p1, p2, n1, n2 } : null;
      });
      const n = n1 + n2;
      const R = p1 * n1 + p2 * n2;
      return {
        statement: `Un cinéma vend des places à <b>${p1} €</b> (plein tarif) et à <b>${p2} €</b> (tarif réduit). Ce soir, il a vendu <b>${n} places</b> pour une recette de <b>${N(R)} €</b>.<br>Combien de places au plein tarif a-t-il vendues ?`,
        answer: n1,
        format: POS,
        params: { kind: 'billets', p1, p2, n, R },
        distractors: [
          { value: n2, trap: 'C’est le nombre de places au tarif réduit.' },
          { value: Math.round(R / p1), trap: 'Toutes les places ne sont pas au plein tarif.' },
          { value: Math.round(n / 2), trap: null },
          { value: R - p2 * n, trap: `Tu as oublié de diviser par l’écart de prix (${p1 - p2} €).` },
        ],
        correction: {
          family: 'systeme',
          recognize: 'Deux inconnues (places pleines x, réduites y) et deux informations (nombre, recette).',
          steps: [
            step(`x + y = ${n} et ${p1}x + ${p2}y = ${N(R)}.`, 'systeme'),
            step(`Si toutes étaient à ${p2} € : ${N(p2 * n)} €. Il manque ${N(R - p2 * n)} €, et chaque place pleine rapporte ${p1 - p2} € de plus.`),
            step(`x = ${N(R - p2 * n)} / ${p1 - p2} = <b>${n1}</b>.`),
          ],
          fast: 'Méthode « tout au même tarif » : on suppose tout au prix bas, l’excédent vient des places chères.',
        },
      };
    }
    const lapins = r.int(3, 40);
    const poules = r.int(3, 40);
    const H = lapins + poules;
    const L = 4 * lapins + 2 * poules;
    const askL = r.chance();
    return {
      statement: `Dans une ferme, il y a des poules et des lapins. On compte <b>${H} têtes</b> et <b>${L} pattes</b>.<br>Combien y a-t-il de ${askL ? 'lapins' : 'poules'} ?`,
      answer: askL ? lapins : poules,
      format: POS,
      params: { kind: 'animaux', H, L, askL },
      distractors: [
        { value: askL ? poules : lapins, trap: `C’est le nombre de ${askL ? 'poules' : 'lapins'}.` },
        { value: askL ? L - 2 * H : (4 * H - L), trap: 'Tu as oublié de diviser par 2 (un lapin a 2 pattes de plus qu’une poule).' },
        { value: Math.round(L / 4), trap: null },
        { value: Math.round(H / 2), trap: null },
      ],
      correction: {
        family: 'systeme',
        recognize: 'Deux inconnues (poules, lapins), deux équations (têtes, pattes).',
        steps: [
          step(`p + l = ${H} et 2p + 4l = ${L}.`, 'systeme'),
          step(`Si tous étaient des poules : ${2 * H} pattes. Il y en a ${L - 2 * H} de plus, soit 2 de plus par lapin → ${lapins} lapins.`),
          step(`${askL ? 'Lapins' : `Poules : ${H} − ${lapins}`} = <b>${askL ? lapins : poules}</b>.`),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Mise en équation
// ---------------------------------------------------------------------------

const eqProbleme = {
  id: 'eq-probleme',
  label: 'Mise en équation : âges, nombres, partages',
  family: 'probleme',
  generate(r) {
    const variant = r.pick(['ages', 'consecutifs', 'partage', 'nombre']);
    if (variant === 'ages') {
      const { s, k, m, n } = retry(() => {
        const k = r.int(3, 6);
        const m = r.int(2, k - 1);
        const s = r.int(2, 15);
        const n = ((k - m) * s) / (m - 1);
        return isInt(n) && n > 0 && n <= 30 ? { s, k, m, n } : null;
      });
      const askSon = r.chance(0.6);
      const name = r.pick(['Paul', 'Malik', 'Hugo', 'Oscar', 'Théo']);
      const ans = askSon ? s : k * s;
      return {
        statement: `Aujourd’hui, ${name} a <b>${k} fois</b> l’âge de son fils. Dans <b>${n} ans</b>, il n’aura plus que <b>${m} fois</b> l’âge de son fils.<br>Quel est l’âge actuel ${askSon ? 'du fils' : `de ${name}`} ?`,
        answer: ans,
        format: FMT.int({ unit: 'ans' }),
        params: { kind: 'ages', k, m, n, askSon },
        distractors: [
          { value: askSon ? k * s : s, trap: askSon ? `C’est l’âge de ${name}.` : 'C’est l’âge du fils.' },
          { value: ans + n, trap: `C’est l’âge dans ${n} ans.` },
          { value: n, trap: null },
          { value: askSon ? s * m : k * s + m, trap: null },
        ],
        correction: {
          family: 'probleme',
          recognize: 'Problème d’âges : on pose x = âge actuel du fils ; les deux âges augmentent du même nombre d’années.',
          steps: [
            step(`Père : ${k}x. Dans ${n} ans : ${k}x + ${n} = ${m}(x + ${n}).`, 'probleme'),
            step(`${k}x + ${n} = ${m}x + ${m * n} → ${k - m}x = ${m * n - n} → x = ${s}.`, 'lineaire'),
            step(`${askSon ? 'Fils' : `${name} : ${k} × ${s}`} = <b>${ans} ans</b>.`),
          ],
          fast: 'Teste les réponses : multiplie par ' + k + ', ajoute ' + n + ' aux deux âges, et vérifie le rapport ' + m + '.',
        },
      };
    }
    if (variant === 'consecutifs') {
      const c = r.int(3, 5);
      const first = r.int(5, 80);
      const S = c * first + (c * (c - 1)) / 2;
      const askBig = r.chance();
      const ans = askBig ? first + c - 1 : first;
      return {
        statement: `La somme de <b>${c} entiers consécutifs</b> vaut <b>${N(S)}</b>.<br>Quel est le plus ${askBig ? 'grand' : 'petit'} de ces entiers ?`,
        answer: ans,
        format: POS,
        params: { kind: 'consecutifs', c, S, askBig },
        distractors: [
          { value: askBig ? first : first + c - 1, trap: `C’est le plus ${askBig ? 'petit' : 'grand'}.` },
          { value: c % 2 ? S / c : Math.floor(S / c), trap: c % 2 ? 'C’est l’entier du milieu.' : 'C’est (environ) la moyenne, pas l’entier demandé.' },
          { value: askBig ? first + c : first - 1, trap: null },
          { value: Math.floor(S / c) + c, trap: null },
        ],
        correction: {
          family: 'probleme',
          recognize: 'Entiers consécutifs : n, n + 1, n + 2… ; la moyenne est au milieu.',
          steps: [
            step(`${Array.from({ length: c }, (_, i) => (i ? `(n + ${i})` : 'n')).join(' + ')} = ${c}n + ${(c * (c - 1)) / 2} = ${N(S)}.`, 'probleme'),
            step(`n = (${N(S)} − ${(c * (c - 1)) / 2}) / ${c} = ${first}.`, 'lineaire'),
            step(`Le plus ${askBig ? 'grand' : 'petit'} : <b>${ans}</b>.`),
          ],
          fast: `Moyenne = ${N(S)} / ${c} = ${N(S / c)} : c’est le milieu de la série.`,
        },
      };
    }
    if (variant === 'partage') {
      const { k, e, A } = retry(() => {
        const k = r.int(2, 4);
        const e = 10 * r.int(1, 10);
        const A = 10 * r.int(2, 30);
        return { k, e, A };
      });
      const B = k * A;
      const Cc = B + e;
      const T = A + B + Cc;
      const [na, nb, nc] = r.sample(NAMES, 3);
      return {
        statement: `On partage <b>${N(T)} €</b> entre ${na}, ${nb} et ${nc}. ${nb} reçoit <b>${k === 2 ? 'le double' : k === 3 ? 'le triple' : 'le quadruple'}</b> de ce que reçoit ${na}, et ${nc} reçoit <b>${e} € de plus</b> que ${nb}.<br>Combien reçoit ${nc} ?`,
        answer: Cc,
        format: FMT.eur(),
        params: { kind: 'partage', k, e, T },
        distractors: [
          { value: A, trap: `C’est la part de ${na}.` },
          { value: B, trap: `C’est la part de ${nb}.` },
          { value: Math.round(T / 3), trap: 'Le partage n’est pas égal.' },
          { value: (T + e) / (2 * k + 1) * k + e === Cc ? Cc + e : ((T + e) / (2 * k + 1)) * k + e, trap: 'Erreur de signe sur les ' + e + ' € en résolvant.' },
        ],
        correction: {
          family: 'probleme',
          recognize: 'Partage : on exprime toutes les parts en fonction de la plus petite.',
          steps: [
            step(`${na} : x ; ${nb} : ${k}x ; ${nc} : ${k}x + ${e}.`, 'probleme'),
            step(`x + ${k}x + ${k}x + ${e} = ${N(T)} → ${2 * k + 1}x = ${N(T - e)} → x = ${N(A)}.`, 'lineaire'),
            step(`${nc} : ${k} × ${N(A)} + ${e} = <b>${N(Cc)} €</b>.`),
          ],
        },
      };
    }
    const { p, q, a, b, x } = retry(() => {
      const p = r.int(2, 4);
      const q = r.int(p + 1, 5);
      const x = r.int(2, 20);
      const a = r.int(1, 30);
      const b = (q - p) * x - a;
      return b > 0 ? { p, q, a, b, x } : null;
    });
    return {
      statement: `Si l’on ajoute <b>${a}</b> au <b>${MULT[p]}</b> d’un nombre, on obtient le même résultat qu’en retranchant <b>${b}</b> à son <b>${MULT[q]}</b>.<br>Quel est ce nombre ?`,
      answer: x,
      format: INT,
      params: { kind: 'nombre', p, q, a, b },
      distractors: [
        { value: isInt((a - b) / (q - p)) && (a - b) / (q - p) !== x ? (a - b) / (q - p) : x + 2, trap: isInt((a - b) / (q - p)) && (a - b) / (q - p) !== x ? `Erreur de signe : le « − ${b} » devient « + ${b} » en changeant de côté.` : null },
        { value: isInt((a + b) / (q + p)) && (a + b) / (q + p) !== x ? (a + b) / (q + p) : x - 1, trap: isInt((a + b) / (q + p)) && (a + b) / (q + p) !== x ? `Tu as additionné ${p}x et ${q}x au lieu de les soustraire.` : null },
        { value: -x, trap: null },
        { value: a + b, trap: `Tu as oublié de diviser par ${q - p}.` },
      ],
      correction: {
        family: 'probleme',
        recognize: 'On traduit la phrase en équation avec x = le nombre cherché.',
        steps: [step(`${p}x + ${a} = ${q}x − ${b}.`, 'probleme'), step(`${a} + ${b} = ${q}x − ${p}x → ${a + b} = ${q - p}x → x = <b>${x}</b>.`, 'lineaire')],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Second degré
// ---------------------------------------------------------------------------

const eqSecondDegre = {
  id: 'eq-second-degre',
  label: 'Équations du second degré',
  family: 'second',
  generate(r) {
    if (r.chance(0.2)) {
      const b = 2 * nz(r, -7, 7);
      const m = (b * b) / 4;
      return {
        statement: `Pour quelle valeur de m l’équation <b>x²${term(b, 'x')} + m = 0</b> admet-elle une <b>unique</b> solution ?`,
        answer: m,
        format: INT,
        params: { kind: 'discriminant', b },
        distractors: [
          { value: -m, trap: 'Erreur de signe : Δ = b² − 4m = 0 donne m = b²/4.' },
          { value: b * b, trap: 'Tu as oublié de diviser par 4.' },
          { value: b / 2, trap: 'C’est la valeur de la racine double (au signe près), pas de m.' },
          { value: m + 1, trap: null },
        ],
        correction: {
          family: 'second',
          recognize: 'Solution unique ⇔ discriminant nul : Δ = b² − 4ac = 0.',
          steps: [step(`Δ = ${b * b} − 4m = 0.`, 'second'), step(`m = ${b * b}/4 = <b>${N(m)}</b> (x² ${term(b, 'x').trim()} + ${m} = (x ${b > 0 ? '+' : '−'} ${Math.abs(b / 2)})²).`)],
        },
      };
    }
    const { r1, r2, a } = retry(() => {
      const r1 = r.int(-9, 9);
      const r2 = r.int(-9, 9);
      const a = r.pick([1, 1, 1, 2, 3]);
      return r1 !== r2 && r1 + r2 !== 0 && r1 * r2 !== 0 ? { r1, r2, a } : null;
    });
    const S = r1 + r2;
    const Pp = r1 * r2;
    const ask = r.pick(['somme', 'produit', 'grande', 'petite', 'carres']);
    const label = { somme: 'la somme des deux solutions', produit: 'le produit des deux solutions', grande: 'la plus grande solution', petite: 'la plus petite solution', carres: 'la somme des carrés des deux solutions' }[ask];
    const hi = Math.max(r1, r2);
    const lo = Math.min(r1, r2);
    const ans = { somme: S, produit: Pp, grande: hi, petite: lo, carres: r1 * r1 + r2 * r2 }[ask];
    const distractors = {
      somme: [
        { value: -S, trap: 'Somme = −b/a : attention au signe.' },
        { value: Pp, trap: 'C’est le produit des solutions.' },
        { value: a !== 1 ? -a * S : S + 1, trap: a !== 1 ? `Tu as oublié de diviser par a = ${a}.` : null },
        { value: 2 * S, trap: null },
      ],
      produit: [
        { value: -Pp, trap: 'Produit = c/a : attention au signe.' },
        { value: S, trap: 'C’est la somme des solutions.' },
        { value: a !== 1 ? a * Pp : Pp + 1, trap: a !== 1 ? `Tu as oublié de diviser par a = ${a}.` : null },
        { value: -S, trap: null },
      ],
      grande: [
        { value: lo, trap: 'C’est la plus petite solution.' },
        { value: -hi, trap: 'Erreur de signe : les solutions de (x − p)(x − q) = 0 sont p et q (pas −p et −q).' },
        { value: -lo, trap: null },
        { value: S, trap: 'C’est la somme des solutions.' },
      ],
      petite: [
        { value: hi, trap: 'C’est la plus grande solution.' },
        { value: -lo, trap: 'Erreur de signe : les solutions de (x − p)(x − q) = 0 sont p et q (pas −p et −q).' },
        { value: -hi, trap: null },
        { value: Pp, trap: 'C’est le produit des solutions.' },
      ],
      carres: [
        { value: S * S, trap: 'x₁² + x₂² = S² − 2P : tu as oublié le − 2P.' },
        { value: S * S + 2 * Pp, trap: 'x₁² + x₂² = S² − 2P (et non + 2P).' },
        { value: S * S - Pp, trap: 'x₁² + x₂² = S² − 2P (et non − P).' },
        { value: S * S - 4 * Pp, trap: null },
      ],
    }[ask];
    return {
      statement: `On considère l’équation <b>${quad(a, -a * S, a * Pp)} = 0</b>, qui a deux solutions.<br>Quelle est ${label} ?`,
      answer: ans,
      format: INT,
      params: { kind: 'racines', a, b: -a * S, c: a * Pp, ask },
      distractors,
      correction: {
        family: 'second',
        recognize: 'Second degré ax² + bx + c = 0 : somme des solutions S = −b/a, produit P = c/a (relations de Viète).',
        steps: [
          step(`S = −(${N(-a * S)})/${a} = ${N(S)} ; P = ${N(a * Pp)}/${a} = ${N(Pp)}.`, 'second'),
          step(`Deux nombres de somme ${N(S)} et de produit ${N(Pp)} : ${N(lo)} et ${N(hi)}.`),
          step(`${label[0].toUpperCase() + label.slice(1)} : <b>${N(ans)}</b>.`),
        ],
        fast: ask === 'somme' || ask === 'produit' ? 'Pas besoin de résoudre : Viète donne directement la réponse.' : `Factorisation : ${a === 1 ? '' : a}(x ${lo > 0 ? '−' : '+'} ${Math.abs(lo)})(x ${hi > 0 ? '−' : '+'} ${Math.abs(hi)}) = 0.`,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Inéquations
// ---------------------------------------------------------------------------

const FLIP = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' };
const H_OP = { '<': '&lt;', '≤': '≤', '>': '&gt;', '≥': '≥' };

const eqInequation = {
  id: 'eq-inequation',
  label: 'Inéquations',
  family: 'inequation',
  generate(r) {
    if (r.chance(0.35)) {
      const { a, b, p, q } = retry(() => {
        const a = r.int(2, 5);
        const b = r.int(-10, 10);
        const p = r.int(-20, 10);
        const q = p + r.int(5, 25);
        return { a, b, p, q };
      });
      const sols = [];
      for (let x = -100; x <= 100; x++) if (p <= a * x + b && a * x + b < q) sols.push(x);
      if (sols.length < 2) return eqInequation.generate(r);
      return {
        statement: `Combien d’entiers x vérifient <b>${N(p)} ≤ ${lin(a, b)} &lt; ${N(q)}</b> ?`,
        answer: sols.length,
        format: POS,
        params: { kind: 'compte', a, b, p, q },
        distractors: [
          { value: sols.length + 1, trap: 'Attention aux bornes : l’une est incluse (≤), l’autre exclue (&lt;).' },
          { value: sols.length - 1, trap: 'Attention aux bornes : l’une est incluse (≤), l’autre exclue (&lt;).' },
          { value: q - p, trap: `Tu as compté les valeurs de ${lin(a, b)}, pas celles de x : il faut diviser par ${a}.` },
          { value: sols.length + 2, trap: null },
        ],
        correction: {
          family: 'inequation',
          recognize: 'Double inégalité : on isole x au milieu, en faisant la même opération sur les trois membres.',
          steps: [
            step(`${N(p - b)} ≤ ${a}x &lt; ${N(q - b)} → ${N((p - b) / a, 3)} ≤ x &lt; ${N((q - b) / a, 3)}.`, 'inequation'),
            step(`Entiers : ${sols.map((x) => N(x)).join(', ')} → <b>${sols.length}</b>.`),
          ],
        },
      };
    }
    const { a, b, c, op } = retry(() => {
      const a = r.chance(0.65) ? -r.int(2, 6) : r.int(2, 6);
      const b = r.int(-15, 15);
      const c = r.int(-20, 20);
      const op = r.pick(['<', '≤', '>', '≥']);
      return (c - b) % a !== 0 || r.chance(0.4) ? { a, b, c, op } : null;
    });
    const t = F(c - b, a);
    const opx = a > 0 ? op : FLIP[op];
    const floor = Math.floor(t.value());
    const ceil = Math.ceil(t.value());
    const askMax = opx === '<' || opx === '≤';
    const ans = opx === '<' ? ceil - 1 : opx === '≤' ? floor : opx === '>' ? floor + 1 : ceil;
    // valeur obtenue si l'on oublie de changer le sens (a < 0)
    const noFlip = askMax ? (opx === '<' ? floor + 1 : ceil) : opx === '>' ? ceil - 1 : floor;
    const strictSwap = askMax ? (opx === '<' ? floor : ceil - 1) : opx === '>' ? ceil : floor + 1;
    return {
      statement: `Quel est le plus ${askMax ? 'grand' : 'petit'} entier x vérifiant <b>${lin(a, b)} ${H_OP[op]} ${N(c)}</b> ?`,
      answer: ans,
      format: INT,
      params: { kind: 'extreme', a, b, c, op },
      distractors: [
        { value: a < 0 && noFlip !== ans ? noFlip : ans + (askMax ? 1 : -1), trap: a < 0 ? `En divisant par ${a} (négatif), on <b>change le sens</b> de l’inégalité.` : `${N(ans + (askMax ? 1 : -1))} ne vérifie pas l’inégalité.` },
        { value: strictSwap !== ans ? strictSwap : ans + (askMax ? -1 : 1), trap: strictSwap !== ans ? 'Attention à l’inégalité stricte / large au bord.' : null },
        { value: -ans, trap: 'Erreur de signe.' },
        { value: ans + (askMax ? -2 : 2), trap: null },
      ],
      correction: {
        family: 'inequation',
        recognize: a < 0 ? 'Inéquation : on isole x ; en divisant par un nombre négatif, on change le sens.' : 'Inéquation : on isole x comme dans une équation.',
        steps: [
          step(`${term(a, 'x', true)} ${H_OP[op]} ${N(c)} − ${par(b)} = ${N(c - b)}.`),
          step(`x ${H_OP[opx]} ${N(c - b)} / ${par(a)} = ${fr(t)}${t.isInt() ? '' : ` ≈ ${N(t.value(), 2)}`}${a < 0 ? ' (sens inversé)' : ''}.`, 'inequation'),
          step(`Le plus ${askMax ? 'grand' : 'petit'} entier qui convient : <b>${N(ans)}</b>.`),
        ],
        fast: 'Teste les deux réponses voisines de la borne dans l’inégalité de départ.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Identités remarquables
// ---------------------------------------------------------------------------

const eqIdentites = {
  id: 'eq-identites',
  label: 'Identités remarquables et calcul malin',
  family: 'identite',
  generate(r) {
    const variant = r.pick(['inverse', 'sommeProduit', 'difference', 'carre', 'conjugue', 'diffCarres']);
    if (variant === 'inverse') {
      const k = r.int(3, 9);
      return {
        statement: `On sait que <b>x + ${stack('1', 'x')} = ${k}</b>.<br>Combien vaut x² + ${stack('1', 'x²')} ?`,
        answer: k * k - 2,
        format: INT,
        params: { kind: 'inverse', k },
        distractors: [
          { value: k * k, trap: '(x + 1/x)² = x² + 2 + 1/x² : il faut retirer le double produit 2.' },
          { value: k * k + 2, trap: 'Le double produit se retire (− 2), il ne s’ajoute pas.' },
          { value: 2 * k, trap: null },
          { value: k * k - 1, trap: 'Le double produit vaut 2 × x × 1/x = 2.' },
        ],
        correction: {
          family: 'identite',
          recognize: 'On élève au carré : (a + b)² = a² + 2ab + b², avec ici ab = x × 1/x = 1.',
          steps: [step(`(x + 1/x)² = x² + 2 + 1/x² = ${k * k}.`, 'identite'), step(`x² + 1/x² = ${k * k} − 2 = <b>${k * k - 2}</b>.`)],
        },
      };
    }
    if (variant === 'sommeProduit' || variant === 'difference') {
      const { a, b } = retry(() => {
        const a = r.int(-9, 12);
        const b = r.int(-9, 12);
        return a !== b && a * b !== 0 && a + b !== 0 ? { a, b } : null;
      });
      const s = a + b;
      const d = a - b;
      const p = a * b;
      if (variant === 'sommeProduit') {
        return {
          statement: `Deux nombres a et b vérifient <b>a + b = ${N(s)}</b> et <b>ab = ${N(p)}</b>.<br>Combien vaut a² + b² ?`,
          answer: s * s - 2 * p,
          format: INT,
          params: { kind: 'sommeProduit', s, p },
          distractors: [
            { value: s * s, trap: '(a + b)² = a² + 2ab + b² : il faut retirer 2ab.' },
            { value: s * s + 2 * p, trap: 'On retire 2ab, on ne l’ajoute pas.' },
            { value: s * s - p, trap: 'C’est 2ab qu’il faut retirer, pas ab.' },
            { value: s * s - 4 * p, trap: 'C’est (a − b)².' },
          ],
          correction: {
            family: 'identite',
            recognize: 'a² + b² = (a + b)² − 2ab.',
            steps: [step(`(a + b)² = ${N(s * s)} = a² + b² + 2 × ${par(p)}.`, 'identite'), step(`a² + b² = ${N(s * s)} − ${par(2 * p)} = <b>${N(s * s - 2 * p)}</b>.`)],
          },
        };
      }
      return {
        statement: `Deux nombres a et b vérifient <b>a − b = ${N(d)}</b> et <b>ab = ${N(p)}</b>.<br>Combien vaut (a + b)² ?`,
        answer: d * d + 4 * p,
        format: INT,
        params: { kind: 'difference', d, p },
        distractors: [
          { value: d * d + 2 * p, trap: '(a + b)² − (a − b)² = 4ab (et non 2ab).' },
          { value: d * d - 4 * p, trap: 'Signe : (a + b)² = (a − b)² + 4ab.' },
          { value: d * d, trap: 'Tu as oublié le terme 4ab.' },
          { value: d * d + p, trap: null },
        ],
        correction: {
          family: 'identite',
          recognize: '(a + b)² = (a − b)² + 4ab.',
          steps: [step(`(a − b)² = a² − 2ab + b² et (a + b)² = a² + 2ab + b² : l’écart est 4ab.`, 'identite'), step(`(a + b)² = ${N(d * d)} + 4 × ${par(p)} = <b>${N(d * d + 4 * p)}</b>.`)],
        },
      };
    }
    if (variant === 'carre') {
      const base = r.pick([20, 30, 40, 50, 60, 70, 80, 100, 200, 1000]);
      const dlt = nz(r, -9, 9);
      const n = base + dlt;
      return {
        statement: `Calculer de tête : <b>${N(n)}²</b>`,
        answer: n * n,
        format: POS,
        params: { kind: 'carre', n },
        distractors: [
          { value: base * base + dlt * dlt, trap: `Tu as oublié le double produit 2 × ${base} × ${par(dlt)}.` },
          { value: base * base + 2 * base * dlt, trap: `Tu as oublié ${par(dlt)}² = ${dlt * dlt}.` },
          { value: base * base - dlt * dlt, trap: null },
          { value: n * n + 10, trap: null },
        ],
        correction: {
          family: 'identite',
          recognize: `${N(n)} = ${N(base)} ${dlt > 0 ? '+' : '−'} ${Math.abs(dlt)} : on utilise (a ${dlt > 0 ? '+' : '−'} b)² = a² ${dlt > 0 ? '+' : '−'} 2ab + b².`,
          steps: [step(`${N(base)}² ${dlt > 0 ? '+' : '−'} 2 × ${N(base)} × ${Math.abs(dlt)} + ${Math.abs(dlt)}² = ${N(base * base)} ${dlt > 0 ? '+' : '−'} ${N(2 * base * Math.abs(dlt))} + ${dlt * dlt}.`, 'identite'), step(`= <b>${N(n * n)}</b>.`)],
        },
      };
    }
    if (variant === 'conjugue') {
      const m = r.pick([20, 30, 40, 50, 60, 70, 80, 100, 200]);
      const d = r.int(1, 9);
      return {
        statement: `Calculer de tête : <b>${N(m - d)} × ${N(m + d)}</b>`,
        answer: m * m - d * d,
        format: POS,
        params: { kind: 'conjugue', m, d },
        distractors: [
          { value: m * m + d * d, trap: '(a − b)(a + b) = a² − b² (et non + b²).' },
          { value: m * m, trap: `Tu as oublié de retirer ${d}² = ${d * d}.` },
          { value: m * m - 2 * d, trap: null },
          { value: m * m - d, trap: null },
        ],
        correction: {
          family: 'identite',
          recognize: `${N(m - d)} et ${N(m + d)} sont symétriques autour de ${N(m)} : (a − b)(a + b) = a² − b².`,
          steps: [step(`${N(m)}² − ${d}² = ${N(m * m)} − ${d * d} = <b>${N(m * m - d * d)}</b>.`, 'identite')],
        },
      };
    }
    const { a, b } = retry(() => {
      const sum = r.pick([50, 100, 200, 1000]);
      const b = r.int(1, sum / 2 - 1);
      const a = sum - b;
      return a !== b ? { a, b } : null;
    });
    return {
      statement: `Calculer de tête : <b>${N(a)}² − ${N(b)}²</b>`,
      answer: a * a - b * b,
      format: POS,
      params: { kind: 'diffCarres', a, b },
      distractors: [
        { value: (a - b) * (a - b), trap: 'a² − b² ≠ (a − b)² : c’est (a − b)(a + b).' },
        { value: (a - b) * (a + b) + 2 * b * b, trap: null },
        { value: a - b, trap: `Tu as oublié de multiplier par a + b = ${N(a + b)}.` },
        { value: (a - b) * (a + b) * 2, trap: null },
      ],
      correction: {
        family: 'identite',
        recognize: 'Différence de deux carrés : a² − b² = (a − b)(a + b) — ici a + b tombe rond.',
        steps: [step(`(${N(a)} − ${N(b)}) × (${N(a)} + ${N(b)}) = ${N(a - b)} × ${N(a + b)} = <b>${N(a * a - b * b)}</b>.`, 'identite')],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Substitution
// ---------------------------------------------------------------------------

const eqSubstitution = {
  id: 'eq-substitution',
  label: 'Calcul littéral et substitution',
  family: 'substitution',
  generate(r) {
    const variant = r.pick(['poly', 'expression', 'ratio', 'composition']);
    if (variant === 'poly') {
      const a = nz(r, -4, 5);
      const b = nz(r, -9, 9);
      const c = r.int(-9, 9);
      const x0 = -r.int(1, 6);
      const val = a * x0 * x0 + b * x0 + c;
      return {
        statement: `Soit f(x) = <b>${quad(a, b, c)}</b>.<br>Combien vaut f(${N(x0)}) ?`,
        answer: val,
        format: INT,
        params: { kind: 'poly', a, b, c, x0 },
        distractors: [
          { value: -a * x0 * x0 + b * x0 + c, trap: `(${N(x0)})² = ${x0 * x0} (positif), pas ${N(-x0 * x0)}.` },
          { value: a * x0 * x0 - b * x0 + c, trap: `Erreur de signe sur ${b}x : ${par(b)} × ${par(x0)} = ${N(b * x0)}.` },
          { value: 2 * a * x0 + b * x0 + c, trap: 'x² n’est pas 2x.' },
          { value: val + 2 * c !== val ? val - 2 * c : val + 3, trap: null },
        ],
        correction: {
          family: 'substitution',
          recognize: 'On remplace x par sa valeur, en mettant les nombres négatifs entre parenthèses.',
          steps: [
            step(`f(${N(x0)}) = ${a === 1 ? '' : a === -1 ? '−' : `${N(a)} × `}(${N(x0)})²${term(b) ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)} × (${N(x0)})` : ''}${term(c)}.`, 'substitution'),
            step(`= ${N(a * x0 * x0)} ${b * x0 < 0 ? '−' : '+'} ${Math.abs(b * x0)}${term(c)} = <b>${N(val)}</b>.`),
          ],
        },
      };
    }
    if (variant === 'expression') {
      const { p, q, v, k, m } = retry(() => {
        const p = r.int(2, 7);
        const q = nz(r, -6, 6);
        const v = nz(r, -12, 15);
        const k = r.int(2, 5);
        const m = nz(r, -10, 10);
        return { p, q, v, k, m };
      });
      const ans = k * v + m;
      return {
        statement: `On sait que <b>${lin(p, 0)}${term(q, 'y')} = ${N(v)}</b>.<br>Combien vaut ${lin(k * p, 0)}${term(k * q, 'y')}${term(m)} ?`,
        answer: ans,
        format: INT,
        params: { kind: 'expression', p, q, v, k, m },
        distractors: [
          { value: k * v, trap: `Tu as oublié le ${m > 0 ? '+' : '−'} ${Math.abs(m)}.` },
          { value: v + m, trap: `L’expression vaut ${k} fois ${lin(p, 0)}${term(q, 'y')}, pas une fois.` },
          { value: k * v - m, trap: 'Erreur de signe sur la constante.' },
          { value: k * (v + m), trap: `Seuls les termes en x et y sont multipliés par ${k}.` },
        ],
        correction: {
          family: 'substitution',
          recognize: 'On n’a pas besoin de x et y séparément : on reconnaît un multiple de l’expression connue.',
          steps: [step(`${lin(k * p, 0)}${term(k * q, 'y')} = ${k} × (${lin(p, 0)}${term(q, 'y')}) = ${k} × ${par(v)} = ${N(k * v)}.`, 'substitution'), step(`${N(k * v)}${term(m)} = <b>${N(ans)}</b>.`)],
        },
      };
    }
    if (variant === 'ratio') {
      const { a, b } = retry(() => {
        const a = r.int(1, 9);
        const b = r.int(2, 9);
        return F(a, b).d === b && a !== b ? { a, b } : null;
      });
      const which = r.pick(['plus', 'moins']);
      const ans = which === 'plus' ? F(a + b, b) : F(a - b, a + b);
      return {
        statement: `On sait que ${stack('x', 'y')} = ${fr(F(a, b))} (avec y ≠ 0).<br>Combien vaut ${which === 'plus' ? stack('x + y', 'y') : stack('x − y', 'x + y')} ?`,
        answer: ans,
        format: FMT.frac({ positive: false }),
        params: { kind: 'ratio', a, b, which },
        distractors:
          which === 'plus'
            ? [
                { value: F(a, b), trap: 'Tu as oublié le « + y ».' },
                { value: F(a + b, a), trap: 'Tu as divisé par x au lieu de y.' },
                { value: F(b, a + b), trap: 'C’est l’inverse.' },
                { value: F(a + 1, b), trap: null },
              ]
            : [
                { value: F(a + b, a - b), trap: 'C’est l’inverse.' },
                { value: F(b - a, a + b), trap: 'Erreur de signe.' },
                { value: F(a - b, b), trap: null },
                { value: F(a, b), trap: null },
              ],
        correction: {
          family: 'substitution',
          recognize: 'Un rapport x/y connu : on pose x = ' + a + 'k et y = ' + b + 'k.',
          steps: [step(`x = ${a}k, y = ${b}k.`, 'substitution'), step(`${which === 'plus' ? `(${a}k + ${b}k) / ${b}k = ${a + b}/${b}` : `(${a}k − ${b}k) / (${a}k + ${b}k) = ${a - b}/${a + b}`} = <b>${fr(ans)}</b>.`)],
        },
      };
    }
    const p = nz(r, -4, 5);
    const q = r.int(-9, 9);
    const x0 = nz(r, -5, 5);
    const order = r.pick(['fg', 'gf']);
    const f = (x) => p * x + q;
    const g = (x) => x * x;
    const ans = order === 'fg' ? f(g(x0)) : g(f(x0));
    return {
      statement: `Soit f(x) = <b>${lin(p, q)}</b> et g(x) = <b>x²</b>.<br>Combien vaut ${order === 'fg' ? `f(g(${N(x0)}))` : `g(f(${N(x0)}))`} ?`,
      answer: ans,
      format: INT,
      params: { kind: 'composition', p, q, x0, order },
      distractors: [
        { value: order === 'fg' ? g(f(x0)) : f(g(x0)), trap: 'Ordre inversé : on applique d’abord la fonction la plus à l’intérieur.' },
        { value: f(x0) * g(x0), trap: 'Une composée n’est pas un produit.' },
        { value: f(x0) + g(x0), trap: null },
        { value: -ans, trap: null },
      ],
      correction: {
        family: 'substitution',
        recognize: 'Composée : on calcule d’abord la fonction intérieure, puis on applique l’autre au résultat.',
        steps:
          order === 'fg'
            ? [step(`g(${N(x0)}) = ${N(x0 * x0)}.`, 'substitution'), step(`f(${N(x0 * x0)}) = ${N(p)} × ${N(x0 * x0)}${term(q)} = <b>${N(ans)}</b>.`)]
            : [step(`f(${N(x0)}) = ${N(p)} × ${par(x0)}${term(q)} = ${N(f(x0))}.`, 'substitution'), step(`g(${N(f(x0))}) = ${par(f(x0))}² = <b>${N(ans)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Exposants
// ---------------------------------------------------------------------------

const POWERS = { 2: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], 3: [3, 9, 27, 81, 243, 729], 5: [5, 25, 125, 625, 3125] };

const eqExposants = {
  id: 'eq-exposants',
  label: 'Équations avec des puissances',
  family: 'exposant',
  generate(r) {
    const variant = r.pick(['decale', 'produit', 'bases', 'fraction']);
    const base = r.pick([2, 2, 3, 5]);
    const maxE = POWERS[base].length;
    if (variant === 'decale' || variant === 'produit') {
      const N0 = r.int(2, maxE);
      const c = r.int(1, N0 - 1);
      const x = N0 - c;
      const val = base ** N0;
      const statement =
        variant === 'decale'
          ? `Résoudre : <b>${base}<sup>x + ${c}</sup> = ${N(val)}</b>`
          : `Résoudre : <b>${base}<sup>x</sup> × ${N(base ** c)} = ${N(val)}</b>`;
      return {
        statement,
        answer: x,
        format: INT,
        params: { kind: variant, base, c, val },
        distractors: [
          { value: N0, trap: variant === 'decale' ? `${N(val)} = ${base}<sup>${N0}</sup>, donc x + ${c} = ${N0} : il faut encore retirer ${c}.` : `${N(base ** c)} = ${base}<sup>${c}</sup> : les exposants s’additionnent, x + ${c} = ${N0}.` },
          { value: val / base <= 1000 ? val / base : x + 3, trap: val / base <= 1000 ? 'L’exposant n’est pas le résultat d’une division par la base.' : null },
          { value: N0 + c, trap: 'Erreur de signe.' },
          { value: c, trap: null },
        ],
        correction: {
          family: 'exposant',
          recognize: 'Même base des deux côtés → on égale les exposants.',
          steps: [
            step(`${N(val)} = ${base}<sup>${N0}</sup>${variant === 'produit' ? ` et ${N(base ** c)} = ${base}<sup>${c}</sup>` : ''}.`, 'exposant'),
            step(`x + ${c} = ${N0} → x = <b>${x}</b>.`, 'lineaire'),
          ],
        },
      };
    }
    if (variant === 'bases') {
      const { k, c } = retry(() => {
        const k = r.int(2, 3);
        const c = r.int(1, 8);
        return c % (k - 1) === 0 ? { k, c } : null;
      });
      const x = c / (k - 1);
      return {
        statement: `Résoudre : <b>${base ** k}<sup>x</sup> = ${base}<sup>x + ${c}</sup></b>`,
        answer: x,
        format: INT,
        params: { kind: 'bases', base, k, c },
        distractors: [
          { value: c, trap: `${base ** k} = ${base}<sup>${k}</sup> : il faut écrire ${base ** k}<sup>x</sup> = ${base}<sup>${k}x</sup> avant d’égaler.` },
          { value: c * k, trap: null },
          { value: -x, trap: 'Erreur de signe.' },
          { value: x + 1, trap: null },
        ],
        correction: {
          family: 'exposant',
          recognize: 'Bases différentes mais puissances l’une de l’autre : on ramène tout à la base ' + base + '.',
          steps: [step(`${base ** k}<sup>x</sup> = (${base}<sup>${k}</sup>)<sup>x</sup> = ${base}<sup>${k}x</sup>.`, 'exposant'), step(`${k}x = x + ${c} → x = <b>${x}</b>.`, 'lineaire')],
        },
      };
    }
    const { k1, k2 } = retry(() => {
      const k1 = r.int(2, Math.min(4, maxE));
      const k2 = r.int(1, maxE);
      return k1 !== k2 && k2 % k1 !== 0 ? { k1, k2 } : null;
    });
    const ans = F(k2, k1);
    return {
      statement: `Résoudre : <b>${N(base ** k1)}<sup>x</sup> = ${N(base ** k2)}</b>`,
      answer: ans,
      format: FMT.frac({ positive: false }),
      params: { kind: 'fraction', base, k1, k2 },
      distractors: [
        { value: F(k1, k2), trap: 'C’est l’inverse.' },
        { value: F(k2 - k1), trap: 'Les exposants se divisent ici, ils ne se soustraient pas.' },
        { value: F(Math.round(base ** k2 / base ** k1) || 1), trap: 'L’exposant n’est pas le quotient des deux nombres.' },
        { value: ans.add(1), trap: null },
      ],
      correction: {
        family: 'exposant',
        recognize: 'On écrit les deux membres en base ' + base + ', puis on égale les exposants.',
        steps: [
          step(`${N(base ** k1)} = ${base}<sup>${k1}</sup> et ${N(base ** k2)} = ${base}<sup>${k2}</sup>.`, 'exposant'),
          step(`${base}<sup>${k1}x</sup> = ${base}<sup>${k2}</sup> → ${k1}x = ${k2} → x = <b>${fr(ans)}</b>.`, 'lineaire'),
        ],
      },
    };
  },
};

export const TYPES = [eqLineaire, eqSysteme, eqProbleme, eqSecondDegre, eqInequation, eqIdentites, eqSubstitution, eqExposants];
