// Générateurs du module « Probabilités ». Les réponses sont des fractions exactes (Frac).
import { F, gcd } from '../../core/frac.js';
import { C, A } from '../../core/math.js';
import { step, N, P, fr, frEq, retry, FMT } from '../../core/gen.js';

const PROBA = FMT.proba();
const NUMS = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];

/** Couples (a, b) de deux dés à f faces vérifiant pred */
function couples(f, pred) {
  const out = [];
  for (let a = 1; a <= f; a++) for (let b = 1; b <= f; b++) if (pred(a, b)) out.push([a, b]);
  return out;
}
const listCouples = (cs) => (cs.length <= 12 ? cs.map(([a, b]) => `(${a}, ${b})`).join(', ') : `${cs.length} couples`);

// ---------------------------------------------------------------------------
// 1. Dés
// ---------------------------------------------------------------------------

const DICE_EVENTS = {
  sumEq: (k) => ({ label: `que la somme des deux nombres soit égale à ${k}`, pred: (a, b) => a + b === k }),
  sumGe: (k) => ({ label: `que la somme des deux nombres soit supérieure ou égale à ${k}`, pred: (a, b) => a + b >= k }),
  double: () => ({ label: 'de faire un double (deux nombres identiques)', pred: (a, b) => a === b }),
  prodPair: () => ({ label: 'que le produit des deux nombres soit pair', pred: (a, b) => (a * b) % 2 === 0 }),
  auMoins: (k) => ({ label: `qu’au moins un des deux dés affiche ${k}`, pred: (a, b) => a === k || b === k }),
  ecart: (k) => ({ label: `que l’écart entre les deux nombres soit égal à ${k}`, pred: (a, b) => Math.abs(a - b) === k }),
};

const probaDe = {
  id: 'proba-de',
  label: 'Lancers de deux dés',
  family: 'simple',
  generate(r) {
    const f = r.chance(0.8) ? 6 : r.pick([4, 8]);
    const kind = r.pick(['sumEq', 'sumEq', 'sumGe', 'double', 'prodPair', 'auMoins', 'ecart']);
    const k = { sumEq: r.int(3, 2 * f - 1), sumGe: r.int(f + 2, 2 * f - 1), auMoins: r.int(1, f), ecart: r.int(1, f - 2) }[kind] ?? 2;
    const ev = DICE_EVENTS[kind](k);
    const fav = couples(f, ev.pred);
    const total = f * f;
    const p = F(fav.length, total);
    const unordered = couples(f, (a, b) => a <= b && ev.pred(a, b)).length;
    const nU = (f * (f + 1)) / 2;
    const distractors = {
      sumEq: [
        { value: F(1, 2 * f - 1), trap: `Les ${2 * f - 1} sommes possibles ne sont pas équiprobables : il faut compter les ${total} couples.` },
        { value: F(unordered, nU), trap: 'Tu as compté des paires non ordonnées : (1, 2) et (2, 1) sont deux issues différentes.' },
        { value: F(1).sub(p), trap: 'C’est la probabilité de l’événement contraire.' },
        { value: F(fav.length, 2 * f), trap: null },
      ],
      sumGe: [
        { value: F(2 * f - k + 1, 2 * f - 1), trap: 'Les sommes ne sont pas équiprobables : il faut compter les couples.' },
        { value: F(couples(f, (a, b) => a + b > k).length || 1, total), trap: 'Tu as oublié le cas « égal ».' },
        { value: F(1).sub(p), trap: 'C’est la probabilité de l’événement contraire.' },
        { value: F(unordered, nU), trap: 'Paires non ordonnées : (a, b) et (b, a) sont deux issues différentes.' },
      ],
      double: [
        { value: F(1, total), trap: 'C’est la probabilité d’un double précis (par exemple un double 6).' },
        { value: F(f, nU), trap: 'Tu as compté des paires non ordonnées comme équiprobables.' },
        { value: F(1, 2), trap: null },
        { value: F(f - 1, f), trap: 'C’est la probabilité de ne pas faire de double.' },
      ],
      prodPair: [
        { value: F(1, 2), trap: 'Il suffit qu’<b>un</b> des deux nombres soit pair pour que le produit le soit.' },
        { value: F(1, 4), trap: 'C’est la probabilité que les deux nombres soient pairs.' },
        { value: F(1).sub(p), trap: 'C’est la probabilité que le produit soit impair.' },
        { value: F(2, 3), trap: null },
      ],
      auMoins: [
        { value: F(2, f), trap: `Tu as additionné 1/${f} + 1/${f} : le double ${k} est compté deux fois.` },
        { value: F((f - 1) * (f - 1), total), trap: `C’est la probabilité qu’aucun dé n’affiche ${k}.` },
        { value: F(1, total), trap: `C’est la probabilité que les deux dés affichent ${k}.` },
        { value: F(1, f), trap: 'Tu n’as considéré qu’un seul dé.' },
      ],
      ecart: [
        { value: F(f - k, total), trap: `Tu as oublié les deux ordres : (1, ${1 + k}) et (${1 + k}, 1) sont deux issues.` },
        { value: F(1, f), trap: null },
        { value: F(1).sub(p), trap: 'C’est la probabilité de l’événement contraire.' },
        { value: F(unordered, nU), trap: 'Paires non ordonnées comptées comme équiprobables.' },
      ],
    }[kind];
    return {
      statement: `On lance deux dés équilibrés à <b>${f} faces</b> (numérotées de 1 à ${f}).<br>Quelle est la probabilité ${ev.label} ?`,
      answer: p,
      format: PROBA,
      params: { f, kind, k },
      distractors,
      correction: {
        family: 'simple',
        recognize: `Deux dés : ${f} × ${f} = ${total} couples (a, b) équiprobables. On compte les couples favorables.`,
        steps: [
          step(`Couples favorables : ${listCouples(fav)} → ${fav.length}.`, 'simple'),
          step(`P = ${frEq(fav.length, total)}.`),
        ],
        tip: 'Avec deux dés, raisonne toujours sur les couples ordonnés (dé 1, dé 2) : ce sont eux qui sont équiprobables.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 2. Urnes : un tirage
// ---------------------------------------------------------------------------

const COLORS = [
  ['rouge', 'rouges'],
  ['bleue', 'bleues'],
  ['verte', 'vertes'],
  ['jaune', 'jaunes'],
  ['noire', 'noires'],
  ['blanche', 'blanches'],
];

const probaUrne = {
  id: 'proba-urne',
  label: 'Urnes : un seul tirage',
  family: 'simple',
  generate(r) {
    const variant = r.pick(['one', 'not', 'or', 'ajout']);
    if (variant === 'ajout') {
      const { red, other, a, b, x } = retry(() => {
        const red = r.int(1, 8);
        const other = r.int(3, 15);
        const [a, b] = r.pick([[1, 2], [2, 3], [3, 4], [1, 3], [2, 5], [3, 5], [4, 5]]);
        const num = a * (red + other) - b * red;
        if (num <= 0 || num % (b - a)) return null;
        return { red, other, a, b, x: num / (b - a) };
      });
      const tgt = F(a, b);
      return {
        statement: `Une urne contient <b>${red} boule${red > 1 ? 's' : ''} rouge${red > 1 ? 's' : ''}</b> et <b>${other} boules blanches</b>.<br>Combien de boules rouges faut-il ajouter pour que la probabilité de tirer une rouge soit égale à ${fr(tgt)} ?`,
        answer: x,
        format: FMT.int({ unit: 'boules' }),
        params: { kind: 'ajout', red, other, a, b },
        distractors: [
          { value: (a * (red + other)) / b - red, trap: 'Tu as oublié que le nombre total de boules augmente aussi.' },
          { value: x + 1, trap: null },
          { value: (a * other) / b, trap: null },
          { value: 2 * x, trap: null },
        ],
        correction: {
          family: 'simple',
          recognize: 'On ajoute x boules rouges : le numérateur ET le dénominateur augmentent de x.',
          steps: [
            step(`(${red} + x) / (${red + other} + x) = ${a}/${b}.`, 'simple'),
            step(`${b}(${red} + x) = ${a}(${red + other} + x) → ${b * red} + ${b}x = ${a * (red + other)} + ${a}x → x = <b>${x}</b>.`),
            step(`Vérification : ${red + x}/${red + other + x} = ${fr(F(red + x, red + other + x))}. ✔`),
          ],
        },
      };
    }
    const cols = r.sample(COLORS, 3);
    const counts = cols.map(() => r.int(1, 9));
    const total = counts.reduce((s, x) => s + x, 0);
    const desc = cols.map((c, i) => `<b>${counts[i]} ${counts[i] > 1 ? c[1] : c[0]}</b>`).join(', ').replace(/, ([^,]*)$/, ' et $1');
    let p, label, distractors;
    if (variant === 'one') {
      p = F(counts[0], total);
      label = `de tirer une boule ${cols[0][0]}`;
      distractors = [
        { value: F(1, 3), trap: 'Les trois couleurs ne sont pas équiprobables : il faut compter les boules.' },
        { value: F(counts[0], total - counts[0]), trap: 'Tu as divisé par le nombre de boules non favorables : on divise par le nombre total.' },
        { value: F(total - counts[0], total), trap: 'C’est la probabilité de ne pas la tirer.' },
        { value: F(counts[0], total + 1), trap: null },
      ];
    } else if (variant === 'not') {
      p = F(total - counts[0], total);
      label = `de tirer une boule qui ne soit pas ${cols[0][0]}`;
      distractors = [
        { value: F(counts[0], total), trap: `C’est la probabilité de tirer une boule ${cols[0][0]}.` },
        { value: F(2, 3), trap: 'Les couleurs ne sont pas équiprobables.' },
        { value: F(total - counts[0], counts[0]), trap: 'Tu as divisé par les cas défavorables.' },
        { value: F(counts[1], total), trap: null },
      ];
    } else {
      p = F(counts[0] + counts[1], total);
      label = `de tirer une boule ${cols[0][0]} ou ${cols[1][0]}`;
      distractors = [
        { value: F(counts[0] * counts[1], total * total), trap: '« OU » entre événements incompatibles → on additionne (on ne multiplie pas).' },
        { value: F(2, 3), trap: 'Les couleurs ne sont pas équiprobables.' },
        { value: F(counts[2], total), trap: 'C’est la probabilité de l’événement contraire.' },
        { value: F(counts[0], total), trap: 'Tu n’as compté qu’une couleur.' },
      ];
    }
    return {
      statement: `Une urne contient ${desc}, indiscernables au toucher. On tire une boule au hasard.<br>Quelle est la probabilité ${label} ?`,
      answer: p,
      format: PROBA,
      params: { kind: variant, counts },
      distractors,
      correction: {
        family: 'simple',
        recognize: 'Un seul tirage, toutes les boules ont la même chance : P = cas favorables / cas possibles.',
        steps: [step(`Cas possibles : ${counts.join(' + ')} = ${total} boules.`), step(`Cas favorables : ${p.n * (total / p.d)} → P = ${frEq(p.n * (total / p.d), total)}.`, 'simple')],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Deux tirages sans remise
// ---------------------------------------------------------------------------

const probaSansRemise = {
  id: 'proba-sans-remise',
  label: 'Deux tirages successifs sans remise',
  family: 'tirage',
  generate(r) {
    const red = r.int(2, 8);
    const blue = r.int(2, 8);
    const n = red + blue;
    const kind = r.pick(['deuxRouges', 'uneDeChaque', 'memeCouleur', 'deuxiemeRouge']);
    const tot = n * (n - 1);
    let p, label, distractors, steps;
    if (kind === 'deuxRouges') {
      p = F(red * (red - 1), tot);
      label = 'que les deux boules soient rouges';
      distractors = [
        { value: F(red * red, n * n), trap: 'Tu as calculé comme <b>avec</b> remise : après le premier tirage, il reste une boule rouge de moins et une boule de moins au total.' },
        { value: F(red * (red - 1), n * n), trap: 'Tu as retiré la boule rouge mais oublié qu’il reste une boule de moins au total.' },
        { value: F(red, n), trap: 'Tu n’as tenu compte que du premier tirage.' },
        { value: F(red - 1, n - 1), trap: 'C’est seulement la probabilité du second tirage.' },
      ];
      steps = [step(`1<sup>re</sup> rouge : ${red}/${n} ; 2<sup>e</sup> rouge (il en reste ${red - 1} sur ${n - 1}) : ${red - 1}/${n - 1}.`, 'tirage'), step(`P = ${red}/${n} × ${frEq(red - 1, n - 1)}.`)];
    } else if (kind === 'uneDeChaque') {
      p = F(2 * red * blue, tot);
      label = 'd’obtenir une boule de chaque couleur';
      distractors = [
        { value: F(red * blue, tot), trap: 'Tu as oublié qu’il y a deux ordres possibles : rouge puis bleue OU bleue puis rouge.' },
        { value: F(2 * red * blue, n * n), trap: 'Tu as calculé comme avec remise.' },
        { value: F(1, 2), trap: null },
        { value: F(red * blue, n * n), trap: 'Avec remise et sans les deux ordres.' },
      ];
      steps = [
        step(`Rouge puis bleue : ${red}/${n} × ${blue}/${n - 1} = ${fr(F(red * blue, tot))}.`, 'tirage'),
        step(`Bleue puis rouge : ${blue}/${n} × ${red}/${n - 1} = ${fr(F(red * blue, tot))}.`, 'tirage'),
        step(`On additionne les deux branches : <b>${fr(p)}</b>.`),
      ];
    } else if (kind === 'memeCouleur') {
      p = F(red * (red - 1) + blue * (blue - 1), tot);
      label = 'que les deux boules soient de la même couleur';
      distractors = [
        { value: F(red * red + blue * blue, n * n), trap: 'Tu as calculé comme avec remise.' },
        { value: F(red * (red - 1), tot), trap: 'Tu n’as compté que le cas « deux rouges ».' },
        { value: F(1, 2), trap: null },
        { value: F(1).sub(F(red * (red - 1) + blue * (blue - 1), tot)), trap: 'C’est la probabilité d’avoir deux couleurs différentes.' },
      ];
      steps = [
        step(`Deux rouges : ${red}/${n} × ${red - 1}/${n - 1} = ${fr(F(red * (red - 1), tot))}.`, 'tirage'),
        step(`Deux bleues : ${blue}/${n} × ${blue - 1}/${n - 1} = ${fr(F(blue * (blue - 1), tot))}.`, 'tirage'),
        step(`Total : <b>${fr(p)}</b>.`),
      ];
    } else {
      p = F(red, n);
      label = 'que la <b>deuxième</b> boule tirée soit rouge';
      distractors = [
        { value: F(red - 1, n - 1), trap: 'Tu as supposé que la première boule était rouge.' },
        { value: F(red * (red - 1), tot), trap: 'C’est la probabilité que les deux boules soient rouges.' },
        { value: F(red, n - 1), trap: 'Tu as gardé toutes les rouges mais retiré une boule au total.' },
        { value: F(blue, n), trap: null },
      ];
      steps = [
        step(`Rouge puis rouge : ${red}/${n} × ${red - 1}/${n - 1}.`, 'tirage'),
        step(`Bleue puis rouge : ${blue}/${n} × ${red}/${n - 1}.`, 'tirage'),
        step(`Somme : ${red}(${red - 1} + ${blue}) / (${n} × ${n - 1}) = <b>${fr(p)}</b>.`),
      ];
    }
    return {
      statement: `Une urne contient <b>${red} boules rouges</b> et <b>${blue} boules bleues</b>. On tire successivement <b>deux boules sans remise</b>.<br>Quelle est la probabilité ${label} ?`,
      answer: p,
      format: PROBA,
      params: { red, blue, kind },
      distractors,
      correction: {
        family: 'tirage',
        recognize: 'Tirages successifs sans remise : on suit l’arbre, en mettant à jour l’urne après chaque tirage ; on multiplie le long d’une branche et on additionne les branches.',
        steps,
        tip: kind === 'deuxiemeRouge' ? 'Résultat à retenir : sans information sur le 1er tirage, le 2e a la même loi que le 1er.' : null,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Épreuves répétées (avec remise)
// ---------------------------------------------------------------------------

const probaRepetee = {
  id: 'proba-repetee',
  label: 'Épreuves répétées et indépendance',
  family: 'independant',
  generate(r) {
    const variant = r.pick(['piece', 'piece', 'pieceAuMoins', 'de', 'urne']);
    if (variant === 'piece' || variant === 'pieceAuMoins') {
      const n = r.int(3, 6);
      const k = variant === 'piece' ? r.int(1, n - 1) : n - 1;
      const fav = variant === 'piece' ? C(n, k) : n + 1;
      const p = F(fav, 2 ** n);
      return {
        statement: `On lance <b>${n} fois</b> une pièce équilibrée.<br>Quelle est la probabilité d’obtenir ${variant === 'piece' ? `<b>exactement ${k} fois</b> « pile »` : `<b>au moins ${k} fois</b> « pile »`} ?`,
        answer: p,
        format: PROBA,
        params: { kind: variant, n, k },
        distractors:
          variant === 'piece'
            ? [
                { value: F(1, 2 ** n), trap: `C’est la probabilité d’<b>une</b> séquence précise ; il y a C(${n}, ${k}) = ${C(n, k)} façons de placer les ${k} piles.` },
                { value: F(k, n), trap: 'La proportion de piles n’est pas une probabilité.' },
                { value: F(1, 2 ** k), trap: `Tu n’as tenu compte que des ${k} piles, pas des faces.` },
                { value: F(1, 2), trap: null },
              ]
            : [
                { value: F(n, 2 ** n), trap: `Tu as oublié le cas « ${n} piles ».` },
                { value: F(1, 2 ** n), trap: null },
                { value: F(1, 2), trap: null },
                { value: F(1, 4), trap: null },
              ],
        correction: {
          family: 'independant',
          recognize: `${n} lancers indépendants : ${2 ** n} séquences équiprobables (2<sup>${n}</sup>). On compte les séquences favorables.`,
          steps:
            variant === 'piece'
              ? [step(`Placer ${k} piles parmi ${n} lancers : C(${n}, ${k}) = ${C(n, k)} séquences.`, 'denombrement'), step(`P = ${frEq(C(n, k), 2 ** n)}.`)]
              : [step(`Exactement ${n - 1} piles : C(${n}, ${n - 1}) = ${n} séquences ; ${n} piles : 1 séquence.`, 'denombrement'), step(`P = ${frEq(n + 1, 2 ** n)}.`)],
        },
      };
    }
    if (variant === 'de') {
      const n = r.int(2, 3);
      const p = F(n * 5 ** (n - 1), 6 ** n);
      return {
        statement: `On lance <b>${n} fois</b> un dé équilibré à 6 faces.<br>Quelle est la probabilité d’obtenir <b>exactement un</b> 6 ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'de', n },
        distractors: [
          { value: F(5 ** (n - 1), 6 ** n), trap: `C’est la probabilité d’une seule séquence (6 au 1<sup>er</sup> lancer) ; le 6 peut sortir à ${n} places différentes.` },
          { value: F(n, 6), trap: 'Tu as additionné les probabilités sans tenir compte des autres lancers.' },
          { value: F(1, 6), trap: null },
          { value: F(1).sub(F(5 ** n, 6 ** n)), trap: 'C’est la probabilité d’au moins un 6.' },
        ],
        correction: {
          family: 'independant',
          recognize: 'Lancers indépendants : on multiplie les probabilités, puis on compte les places possibles du 6.',
          steps: [
            step(`Une séquence précise (6 puis ${n === 2 ? 'non-6' : 'non-6, non-6'}) : 1/6 × ${Array(n - 1).fill('5/6').join(' × ')} = ${fr(F(5 ** (n - 1), 6 ** n))}.`, 'independant'),
            step(`Le 6 peut être à ${n} places : ${n} × ${fr(F(5 ** (n - 1), 6 ** n))} = <b>${fr(p)}</b>.`),
          ],
        },
      };
    }
    const red = r.int(1, 7);
    const blue = r.int(1, 7);
    const n = red + blue;
    const both = r.chance();
    const p = both ? F(red * red, n * n) : F(2 * red * blue, n * n);
    return {
      statement: `Une urne contient <b>${red} boule${red > 1 ? 's' : ''} rouge${red > 1 ? 's' : ''}</b> et <b>${blue} boule${blue > 1 ? 's' : ''} verte${blue > 1 ? 's' : ''}</b>. On tire une boule, on note sa couleur, on la <b>remet</b> dans l’urne, puis on en tire une seconde.<br>Quelle est la probabilité ${both ? 'd’obtenir deux boules rouges' : 'd’obtenir une boule de chaque couleur'} ?`,
      answer: p,
      format: PROBA,
      params: { kind: both ? 'urneRR' : 'urneRV', red, blue },
      distractors: both
        ? [
            { value: red > 1 ? F(red * (red - 1), n * (n - 1)) : F(1, n * n + 1), trap: red > 1 ? 'Tu as calculé comme sans remise.' : null },
            { value: F(red, n), trap: 'Tu n’as tenu compte que d’un tirage.' },
            { value: F(2 * red, n * n), trap: null },
            { value: F(red * red, 2 * n * n), trap: null },
          ]
        : [
            { value: F(red * blue, n * n), trap: 'Oubli des deux ordres possibles (rouge-verte ou verte-rouge).' },
            { value: F(2 * red * blue, n * (n - 1)), trap: 'Tu as calculé comme sans remise.' },
            { value: F(1, 2), trap: null },
            { value: F(red + blue, n * n), trap: null },
          ],
      correction: {
        family: 'independant',
        recognize: 'Avec remise, les deux tirages sont indépendants et identiques : on multiplie.',
        steps: both
          ? [step(`P = ${red}/${n} × ${frEq(red, n)}.`, 'independant')]
          : [step(`Rouge puis verte : ${red}/${n} × ${blue}/${n} ; verte puis rouge : ${blue}/${n} × ${red}/${n}.`, 'independant'), step(`P = 2 × ${frEq(red * blue, n * n)}.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Au moins un : événement contraire
// ---------------------------------------------------------------------------

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

const probaContraire = {
  id: 'proba-contraire',
  label: '« Au moins un » : l’événement contraire',
  family: 'contraire',
  generate(r) {
    const variant = r.pick(['de', 'piece', 'urne', 'semaine']);
    if (variant === 'de') {
      const n = r.int(2, 4);
      const none = F(5 ** n, 6 ** n);
      const p = F(1).sub(none);
      return {
        statement: `On lance <b>${n} fois</b> un dé équilibré à 6 faces.<br>Quelle est la probabilité d’obtenir <b>au moins un</b> 6 ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'de', n },
        distractors: [
          { value: F(n, 6), trap: 'Additionner 1/6 + 1/6 + … compte plusieurs fois les cas avec plusieurs 6.' },
          { value: none, trap: 'C’est la probabilité de n’avoir <b>aucun</b> 6 : il faut prendre 1 − cette valeur.' },
          { value: F(1, 6 ** n), trap: 'C’est la probabilité de n’avoir que des 6.' },
          { value: F(1).sub(F(1, 6 ** n)), trap: null },
        ],
        correction: {
          family: 'contraire',
          recognize: '« Au moins un » → on passe par le contraire : « aucun ».',
          steps: [step(`Aucun 6 : (5/6)<sup>${n}</sup> = ${fr(none)}.`, 'independant'), step(`Au moins un 6 : 1 − ${fr(none)} = <b>${fr(p)}</b>.`, 'contraire')],
        },
      };
    }
    if (variant === 'piece') {
      const n = r.int(2, 6);
      const p = F(1).sub(F(1, 2 ** n));
      return {
        statement: `On lance <b>${n} fois</b> une pièce équilibrée.<br>Quelle est la probabilité d’obtenir <b>au moins une fois</b> « face » ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'piece', n },
        distractors: [
          { value: F(1, 2 ** n), trap: 'C’est la probabilité de n’avoir aucun « face ».' },
          { value: F(n, 2 ** n), trap: 'C’est la probabilité d’avoir exactement un « face ».' },
          { value: F(1, 2), trap: null },
          { value: F(n - 1, n), trap: null },
        ],
        correction: {
          family: 'contraire',
          recognize: '« Au moins une fois » → contraire : « jamais ».',
          steps: [step(`Jamais « face » : (1/2)<sup>${n}</sup> = ${fr(F(1, 2 ** n))}.`, 'independant'), step(`P = 1 − ${fr(F(1, 2 ** n))} = <b>${fr(p)}</b>.`, 'contraire')],
        },
      };
    }
    if (variant === 'urne') {
      const red = r.int(1, 6);
      const blue = r.int(3, 9);
      const n = red + blue;
      const k = r.int(2, 3);
      const none = F(C(blue, k), C(n, k));
      const p = F(1).sub(none);
      return {
        statement: `Un sac contient <b>${red} jeton${red > 1 ? 's' : ''} gagnant${red > 1 ? 's' : ''}</b> et <b>${blue} jetons perdants</b>. On tire <b>simultanément ${k} jetons</b>.<br>Quelle est la probabilité d’obtenir au moins un jeton gagnant ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'urne', red, blue, k },
        distractors: [
          { value: none, trap: 'C’est la probabilité de n’avoir <b>aucun</b> jeton gagnant.' },
          { value: F(red, n), trap: 'C’est la probabilité pour un seul jeton.' },
          { value: F(k * red, n).cmp(1) < 0 ? F(k * red, n) : F(red, 2 * n), trap: F(k * red, n).cmp(1) < 0 ? 'Additionner les probabilités compte plusieurs fois les cas favorables.' : null },
          { value: F(1).sub(F(blue ** k, n ** k)), trap: 'Tu as calculé comme avec remise.' },
        ],
        correction: {
          family: 'contraire',
          recognize: '« Au moins un » → contraire : « aucun gagnant », c’est-à-dire tous les jetons tirés sont perdants.',
          steps: [
            step(`Tirages possibles : C(${n}, ${k}) = ${C(n, k)} ; tirages sans gagnant : C(${blue}, ${k}) = ${C(blue, k)}.`, 'denombrement'),
            step(`P(aucun) = ${C(blue, k)}/${C(n, k)} = ${fr(none)}.`),
            step(`P(au moins un) = 1 − ${fr(none)} = <b>${fr(p)}</b>.`, 'contraire'),
          ],
        },
      };
    }
    const k = r.int(2, 4);
    const diff = F(A(7, k), 7 ** k);
    const p = F(1).sub(diff);
    return {
      statement: `<b>${NUMS[k][0].toUpperCase() + NUMS[k].slice(1)} personnes</b> sont choisies au hasard. On suppose que chaque jour de la semaine (du ${DAYS[0]} au ${DAYS[6]}) est un jour de naissance également probable.<br>Quelle est la probabilité qu’au moins deux d’entre elles soient nées le même jour de la semaine ?`,
      answer: p,
      format: PROBA,
      params: { kind: 'semaine', k },
      distractors: [
        { value: diff, trap: 'C’est la probabilité que tous soient nés des jours différents.' },
        { value: F(1, 7), trap: null },
        { value: F(C(k, 2), 7), trap: 'Tu as additionné les probabilités de chaque paire : certains cas sont comptés plusieurs fois.' },
        { value: F(1, 7 ** (k - 1)), trap: 'C’est la probabilité que tous soient nés le même jour.' },
      ],
      correction: {
        family: 'contraire',
        recognize: '« Au moins deux le même jour » → contraire : « tous des jours différents ».',
        steps: [
          step(`Tous différents : 7 × ${Array.from({ length: k - 1 }, (_, i) => 6 - i).join(' × ')} façons sur 7<sup>${k}</sup> = ${A(7, k)}/${7 ** k}.`, 'denombrement'),
          step(`P = 1 − ${fr(diff)} = <b>${fr(p)}</b>.`, 'contraire'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Réunion : A ou B
// ---------------------------------------------------------------------------

const CARD_EVENTS = {
  roi: { label: 'un roi', test: (c) => c.v === 'R' },
  as: { label: 'un as', test: (c) => c.v === 'A' },
  dame: { label: 'une dame', test: (c) => c.v === 'D' },
  figure: { label: 'une figure (valet, dame ou roi)', test: (c) => ['V', 'D', 'R'].includes(c.v) },
  coeur: { label: 'un cœur', test: (c) => c.s === 'cœur' },
  pique: { label: 'un pique', test: (c) => c.s === 'pique' },
  rouge: { label: 'une carte rouge', test: (c) => c.s === 'cœur' || c.s === 'carreau' },
};
export function deck(size) {
  const values = size === 32 ? ['7', '8', '9', '10', 'V', 'D', 'R', 'A'] : ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'];
  const out = [];
  for (const s of ['pique', 'cœur', 'carreau', 'trèfle']) for (const v of values) out.push({ v, s });
  return out;
}

const probaUnion = {
  id: 'proba-union',
  label: 'Réunion : A ou B',
  family: 'union',
  generate(r) {
    if (r.chance(0.5)) {
      const size = r.pick([32, 52]);
      const a = r.pick(['roi', 'as', 'dame', 'figure']);
      const b = r.pick(['coeur', 'pique', 'rouge']);
      const cards = deck(size);
      const nA = cards.filter(CARD_EVENTS[a].test).length;
      const nB = cards.filter(CARD_EVENTS[b].test).length;
      const nAB = cards.filter((c) => CARD_EVENTS[a].test(c) && CARD_EVENTS[b].test(c)).length;
      const p = F(nA + nB - nAB, size);
      return {
        statement: `On tire une carte au hasard dans un jeu de <b>${size} cartes</b>.<br>Quelle est la probabilité d’obtenir <b>${CARD_EVENTS[a].label} ou ${CARD_EVENTS[b].label}</b> ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'cartes', size, a, b },
        distractors: [
          { value: F(nA + nB, size), trap: `Tu as compté deux fois les cartes qui sont à la fois ${CARD_EVENTS[a].label.replace(/ \(.*\)/, '')} et ${CARD_EVENTS[b].label}.` },
          { value: F(nAB, size), trap: 'C’est la probabilité de « A et B », pas de « A ou B ».' },
          { value: F(nA * nB, size * size), trap: '« Ou » ne se traduit pas par une multiplication.' },
          { value: F(nB, size), trap: null },
        ],
        correction: {
          family: 'union',
          recognize: '« A ou B » avec des cas communs : P(A ou B) = P(A) + P(B) − P(A et B).',
          steps: [
            step(`${CARD_EVENTS[a].label} : ${nA} cartes ; ${CARD_EVENTS[b].label} : ${nB} cartes ; les deux à la fois : ${nAB}.`),
            step(`P = (${nA} + ${nB} − ${nAB}) / ${size} = ${frEq(nA + nB - nAB, size)}.`, 'union'),
          ],
          tip: `Un jeu de ${size} cartes : 4 couleurs (♠ ♥ ♦ ♣) de ${size / 4} cartes ; ${size === 32 ? 'du 7 à l’as' : 'du 2 à l’as'}.`,
        },
      };
    }
    const { n, a, b } = retry(() => {
      const n = r.pick([20, 24, 30, 36, 40, 48, 50, 60, 100]);
      const a = r.int(2, 5);
      const b = r.int(a + 1, 7);
      return b % a !== 0 ? { n, a, b } : null;
    });
    const l = (a * b) / gcd(a, b);
    const na = Math.floor(n / a);
    const nb = Math.floor(n / b);
    const nab = Math.floor(n / l);
    const p = F(na + nb - nab, n);
    return {
      statement: `On choisit au hasard un entier entre <b>1 et ${n}</b> (inclus).<br>Quelle est la probabilité qu’il soit <b>multiple de ${a} ou de ${b}</b> ?`,
      answer: p,
      format: PROBA,
      params: { kind: 'entiers', n, a, b },
      distractors: [
        { value: F(na + nb, n).cmp(1) <= 0 ? F(na + nb, n) : F(na, n), trap: F(na + nb, n).cmp(1) <= 0 ? `Tu as compté deux fois les multiples de ${l}.` : null },
        { value: F(1, a).add(F(1, b)), trap: `${n} n’est pas forcément multiple de ${a} et de ${b} : compte les multiples un par un, et retire les doublons.` },
        { value: F(nab || 1, n), trap: nab ? `C’est la probabilité d’être multiple de ${a} <b>et</b> de ${b}.` : null },
        { value: F(na, n), trap: `Tu n’as compté que les multiples de ${a}.` },
      ],
      correction: {
        family: 'union',
        recognize: '« Multiple de a ou de b » : on additionne, puis on retire les multiples communs (multiples du PPCM).',
        steps: [
          step(`Multiples de ${a} : ${na} ; de ${b} : ${nb} ; des deux (multiples de ${l}) : ${nab}.`),
          step(`Favorables : ${na} + ${nb} − ${nab} = ${na + nb - nab} → P = ${frEq(na + nb - nab, n)}.`, 'union'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Tirages simultanés et comités
// ---------------------------------------------------------------------------

const probaComite = {
  id: 'proba-comite',
  label: 'Tirages simultanés, comités, loto',
  family: 'denombrement',
  generate(r) {
    const variant = r.pick(['groupe', 'groupe', 'cartes', 'loto']);
    if (variant === 'groupe') {
      const { h, f, k, j } = retry(() => {
        const h = r.int(3, 8);
        const f = r.int(3, 8);
        const k = r.int(2, 4);
        const j = r.int(1, k - 1);
        return j <= f && k - j <= h ? { h, f, k, j } : null;
      });
      const n = h + f;
      const fav = C(f, j) * C(h, k - j);
      const p = F(fav, C(n, k));
      return {
        statement: `Une équipe compte <b>${h} hommes</b> et <b>${f} femmes</b>. On tire au sort <b>${k} personnes</b> pour former une délégation.<br>Quelle est la probabilité que la délégation compte <b>exactement ${j} femme${j > 1 ? 's' : ''}</b> ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'groupe', h, f, k, j },
        distractors: [
          { value: F(C(f, j), C(n, k)), trap: `Tu as oublié de choisir les ${k - j} homme${k - j > 1 ? 's' : ''} : C(${h}, ${k - j}).` },
          { value: F(f ** j * h ** (k - j), n ** k), trap: 'Calcul comme avec remise, et sans compter les placements possibles.' },
          { value: F(j, k), trap: 'La proportion de femmes dans la délégation n’est pas une probabilité.' },
          { value: F(f, n), trap: null },
        ],
        correction: {
          family: 'denombrement',
          recognize: 'Tirage simultané (l’ordre ne compte pas) : P = (nombre de groupes favorables) / C(n, k).',
          steps: [
            step(`Groupes possibles : C(${n}, ${k}) = ${C(n, k)}.`, 'denombrement'),
            step(`Favorables : C(${f}, ${j}) × C(${h}, ${k - j}) = ${C(f, j)} × ${C(h, k - j)} = ${fav}.`, 'denombrement'),
            step(`P = ${frEq(fav, C(n, k))}.`),
          ],
        },
      };
    }
    if (variant === 'cartes') {
      const ev = r.pick(['deuxAs', 'deuxCoeurs', 'asRoi', 'paire']);
      const fav = { deuxAs: C(4, 2), deuxCoeurs: C(8, 2), asRoi: 16, paire: 8 * C(4, 2) }[ev];
      const label = { deuxAs: 'deux as', deuxCoeurs: 'deux cœurs', asRoi: 'un as et un roi', paire: 'deux cartes de même valeur (une paire)' }[ev];
      const p = F(fav, C(32, 2));
      return {
        statement: `On tire <b>simultanément deux cartes</b> d’un jeu de <b>32 cartes</b>.<br>Quelle est la probabilité d’obtenir ${label} ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'cartes', ev },
        distractors: [
          { value: { deuxAs: F(1, 64), deuxCoeurs: F(1, 16), asRoi: F(1, 64), paire: F(1, 8) }[ev], trap: 'Tu as calculé comme avec remise (le jeu ne contient plus que 31 cartes au 2<sup>e</sup> tirage).' },
          { value: F(fav, 32 * 31), trap: 'Mélange : tirages non ordonnés au numérateur, ordonnés au dénominateur.' },
          { value: F(2 * fav, C(32, 2)).cmp(1) <= 0 ? F(2 * fav, C(32, 2)) : F(1, 2), trap: null },
          { value: F(fav, 32), trap: null },
        ],
        correction: {
          family: 'denombrement',
          recognize: 'Deux cartes tirées simultanément : C(32, 2) = 496 mains équiprobables.',
          steps: [
            step(
              `Mains favorables : ${{ deuxAs: 'C(4, 2) = 6', deuxCoeurs: 'C(8, 2) = 28', asRoi: '4 as × 4 rois = 16', paire: '8 valeurs × C(4, 2) = 48' }[ev]}.`,
              'denombrement',
            ),
            step(`P = ${fav}/496 = <b>${fr(p)}</b>.`),
          ],
        },
      };
    }
    const n = r.int(8, 20);
    const k = r.int(2, 3);
    const p = F(1, C(n, k));
    return {
      statement: `À une loterie, on coche <b>${k} numéros</b> parmi <b>${n}</b>. On gagne si l’on a coché exactement les ${k} numéros tirés (l’ordre de tirage n’a pas d’importance).<br>Quelle est la probabilité de gagner avec une grille ?`,
      answer: p,
      format: PROBA,
      params: { kind: 'loto', n, k },
      distractors: [
        { value: F(1, A(n, k)), trap: `L’ordre ne compte pas : il y a C(${n}, ${k}) grilles, pas A(${n}, ${k}).` },
        { value: F(k, n), trap: null },
        { value: F(1, n ** k), trap: 'Les numéros ne peuvent pas sortir deux fois.' },
        { value: F(1, n * k), trap: null },
      ],
      correction: {
        family: 'denombrement',
        recognize: 'Une seule grille gagnante parmi toutes les combinaisons possibles (ordre indifférent).',
        steps: [step(`Grilles possibles : C(${n}, ${k}) = ${C(n, k)}.`, 'denombrement'), step(`P = <b>${fr(p)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Arbres et probabilités totales
// ---------------------------------------------------------------------------

const probaArbre = {
  id: 'proba-arbre',
  label: 'Arbres pondérés (probabilités totales)',
  family: 'arbre',
  generate(r) {
    const variant = r.pick(['urnes', 'usine', 'meteo']);
    if (variant === 'usine') {
      const { pa, da, db } = retry(() => {
        const pa = r.pick([20, 25, 30, 40, 45, 55, 60, 70, 75, 80]);
        const da = r.int(1, 9);
        const db = r.int(1, 9);
        return da !== db && (pa * da + (100 - pa) * db) / 100 !== (da + db) / 2 ? { pa, da, db } : null;
      });
      const ans = (pa * da + (100 - pa) * db) / 100;
      return {
        statement: `Une usine possède deux machines. La machine A fabrique <b>${P(pa)}</b> des pièces, dont <b>${P(da)}</b> sont défectueuses ; la machine B fabrique le reste, dont <b>${P(db)}</b> sont défectueuses.<br>On prend une pièce au hasard. Quelle est la probabilité qu’elle soit défectueuse ?`,
        answer: ans,
        format: FMT.pct({ decimals: 2 }),
        params: { kind: 'usine', pa, da, db },
        distractors: [
          { value: (da + db) / 2, trap: 'Moyenne simple : les deux machines ne produisent pas la même quantité.' },
          { value: (pa * da) / 100, trap: 'Tu as oublié la branche de la machine B.' },
          { value: da + db, trap: 'Tu as additionné les taux de défaut sans les pondérer.' },
          { value: ((100 - pa) * da + pa * db) / 100, trap: 'Pondérations inversées entre A et B.' },
        ],
        correction: {
          family: 'arbre',
          recognize: 'Deux sources possibles : on additionne les branches « A et défectueuse » + « B et défectueuse ».',
          steps: [
            step(`A et défectueuse : ${N(pa / 100)} × ${N(da / 100)} = ${N((pa * da) / 10000, 4)}.`, 'independant'),
            step(`B et défectueuse : ${N((100 - pa) / 100)} × ${N(db / 100)} = ${N(((100 - pa) * db) / 10000, 4)}.`, 'independant'),
            step(`Total : ${N(ans / 100, 4)} = <b>${P(ans)}</b>.`, 'arbre'),
          ],
        },
      };
    }
    if (variant === 'meteo') {
      const [pr, pb, pnb] = retry(() => {
        const pr = r.pick([F(1, 3), F(1, 4), F(2, 5), F(3, 10), F(1, 5), F(2, 3), F(3, 4)]);
        const pb = r.pick([F(3, 4), F(2, 3), F(4, 5), F(1, 2), F(3, 5)]);
        const pnb = r.pick([F(1, 4), F(1, 3), F(1, 5), F(1, 10), F(2, 5)]);
        return pb.cmp(pnb) > 0 ? [pr, pb, pnb] : null;
      });
      const pn = F(1).sub(pr);
      const p = pr.mul(pb).add(pn.mul(pnb));
      return {
        statement: `Chaque matin, il pleut avec une probabilité de ${fr(pr)}. S’il pleut, Inès prend le bus avec une probabilité de ${fr(pb)} ; s’il ne pleut pas, avec une probabilité de ${fr(pnb)}.<br>Quelle est la probabilité qu’Inès prenne le bus un matin donné ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'meteo', pr: pr.key(), pb: pb.key(), pnb: pnb.key() },
        distractors: [
          { value: pb.add(pnb).div(2), trap: 'Moyenne simple : la pluie et le beau temps n’ont pas la même probabilité.' },
          { value: pr.mul(pb), trap: 'Tu n’as gardé que la branche « pluie ».' },
          { value: pb.mul(pnb), trap: 'On additionne les branches, on ne multiplie pas les probabilités conditionnelles entre elles.' },
          { value: pr.mul(pnb).add(pn.mul(pb)), trap: 'Branches inversées.' },
        ],
        correction: {
          family: 'arbre',
          recognize: 'Probabilités totales : on multiplie le long de chaque branche, puis on additionne les branches qui mènent au « bus ».',
          steps: [
            step(`Pluie et bus : ${fr(pr)} × ${fr(pb)} = ${fr(pr.mul(pb))}.`, 'independant'),
            step(`Pas de pluie et bus : ${fr(pn)} × ${fr(pnb)} = ${fr(pn.mul(pnb))}.`, 'independant'),
            step(`Total : <b>${fr(p)}</b>.`, 'arbre'),
          ],
        },
      };
    }
    const die = r.chance(0.5);
    const m = die ? r.int(1, 5) : 3;
    const p1 = die ? F(m, 6) : F(1, 2);
    const { r1, n1, r2, n2 } = retry(() => {
      const n1 = r.int(3, 10);
      const n2 = r.int(3, 10);
      const r1 = r.int(1, n1 - 1);
      const r2 = r.int(1, n2 - 1);
      return n1 !== n2 && r1 * n2 !== r2 * n1 ? { r1, n1, r2, n2 } : null;
    });
    const p = p1.mul(F(r1, n1)).add(F(1).sub(p1).mul(F(r2, n2)));
    const choice = die
      ? `On lance un dé : si l’on obtient ${m === 1 ? '1' : `un nombre inférieur ou égal à ${m}`}, on tire une boule dans l’urne U₁ ; sinon, dans l’urne U₂.`
      : 'On lance une pièce équilibrée : sur « pile » on tire une boule dans l’urne U₁, sur « face » dans l’urne U₂.';
    return {
      statement: `L’urne U₁ contient <b>${r1} boule${r1 > 1 ? 's' : ''} rouge${r1 > 1 ? 's' : ''} sur ${n1}</b> ; l’urne U₂ contient <b>${r2} boule${r2 > 1 ? 's' : ''} rouge${r2 > 1 ? 's' : ''} sur ${n2}</b>. ${choice}<br>Quelle est la probabilité de tirer une boule rouge ?`,
      answer: p,
      format: PROBA,
      params: { kind: 'urnes', m: die ? m : null, r1, n1, r2, n2 },
      distractors: [
        { value: F(r1 + r2, n1 + n2), trap: 'Tu as réuni les deux urnes en une seule : or chaque urne a sa propre probabilité d’être choisie.' },
        { value: die && m !== 3 ? F(r1, n1).add(F(r2, n2)).div(2) : F(r1, n1).mul(F(r2, n2)), trap: die && m !== 3 ? 'Les deux urnes n’ont pas la même probabilité d’être choisies.' : 'On additionne les branches, on ne les multiplie pas.' },
        { value: p1.mul(F(r1, n1)), trap: 'Tu as oublié la branche de l’urne U₂.' },
        { value: F(1).sub(p1).mul(F(r1, n1)).add(p1.mul(F(r2, n2))), trap: 'Branches inversées.' },
      ],
      correction: {
        family: 'arbre',
        recognize: 'Deux étapes (choix de l’urne, puis tirage) : arbre pondéré et probabilités totales.',
        steps: [
          step(`U₁ et rouge : ${fr(p1)} × ${fr(F(r1, n1))} = ${fr(p1.mul(F(r1, n1)))}.`, 'independant'),
          step(`U₂ et rouge : ${fr(F(1).sub(p1))} × ${fr(F(r2, n2))} = ${fr(F(1).sub(p1).mul(F(r2, n2)))}.`, 'independant'),
          step(`Total : <b>${fr(p)}</b>.`, 'arbre'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 9. Probabilité conditionnelle
// ---------------------------------------------------------------------------

const COND_DICE = [
  (r) => { const s = r.pick([4, 6, 8, 10]); return { A: 'double', B: { k: 'sumEq', v: s } }; },
  (r) => ({ A: { k: 'sumGe', v: r.int(8, 11) }, B: 'auMoins6' }),
  (r) => ({ A: 'auMoins6', B: { k: 'sumGe', v: r.int(7, 10) } }),
  (r) => ({ A: 'double', B: { k: 'sumGe', v: r.int(8, 10) } }),
  (r) => ({ A: { k: 'sumEq', v: r.int(5, 9) }, B: 'premierPair' }),
];
export const DICE_PRED = {
  double: { label: 'faire un double', cond: 'on a fait un double', test: (a, b) => a === b },
  auMoins6: { label: 'qu’au moins un dé affiche 6', cond: 'au moins un des dés affiche 6', test: (a, b) => a === 6 || b === 6 },
  premierPair: { label: 'que le premier dé soit pair', cond: 'le premier dé affiche un nombre pair', test: (a) => a % 2 === 0 },
  sumEq: (v) => ({ label: `que la somme soit égale à ${v}`, cond: `la somme vaut ${v}`, test: (a, b) => a + b === v }),
  sumGe: (v) => ({ label: `que la somme soit au moins égale à ${v}`, cond: `la somme est au moins égale à ${v}`, test: (a, b) => a + b >= v }),
};
const predOf = (x) => (typeof x === 'string' ? DICE_PRED[x] : DICE_PRED[x.k](x.v));

const CHILDREN = [
  { n: 2, cond: 'au moins un des deux enfants est une fille', ask: 'que les deux soient des filles', c: (g) => g >= 1, e: (g) => g === 2 },
  { n: 2, cond: 'l’aîné est une fille', ask: 'que les deux soient des filles', c: (g, s) => s[0] === 'F', e: (g) => g === 2 },
  { n: 3, cond: 'au moins un des trois enfants est une fille', ask: 'que les trois soient des filles', c: (g) => g >= 1, e: (g) => g === 3 },
  { n: 3, cond: 'au moins un des trois enfants est une fille', ask: 'qu’il y ait exactement deux filles', c: (g) => g >= 1, e: (g) => g === 2 },
  { n: 3, cond: 'au moins deux des trois enfants sont des filles', ask: 'que les trois soient des filles', c: (g) => g >= 2, e: (g) => g === 3 },
];
export function familySeqs(n) {
  const out = [];
  for (let m = 0; m < 2 ** n; m++) out.push(Array.from({ length: n }, (_, i) => ((m >> i) & 1 ? 'F' : 'G')));
  return out;
}

const probaConditionnelle = {
  id: 'proba-conditionnelle',
  label: 'Probabilité conditionnelle',
  family: 'conditionnel',
  generate(r) {
    const variant = r.pick(['des', 'bayes', 'enfants', 'tableau']);
    if (variant === 'des') {
      const { A: a, B: b } = r.pick(COND_DICE)(r);
      const pa = predOf(a);
      const pb = predOf(b);
      const nB = couples(6, pb.test).length;
      const nAB = couples(6, (x, y) => pa.test(x, y) && pb.test(x, y)).length;
      const nA = couples(6, pa.test).length;
      const p = F(nAB, nB);
      return {
        statement: `On lance deux dés équilibrés à 6 faces. On sait que <b>${pb.cond}</b>.<br>Quelle est alors la probabilité ${pa.label} ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'des', a, b },
        distractors: [
          { value: F(nAB, 36), trap: 'Tu as divisé par 36 : l’information réduit l’univers aux seuls cas où elle est vraie.' },
          { value: F(nA, 36), trap: 'C’est la probabilité sans tenir compte de l’information.' },
          { value: F(nAB, nA), trap: 'Tu as calculé P(B | A) au lieu de P(A | B).' },
          { value: F(1).sub(p).n > 0 ? F(1).sub(p) : F(1, 2), trap: null },
        ],
        correction: {
          family: 'conditionnel',
          recognize: '« On sait que… » : on ne garde que les issues compatibles avec l’information, puis on compte.',
          steps: [
            step(`Issues où ${pb.cond} : ${listCouples(couples(6, pb.test))} → ${nB}.`, 'conditionnel'),
            step(`Parmi elles, celles qui conviennent : ${listCouples(couples(6, (x, y) => pa.test(x, y) && pb.test(x, y)))} → ${nAB}.`),
            step(`P = ${frEq(nAB, nB)}.`),
          ],
        },
      };
    }
    if (variant === 'bayes') {
      const { pm, a, b } = retry(() => {
        const pm = r.pick([40, 45, 55, 60, 65, 70, 75, 80]);
        const a = r.pick([10, 20, 25, 30, 40, 50]);
        const b = r.pick([10, 20, 25, 30, 40, 50]);
        return a !== b ? { pm, a, b } : null;
      });
      const fem = (100 - pm) * b;
      const p = F(fem, pm * a + fem);
      return {
        statement: `Dans une entreprise, <b>${P(pm)}</b> des salariés sont des hommes. <b>${P(a)} des hommes</b> et <b>${P(b)} des femmes</b> sont cadres.<br>On choisit un <b>cadre</b> au hasard. Quelle est la probabilité que ce soit une femme ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'bayes', pm, a, b },
        distractors: [
          { value: F(b, 100), trap: `${P(b)}, c’est P(cadre | femme), pas P(femme | cadre).` },
          { value: F(100 - pm, 100), trap: 'C’est la proportion de femmes dans toute l’entreprise, pas parmi les cadres.' },
          { value: F(fem, 10000), trap: 'C’est P(femme ET cadre) : il faut encore diviser par P(cadre).' },
          { value: F(pm * a, pm * a + fem), trap: 'C’est la probabilité que ce soit un homme.' },
        ],
        correction: {
          family: 'conditionnel',
          recognize: 'On connaît P(cadre | sexe) et on cherche P(sexe | cadre) : P(F | C) = P(F et C) / P(C).',
          steps: [
            step(`Sur 10 000 salariés : ${N(pm * 100)} hommes dont ${N(pm * a)} cadres ; ${N((100 - pm) * 100)} femmes dont ${N(fem)} cadres.`, 'arbre'),
            step(`Cadres : ${N(pm * a)} + ${N(fem)} = ${N(pm * a + fem)}.`),
            step(`P = ${N(fem)}/${N(pm * a + fem)} = <b>${fr(p)}</b>.`, 'conditionnel'),
          ],
          fast: 'Raisonne sur un effectif de 100 ou 10 000 personnes : la probabilité conditionnelle devient une simple proportion.',
        },
      };
    }
    if (variant === 'enfants') {
      const c = r.pick(CHILDREN);
      const seqs = familySeqs(c.n);
      const girls = (s) => s.filter((x) => x === 'F').length;
      const nC = seqs.filter((s) => c.c(girls(s), s)).length;
      const nCE = seqs.filter((s) => c.c(girls(s), s) && c.e(girls(s), s)).length;
      const nE = seqs.filter((s) => c.e(girls(s), s)).length;
      const p = F(nCE, nC);
      return {
        statement: `Une famille a <b>${c.n} enfants</b>. On suppose qu’à chaque naissance, fille et garçon sont équiprobables, indépendamment. On sait que <b>${c.cond}</b>.<br>Quelle est la probabilité ${c.ask} ?`,
        answer: p,
        format: PROBA,
        params: { kind: 'enfants', idx: CHILDREN.indexOf(c) },
        distractors: [
          { value: F(nE, 2 ** c.n), trap: 'Tu n’as pas tenu compte de l’information.' },
          { value: F(1, 2), trap: p.eq(F(1, 2)) ? null : '« Au moins une fille » ne dit pas lequel des enfants est une fille : les cas restent multiples.' },
          { value: F(1, c.n), trap: null },
          { value: F(nCE, nC + 1), trap: null },
          { value: F(1, 3), trap: c.cond.includes('aîné') ? 'Ici on sait <b>lequel</b> des enfants est une fille : il ne reste qu’un enfant inconnu.' : null },
        ],
        correction: {
          family: 'conditionnel',
          recognize: 'On liste les compositions équiprobables (dans l’ordre des naissances), on garde celles compatibles avec l’information.',
          steps: [
            step(`${2 ** c.n} compositions équiprobables : ${seqs.map((s) => s.join('')).join(', ')} (F = fille, G = garçon).`),
            step(`Compatibles avec l’information : ${nC} ; parmi elles, favorables : ${nCE}.`, 'conditionnel'),
            step(`P = ${frEq(nCE, nC)}.`),
          ],
        },
      };
    }
    const { tot, en, es, both } = retry(() => {
      const tot = 10 * r.int(10, 40);
      const en = 5 * r.int(6, tot / 5 - 4);
      const es = 5 * r.int(4, tot / 5 - 4);
      const both = 5 * r.int(1, Math.min(en, es) / 5 - 1);
      return en + es - both <= tot && both * tot !== en * es ? { tot, en, es, both } : null;
    });
    const p = F(both, en);
    return {
      statement: `Dans une école de <b>${tot} étudiants</b>, <b>${en}</b> apprennent l’anglais, <b>${es}</b> apprennent l’espagnol et <b>${both}</b> apprennent les deux langues.<br>On choisit au hasard un étudiant qui apprend l’anglais. Quelle est la probabilité qu’il apprenne aussi l’espagnol ?`,
      answer: p,
      format: PROBA,
      params: { kind: 'tableau', tot, en, es, both },
      distractors: [
        { value: F(both, tot), trap: 'Tu as divisé par l’effectif total : on se restreint aux étudiants qui font de l’anglais.' },
        { value: F(both, es), trap: 'C’est P(anglais | espagnol), pas P(espagnol | anglais).' },
        { value: F(es, tot), trap: 'C’est la proportion d’hispanisants dans toute l’école.' },
        { value: F(en - both, en), trap: 'C’est la probabilité de ne faire que de l’anglais.' },
      ],
      correction: {
        family: 'conditionnel',
        recognize: '« Parmi ceux qui… » : l’univers se réduit au groupe indiqué.',
        steps: [step(`Univers : les ${en} anglicistes.`, 'conditionnel'), step(`Favorables : ${both} → P = ${frEq(both, en)}.`)],
      },
    };
  },
};

export const TYPES = [probaDe, probaUrne, probaSansRemise, probaRepetee, probaContraire, probaUnion, probaComite, probaArbre, probaConditionnelle];
