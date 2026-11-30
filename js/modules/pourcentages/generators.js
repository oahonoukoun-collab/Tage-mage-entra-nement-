// Générateurs du module « Pourcentages ».
// Tous les calculs sont faits en fractions exactes (Frac) : les réponses sont garanties
// exactes au centième près ; les pièges peuvent, eux, être arrondis.
import { Frac, F } from '../../core/frac.js';
import { step, N, P, PS, E, retry, dec, cm, FMT } from '../../core/gen.js';

const fx = (x) => Frac.from(x);
/** t % de n, exact */
const pctOf = (t, n) => fx(n).mul(fx(t)).div(100);
/** « augmente de 20 % » / « baisse de 15 % » */
const evo = (t, up = 'augmente', down = 'baisse') => `${t > 0 ? up : down} de ${P(Math.abs(t))}`;
/** coefficient multiplicateur écrit à la française */
const CM = (t) => N(cm(t), 6);

// ---------------------------------------------------------------------------
// 1. Prendre un pourcentage d'un nombre
// ---------------------------------------------------------------------------

function fastPct(t, n) {
  const special = { 25: 'un quart', 50: 'la moitié', 75: 'trois quarts', 20: 'un cinquième', 12.5: 'un huitième' };
  if (special[t]) return `${P(t)}, c’est ${special[t]} : ${P(t)} de ${N(n)} = ${N(pctOf(t, n))}.`;
  if (t === 2.5) return `10 % de ${N(n)} = ${N(n / 10)}, et 2,5 % en est le quart : ${N(pctOf(t, n))}.`;
  const k = Math.floor(t / 10);
  const half = t % 10 === 5;
  const parts = [];
  if (k) parts.push(k === 1 ? N(n / 10) : `${k} × ${N(n / 10)}`);
  if (half) parts.push(N(n / 20));
  return `10 % de ${N(n)} = ${N(n / 10)}${half ? ` ; 5 % = la moitié = ${N(n / 20)}` : ''} ; donc ${P(t)} = ${parts.join(' + ')} = ${N(pctOf(t, n))}.`;
}

const CTX_PART = [
  { s: (t, n) => `Combien font <b>${P(t)} de ${N(n)}</b> ?`, unit: null },
  { s: (t, n) => `Un lycée compte <b>${N(n)} élèves</b>, dont <b>${P(t)}</b> sont internes.<br>Combien y a-t-il d’internes ?`, unit: null, maxT: 100 },
  { s: (t, n) => `Karim gagne <b>${E(n)}</b> par mois et consacre <b>${P(t)}</b> de son salaire au loyer.<br>Quel est le montant de son loyer ?`, unit: '€', maxT: 100 },
  { s: (t, n) => `Une usine produit <b>${N(n)} pièces</b> par jour ; <b>${P(t)}</b> sont exportées.<br>Combien de pièces sont exportées chaque jour ?`, unit: null, maxT: 100 },
];

const pctDe = {
  id: 'pct-de',
  label: 'Prendre un pourcentage d’un nombre',
  family: 'part',
  generate(r) {
    const variant = r.pick(['direct', 'direct', 'chaine', 'remise']);

    if (variant === 'chaine') {
      const { t1, t2, n } = retry(() => {
        const t1 = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]);
        const t2 = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]);
        const n = r.pick([200, 400, 500, 800, 1000, 1200, 1600, 2000, 2400, 3000, 4000]);
        return pctOf(t1, pctOf(t2, n)).isInt() && pctOf(t2, n).isInt() ? { t1, t2, n } : null;
      });
      const mid = pctOf(t2, n);
      const answer = pctOf(t1, mid);
      return {
        statement: `Une entreprise emploie <b>${N(n)} salariés</b>. <b>${P(t2)}</b> d’entre eux sont cadres, et <b>${P(t1)} des cadres</b> sont des femmes.<br>Combien l’entreprise compte-t-elle de femmes cadres ?`,
        answer: answer.value(),
        format: FMT.int({ unit: 'salariés' }),
        params: { kind: 'chaine', t1, t2, n },
        distractors: [
          { value: pctOf(t1 + t2, n).value(), trap: 'Tu as additionné les pourcentages : une part d’une part se calcule en les multipliant.' },
          { value: mid.value(), trap: 'C’est le nombre de cadres (première étape seulement).' },
          { value: pctOf(t1, n).value(), trap: `Tu as pris ${P(t1)} de l’effectif total, au lieu de ${P(t1)} des cadres.` },
          { value: answer.value() * 100, trap: 'Tu as oublié une division par 100.' },
        ],
        correction: {
          family: 'part',
          recognize: 'Une part d’une part : « t₁ % des t₂ % » → on enchaîne les deux pourcentages (on les multiplie).',
          steps: [
            step(`Cadres : ${P(t2)} de ${N(n)} = ${N(n)} × ${N(t2 / 100)} = ${N(mid)}.`, 'part'),
            step(`Femmes cadres : ${P(t1)} de ${N(mid)} = <b>${N(answer)}</b>.`, 'part'),
          ],
          fast: `${P(t1)} × ${P(t2)} = ${P((t1 * t2) / 100)} de l’effectif, soit ${P((t1 * t2) / 100)} de ${N(n)} = ${N(answer)}.`,
        },
      };
    }

    if (variant === 'remise') {
      const p = r.pick([20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 120, 150, 180, 240, 250, 300, 360]);
      const t = r.pick([10, 15, 20, 25, 30, 35, 40, 50, 60, 70]);
      const answer = fx(p).mul(cm(-t));
      return {
        statement: `Un article coûte <b>${E(p)}</b>. Pendant les soldes, son prix baisse de <b>${P(t)}</b>.<br>Quel est le prix soldé ?`,
        answer: answer.value(),
        format: FMT.eur(),
        params: { kind: 'remise', p, t },
        distractors: [
          { value: pctOf(t, p).value(), trap: 'C’est le montant de la remise, pas le prix payé.' },
          { value: p - t, trap: `Tu as retiré ${t} euros au lieu de ${t} %.` },
          { value: fx(p).mul(cm(t)).value(), trap: 'Tu as augmenté le prix au lieu de le baisser.' },
          { value: pctOf(t, p).value() / 10, trap: 'Erreur de virgule.' },
        ],
        correction: {
          family: 'coef',
          recognize: `Baisser de ${P(t)} revient à multiplier par le coefficient 1 − ${N(t / 100)} = ${CM(-t)}.`,
          steps: [
            step(`Coefficient multiplicateur : 1 − ${t}/100 = ${CM(-t)}.`, 'coef'),
            step(`Prix soldé : ${E(p)} × ${CM(-t)} = <b>${E(answer)}</b>.`, 'coef'),
          ],
          fast: `Remise : ${P(t)} de ${N(p)} = ${N(pctOf(t, p))} € ; ${N(p)} − ${N(pctOf(t, p))} = ${N(answer)} €.`,
        },
      };
    }

    // direct
    const ctx = r.pick(CTX_PART);
    const { t, n } = retry(() => {
      const t = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 55, 60, 65, 70, 75, 80, 85, 90, 12.5, 2.5, 120, 150]);
      if (ctx.maxT && t > ctx.maxT) return null;
      const n = r.pick([40, 60, 80, 120, 140, 160, 180, 200, 240, 280, 320, 360, 400, 440, 480, 520, 600, 640, 720, 800, 960, 1200, 1600, 2400]);
      return pctOf(t, n).isInt() ? { t, n } : null;
    });
    const a = pctOf(t, n).value();
    const distractors = [
      { value: a * 10, trap: `Erreur de virgule : ${P(t)} = ${N(t)}/100 (et non ${N(t)}/10).` },
      { value: n + a, trap: `Tu as augmenté ${N(n)} de ${P(t)} au lieu d’en prendre ${P(t)}.` },
      { value: a / 10, trap: 'Erreur de virgule : un rang de trop.' },
    ];
    if (t < 100) distractors.splice(1, 0, { value: n - a, trap: `Tu as calculé ce qui reste (${P(100 - t)}) au lieu de ${P(t)}.` });
    return {
      statement: ctx.s(t, n),
      answer: a,
      format: ctx.unit ? FMT.num({ unit: ctx.unit }) : FMT.num(),
      params: { kind: 'direct', t, n },
      distractors,
      correction: {
        family: 'part',
        recognize: `« ${P(t)} de ${N(n)} » : on prend une part d’un tout → on multiplie par ${t}/100.`,
        steps: [step(`${P(t)} de ${N(n)} = ${N(n)} × ${N(t)} / 100 = <b>${N(a)}</b>.`, 'part')],
        fast: fastPct(t, n),
        tip: 'Astuce : t % de n = n % de t (8 % de 50 = 50 % de 8 = 4).',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 2. Taux d'évolution
// ---------------------------------------------------------------------------

const CTX_TAUX = [
  { s: (a, b) => `Le prix d’un vélo passe de <b>${E(a)}</b> à <b>${E(b)}</b>.`, values: [80, 120, 150, 200, 240, 250, 300, 400, 500, 600, 800, 1200] },
  { s: (a, b) => `La population d’un village passe de <b>${N(a)}</b> à <b>${N(b)} habitants</b>.`, values: [400, 500, 800, 1200, 1500, 2000, 2500, 3000, 4000, 5000] },
  { s: (a, b) => `Le chiffre d’affaires d’une PME passe de <b>${N(a)} k€</b> à <b>${N(b)} k€</b>.`, values: [200, 250, 400, 500, 600, 750, 800, 1000, 1200, 1500] },
  { s: (a, b) => `Le nombre d’abonnés d’une chaîne passe de <b>${N(a)}</b> à <b>${N(b)}</b>.`, values: [1200, 2000, 2500, 3000, 4000, 6000, 8000, 10000] },
  { s: (a, b) => `Le salaire mensuel de Léa passe de <b>${E(a)}</b> à <b>${E(b)}</b>.`, values: [1500, 1600, 1800, 2000, 2400, 2500, 3000] },
];

const pctTaux = {
  id: 'pct-taux',
  label: 'Calculer un taux d’évolution',
  family: 'taux',
  generate(r) {
    const ctx = r.pick(CTX_TAUX);
    const { vi, t } = retry(() => {
      const vi = r.pick(ctx.values);
      const t = r.chance(0.4) ? -r.int(2, 60) : r.int(2, 150);
      return (vi * t) % 100 === 0 ? { vi, t } : null;
    });
    const vf = (vi * (100 + t)) / 100;
    const diff = vf - vi;
    const distractors = [
      { value: (diff / vf) * 100, trap: 'Tu as divisé par la valeur d’arrivée : on divise toujours par la valeur de <b>départ</b>.' },
      { value: (vf / vi) * 100, trap: `Tu as donné le rapport arrivée/départ (le coefficient ${N(vf / vi, 4)}) au lieu du taux : il faut retirer 100 %.` },
      { value: -t, trap: `Erreur de signe : la valeur a ${t > 0 ? 'augmenté' : 'diminué'}.` },
    ];
    if (Math.abs(diff) !== Math.abs(t)) distractors.push({ value: diff, trap: `Tu as donné l’écart en valeur (${N(diff)}), pas en pourcentage.` });
    return {
      statement: `${ctx.s(vi, vf)}<br>Quel est le taux d’évolution ?`,
      answer: t,
      format: FMT.pctSigned(),
      params: { vi, vf },
      distractors,
      correction: {
        family: 'taux',
        recognize: 'On compare une valeur d’arrivée à une valeur de départ : taux = (arrivée − départ) / départ.',
        steps: [
          step(`Écart : ${N(vf)} − ${N(vi)} = ${N(diff)}.`),
          step(`Taux : ${N(diff)} / ${N(vi)} = ${N(t / 100, 4)} = <b>${PS(t)}</b>.`, 'taux'),
        ],
        fast: `Coefficient : ${N(vf)} / ${N(vi)} = ${N(vf / vi, 4)}, donc ${PS(t)}.`,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Évolutions successives
// ---------------------------------------------------------------------------

const CTX_SUCC = [
  (evs) => `Le prix d’un article ${evs.map((t) => evo(t)).join(', puis ')}.`,
  (evs) => `Une action ${evs.map((t) => evo(t, 'gagne', 'perd')).join(', puis ')}.`,
  (evs) => `La fréquentation d’un musée ${evs.map((t, i) => `${evo(t)} ${['la première année', 'la deuxième année', 'la troisième année'][i]}`).join(', puis ')}.`,
  (evs) => `Le loyer d’un appartement ${evs.map((t) => evo(t)).join(', puis ')}.`,
];

const pctSuccessifs = {
  id: 'pct-successifs',
  label: 'Hausses et baisses successives',
  family: 'successif',
  generate(r) {
    const variant = r.pick(['deux', 'deux', 'compense', 'trois', 'repete']);
    const coefOf = (e) => e.reduce((acc, t) => acc.mul(cm(t)), F(1));
    let evs;
    if (variant === 'deux') {
      evs = retry(() => {
        const a = 5 * r.int(-10, 12);
        const b = 5 * r.int(-10, 12);
        return a && b && !coefOf([a, b]).eq(1) ? [a, b] : null;
      });
    } else if (variant === 'compense') {
      const t = r.pick([10, 20, 25, 30, 40, 50]);
      evs = r.chance() ? [t, -t] : [-t, t];
    } else if (variant === 'trois') {
      evs = retry(() => {
        const e = [0, 0, 0].map(() => 10 * r.int(-4, 5));
        return e.every((x) => x !== 0) && !coefOf(e).eq(1) ? e : null;
      });
    } else {
      const t = r.pick([10, 20, 50, -10, -20, -50]);
      evs = Array(r.int(2, 3)).fill(t);
    }
    const coef = coefOf(evs);
    const answer = dec(coef.sub(1).mul(100));
    const sum = evs.reduce((s, t) => s + t, 0);
    const statement =
      variant === 'repete'
        ? `Un capital ${evo(evs[0])} chaque année pendant <b>${evs.length} ans</b>.<br>Quelle est l’évolution globale sur ${evs.length} ans ?`
        : `${r.pick(CTX_SUCC)(evs)}<br>Quelle est l’évolution globale ?`;
    const distractors = [{ value: sum, trap: 'Les taux ne s’additionnent pas : on multiplie les coefficients multiplicateurs.' }];
    if (answer !== 0) distractors.push({ value: -answer, trap: 'Erreur de signe sur le résultat.' });
    if (variant === 'compense') {
      const t = Math.abs(evs[0]);
      distractors.push({ value: -t, trap: 'Tu n’as retenu que la baisse.' });
      distractors.push({ value: -t / 10, trap: 'La perte vaut t²/100 %, pas t/10 %.' });
    } else if (evs.length === 2) {
      const [a, b] = evs;
      distractors.push({ value: a + b - (a * b) / 100, trap: 'Le terme croisé a × b / 100 a été retranché au lieu d’être ajouté.' });
      distractors.push({ value: (a * b) / 100, trap: 'Tu n’as gardé que le terme croisé a × b / 100.' });
    } else {
      distractors.push({ value: sum / evs.length, trap: 'Tu as fait la moyenne des taux.' });
    }
    return {
      statement,
      answer,
      format: FMT.pctSigned(),
      params: { evs },
      distractors,
      correction: {
        family: 'successif',
        recognize: 'Plusieurs évolutions qui s’enchaînent : chacune s’applique au résultat de la précédente → on multiplie les coefficients.',
        steps: [
          ...evs.map((t) => step(`${PS(t)} → × ${CM(t)}`, 'coef')),
          step(`Coefficient global : ${evs.map(CM).join(' × ')} = ${N(coef, 6)}.`, 'successif'),
          step(`Évolution globale : ${N(coef, 6)} − 1 = ${N(coef.sub(1), 6)} → <b>${PS(answer)}</b>.`),
        ],
        fast:
          evs.length === 2
            ? `Pour deux évolutions a et b : a + b + ab/100 = ${N(evs[0])} + ${N(evs[1])} + (${N(evs[0] * evs[1])})/100 = ${N(answer)} %.`
            : null,
        tip: variant === 'compense' ? 'Une hausse puis une baisse du même pourcentage donnent toujours une baisse globale de t²/100 %.' : null,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Évolution réciproque
// ---------------------------------------------------------------------------

/** Taux t (multiples de 2,5) dont le taux réciproque tombe juste au centième */
const RECIP = [];
for (let k = -36; k <= 160; k++) {
  const t = k * 2.5;
  if (t === 0) continue;
  const back = dec(fx(t).mul(-100).div(fx(t).add(100)));
  if (back !== null && Math.abs(back) <= 900) RECIP.push(t);
}

const CTX_RECIP = [
  { down: 'Le cours d’une action baisse', up: 'Le cours d’une action augmente', what: 'retrouver sa valeur initiale' },
  { down: 'Le prix d’un article baisse', up: 'Le prix d’un article augmente', what: 'revenir à son prix de départ' },
  { down: 'La production d’une usine baisse', up: 'La production d’une usine augmente', what: 'retrouver son niveau initial' },
  { down: 'Le nombre d’adhérents d’un club baisse', up: 'Le nombre d’adhérents d’un club augmente', what: 'revenir à son niveau de départ' },
];

const pctReciproque = {
  id: 'pct-reciproque',
  label: 'Revenir à la valeur de départ (évolution réciproque)',
  family: 'reciproque',
  generate(r) {
    const t = r.pick(RECIP);
    const ctx = r.pick(CTX_RECIP);
    const c = cm(t);
    const answer = dec(c.inv().sub(1).mul(100));
    const statement = `${t < 0 ? ctx.down : ctx.up} de <b>${P(Math.abs(t))}</b>.<br>De quel pourcentage doit-il ${t < 0 ? 'augmenter' : 'baisser'} pour ${ctx.what} ?`;
    return {
      statement,
      answer,
      format: FMT.pctSigned(),
      params: { t },
      distractors: [
        { value: -t, trap: `Le même pourcentage en sens inverse ne suffit pas : ${t < 0 ? 'la hausse' : 'la baisse'} s’applique à une base ${t < 0 ? 'plus petite' : 'plus grande'}.` },
        { value: c.inv().mul(100).value(), trap: `Tu as donné le coefficient (${N(c.inv(), 4)}) et non le taux : il faut retirer 100 %.` },
        { value: t, trap: 'Tu as répété la même évolution au lieu de la compenser.' },
        { value: -t * (1 + Math.abs(t) / 100), trap: 'Tu as appliqué l’évolution au taux lui-même.' },
      ],
      correction: {
        family: 'reciproque',
        recognize: 'On veut annuler une évolution : on multiplie par l’inverse du coefficient multiplicateur.',
        steps: [
          step(`Coefficient de l’évolution : 1 ${t < 0 ? '−' : '+'} ${N(Math.abs(t) / 100, 4)} = ${CM(t)}.`, 'coef'),
          step(`Pour revenir au départ : × 1/${CM(t)} = × ${N(c.inv(), 6)}.`, 'reciproque'),
          step(`Taux : ${N(c.inv(), 6)} − 1 = ${N(c.inv().sub(1), 6)} → <b>${PS(answer)}</b>.`),
        ],
        tip: 'À connaître : −20 % ↔ +25 % ; −50 % ↔ +100 % ; −25 % ↔ +33,3 % ; −75 % ↔ +300 %.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Retrouver la valeur de départ
// ---------------------------------------------------------------------------

const pctInitial = {
  id: 'pct-initial',
  label: 'Retrouver la valeur de départ',
  family: 'initial',
  generate(r) {
    const variant = r.pick(['hausse', 'remise', 'tva', 'ecart']);

    if (variant === 'ecart') {
      const { vi, t } = retry(() => {
        const vi = r.pick([40, 60, 80, 120, 150, 160, 200, 240, 250, 300, 400, 500]);
        const t = r.pick([5, 10, 15, 20, 25, 30, 40, 50]);
        return pctOf(t, vi).isInt() ? { vi, t } : null;
      });
      const d = pctOf(t, vi).value();
      const vf = vi + d;
      return {
        statement: `Après une hausse de <b>${P(t)}</b>, le prix d’un abonnement annuel a augmenté de <b>${E(d)}</b>.<br>Quel est le <b>nouveau</b> prix de l’abonnement ?`,
        answer: vf,
        format: FMT.eur(),
        params: { kind: 'ecart', t, d },
        distractors: [
          { value: vi, trap: 'C’est l’ancien prix ; on demandait le nouveau.' },
          { value: d * t, trap: 'Tu as multiplié l’écart par le taux.' },
          { value: vi - d, trap: 'Tu as retiré la hausse au lieu de l’ajouter.' },
          { value: d * (100 - t) / t, trap: 'Tu as pris 100 − t % au lieu de 100 + t %.' },
        ],
        correction: {
          family: 'initial',
          recognize: `On connaît la hausse en euros et en % : ${E(d)} représentent ${P(t)} de l’ancien prix.`,
          steps: [
            step(`${P(t)} de l’ancien prix = ${E(d)} → ancien prix = ${N(d)} × 100 / ${N(t)} = ${E(vi)}.`, 'initial'),
            step(`Nouveau prix : ${N(vi)} + ${N(d)} = <b>${E(vf)}</b>.`),
          ],
          fast: `Le nouveau prix vaut ${P(100 + t)} de l’ancien : ${N(d)} × ${N(100 + t)} / ${N(t)} = ${E(vf)}.`,
        },
      };
    }

    let t, vi, vf, statement, distractors, coefTxt;
    if (variant === 'hausse') {
      ({ t, vi } = retry(() => {
        const t = 5 * r.int(1, 12);
        const vi = r.pick([200, 240, 300, 400, 480, 500, 600, 640, 720, 800, 900, 1000, 1200]);
        return fx(vi).mul(cm(t)).isInt() ? { t, vi } : null;
      }));
      vf = fx(vi).mul(cm(t)).value();
      statement = `Après une hausse de <b>${P(t)}</b>, un loyer s’élève à <b>${E(vf)}</b>.<br>Quel était le loyer avant la hausse ?`;
      distractors = [
        { value: fx(vf).mul(cm(-t)).value(), trap: `Tu as retiré ${P(t)} du nouveau loyer ; or les ${P(t)} portaient sur l’ancien. Il faut diviser par ${CM(t)}.` },
        { value: vf - t, trap: `Tu as retiré ${t} euros au lieu de ${P(t)}.` },
        { value: fx(vf).mul(cm(t)).value(), trap: 'Tu as appliqué une seconde hausse.' },
      ];
      coefTxt = `Une hausse de ${P(t)} multiplie par ${CM(t)}.`;
    } else if (variant === 'remise') {
      ({ t, vi } = retry(() => {
        const t = r.pick([10, 15, 20, 25, 30, 40, 50, 60, 70]);
        const vi = r.pick([40, 60, 80, 100, 120, 150, 160, 180, 200, 240, 250, 300, 400]);
        return fx(vi).mul(cm(-t)).isInt() ? { t, vi } : null;
      }));
      t = -t;
      vf = fx(vi).mul(cm(t)).value();
      statement = `Après une remise de <b>${P(-t)}</b>, un manteau coûte <b>${E(vf)}</b>.<br>Quel était son prix avant la remise ?`;
      distractors = [
        { value: fx(vf).mul(cm(-t)).value(), trap: `Ajouter ${P(-t)} au prix soldé ne suffit pas : la remise portait sur le prix d’origine. Il faut diviser par ${CM(t)}.` },
        { value: vf - t, trap: `Tu as ajouté ${-t} euros au lieu de raisonner en %.` },
        { value: fx(vf).mul(cm(t)).value(), trap: 'Tu as appliqué une seconde remise.' },
      ];
      coefTxt = `Une baisse de ${P(-t)} multiplie par ${CM(t)}.`;
    } else {
      t = r.pick([20, 20, 10, 5.5]);
      vi = retry(() => {
        const v = t === 5.5 ? 200 * r.int(1, 6) : r.pick([30, 40, 45, 60, 75, 80, 90, 120, 150, 180, 240, 250, 300, 450, 600]);
        return dec(fx(v).mul(cm(t))) !== null ? v : null;
      });
      vf = dec(fx(vi).mul(cm(t)));
      statement = `Un produit est vendu <b>${E(vf)} TTC</b>. Le taux de TVA est de <b>${P(t)}</b>.<br>Quel est son prix hors taxes (HT) ?`;
      distractors = [
        { value: fx(vf).mul(cm(-t)).value(), trap: `Tu as retiré ${P(t)} du prix TTC ; or la TVA est calculée sur le prix HT. Il faut diviser par ${CM(t)}.` },
        { value: vf - t, trap: `Tu as retiré ${N(t)} euros au lieu de ${P(t)}.` },
        { value: fx(vf).mul(cm(t)).value(), trap: 'Tu as ajouté la TVA une deuxième fois.' },
      ];
      coefTxt = `TTC = HT × ${CM(t)}.`;
    }
    distractors.push({ value: vi * 10, trap: 'Erreur de virgule.' });
    return {
      statement,
      answer: vi,
      format: FMT.eur(),
      params: { kind: variant, t, vf },
      distractors,
      correction: {
        family: 'initial',
        recognize: 'On connaît la valeur <b>après</b> l’évolution et on cherche celle d’<b>avant</b> : on divise par le coefficient multiplicateur.',
        steps: [
          step(coefTxt, 'coef'),
          step(`Valeur de départ : ${E(vf)} ÷ ${CM(t)} = <b>${E(vi)}</b>.`, 'initial'),
          step(`Vérification : ${N(vi)} × ${CM(t)} = ${N(vf)}. ✔`),
        ],
        fast: 'Teste les réponses : multiplie chacune par le coefficient et regarde laquelle redonne la valeur finale.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Proportions
// ---------------------------------------------------------------------------

const pctPart = {
  id: 'pct-part',
  label: 'Proportions et part d’une part',
  family: 'part',
  generate(r) {
    const variant = r.pick(['ratio', 'partPart', 'mix', 'effectif']);

    if (variant === 'ratio') {
      const { a, b } = retry(() => {
        const b = r.pick([20, 25, 40, 50, 80, 120, 125, 160, 200, 250, 400, 500, 800]);
        const a = r.int(1, b - 1);
        const p = dec(F(a * 100, b));
        return p !== null && Number.isInteger(p * 2) ? { a, b } : null;
      });
      const p = dec(F(a * 100, b));
      const ctx = r.pick([
        `Sur <b>${N(b)} candidats</b>, <b>${N(a)}</b> ont été admis.<br>Quel pourcentage des candidats a été admis ?`,
        `Une association compte <b>${N(b)} membres</b>, dont <b>${N(a)}</b> ont plus de 60 ans.<br>Quelle part (en %) des membres a plus de 60 ans ?`,
        `Dans un sac de <b>${N(b)} billes</b>, <b>${N(a)}</b> sont rouges.<br>Quel pourcentage des billes est rouge ?`,
      ]);
      return {
        statement: ctx,
        answer: p,
        format: FMT.pct(),
        params: { kind: 'ratio', a, b },
        distractors: [
          { value: (b / a) * 100, trap: 'Rapport inversé : on divise la partie par le tout.' },
          { value: 100 - p, trap: 'C’est le pourcentage du reste (le complément).' },
          { value: a, trap: 'Tu as donné l’effectif, pas le pourcentage.' },
          { value: p / 10, trap: 'Erreur de virgule.' },
        ],
        correction: {
          family: 'part',
          recognize: 'Proportion = partie / tout, puis × 100 pour l’avoir en %.',
          steps: [step(`${N(a)} / ${N(b)} = ${N(a / b, 4)} = <b>${P(p)}</b>.`, 'part')],
          fast: `Simplifie d’abord : ${N(a)}/${N(b)} → ramène à 100 (× ${N(100 / b, 4)}).`,
        },
      };
    }

    if (variant === 'partPart') {
      const { p1, p2 } = retry(() => {
        const p1 = r.pick([20, 25, 30, 40, 45, 50, 55, 60, 65, 70, 75, 80]);
        const p2 = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]);
        return p1 !== p2 && dec(F(p1 * p2, 100)) !== null ? { p1, p2 } : null;
      });
      const answer = dec(F(p1 * p2, 100));
      const ctx = r.pick([
        [`<b>${P(p1)}</b> des élèves d’un lycée sont des filles, et <b>${P(p2)} des filles</b> font du théâtre.`, 'des élèves sont des filles qui font du théâtre'],
        [`<b>${P(p1)}</b> des clients d’une banque ont un crédit immobilier ; <b>${P(p2)} d’entre eux</b> l’ont souscrit il y a moins de 2 ans.`, 'des clients ont un crédit immobilier de moins de 2 ans'],
        [`<b>${P(p1)}</b> des salariés d’une entreprise viennent en train, et <b>${P(p2)} d’entre eux</b> ont un abonnement annuel.`, 'des salariés viennent en train avec un abonnement annuel'],
      ]);
      const distractors = [
        { value: p2, trap: `${P(p2)} est la proportion à l’intérieur du sous-groupe, pas dans l’ensemble.` },
        { value: Math.abs(p1 - p2), trap: 'Tu as soustrait les pourcentages.' },
        { value: (p1 + p2) / 2, trap: 'Tu as fait la moyenne des deux pourcentages.' },
      ];
      if (p1 + p2 < 100) distractors.splice(1, 0, { value: p1 + p2, trap: 'Tu as additionné les pourcentages au lieu de les multiplier.' });
      return {
        statement: `${ctx[0]}<br>Quel pourcentage ${ctx[1]} ?`,
        answer,
        format: FMT.pct(),
        params: { kind: 'partPart', p1, p2 },
        distractors,
        correction: {
          family: 'part',
          recognize: 'Une part d’une part : on multiplie les deux proportions.',
          steps: [step(`${P(p2)} de ${P(p1)} = ${N(p2 / 100)} × ${P(p1)} = <b>${P(answer)}</b>.`, 'part')],
          tip: 'Sur 100 personnes : ' + `${N(p1)} sont dans le premier groupe, et ${P(p2)} d’entre elles = ${N(answer)} personnes.`,
        },
      };
    }

    if (variant === 'mix') {
      const { p, a, b } = retry(() => {
        const p = r.pick([20, 25, 30, 40, 60, 70, 75, 80]);
        const a = r.pick([10, 20, 25, 30, 40, 50, 60, 70, 80]);
        const b = r.pick([5, 10, 15, 20, 30, 40, 50]);
        const v = dec(F(p * a + (100 - p) * b, 100));
        return a !== b && v !== null && v !== (a + b) / 2 ? { p, a, b } : null;
      });
      const answer = dec(F(p * a + (100 - p) * b, 100));
      return {
        statement: `Dans une entreprise, <b>${P(p)}</b> des salariés sont cadres. <b>${P(a)} des cadres</b> et <b>${P(b)} des non-cadres</b> parlent allemand.<br>Quel pourcentage des salariés parle allemand ?`,
        answer,
        format: FMT.pct(),
        params: { kind: 'mix', p, a, b },
        distractors: [
          { value: (a + b) / 2, trap: 'Moyenne simple : les deux groupes n’ont pas la même taille, il faut pondérer.' },
          { value: dec(F(p * a, 100)) ?? (p * a) / 100, trap: 'Tu as oublié les non-cadres.' },
          { value: a + b, trap: 'Tu as additionné les deux pourcentages.' },
          { value: dec(F((100 - p) * a + p * b, 100)) ?? ((100 - p) * a + p * b) / 100, trap: 'Pondérations inversées entre cadres et non-cadres.' },
        ],
        correction: {
          family: 'part',
          recognize: 'Deux sous-groupes de tailles différentes : on additionne les parts de chacun (moyenne pondérée).',
          steps: [
            step(`Cadres qui parlent allemand : ${P(a)} de ${P(p)} = ${P(dec(F(p * a, 100)))}.`, 'part'),
            step(`Non-cadres qui parlent allemand : ${P(b)} de ${P(100 - p)} = ${P(dec(F((100 - p) * b, 100)))}.`, 'part'),
            step(`Total : <b>${P(answer)}</b>.`),
          ],
          fast: 'Raisonne sur 100 salariés : tout devient des effectifs.',
        },
      };
    }

    // effectif
    const { p, total } = retry(() => {
      const p = r.pick([10, 15, 20, 25, 30, 35, 40, 45]);
      const total = 20 * r.int(3, 30);
      return ((100 - 2 * p) * total) % 100 === 0 ? { p, total } : null;
    });
    const diff = ((100 - 2 * p) * total) / 100;
    return {
      statement: `Dans un club, <b>${P(p)}</b> des membres sont des hommes. Il y a <b>${N(diff)} femmes de plus</b> que d’hommes.<br>Combien le club compte-t-il de membres ?`,
      answer: total,
      format: FMT.int({ unit: 'membres' }),
      params: { kind: 'effectif', p, diff },
      distractors: [
        { value: (diff * 100) / p, trap: `${N(diff)} ne représente pas ${P(p)} : c’est l’écart femmes − hommes, soit ${P(100 - 2 * p)}.` },
        { value: (diff * 100) / (100 - p), trap: `Tu as pris ${N(diff)} pour le nombre de femmes (${P(100 - p)}).` },
        { value: 2 * diff, trap: 'Tu as doublé l’écart sans raisonner en pourcentage.' },
        { value: (total * (100 - p)) / 100, trap: 'C’est le nombre de femmes, pas le total.' },
      ],
      correction: {
        family: 'part',
        recognize: 'L’écart entre deux groupes est lui-même un pourcentage du total.',
        steps: [
          step(`Femmes : ${P(100 - p)}, hommes : ${P(p)} → écart : ${P(100 - 2 * p)} du total.`),
          step(`${P(100 - 2 * p)} du total = ${N(diff)} → total = ${N(diff)} × 100 / ${N(100 - 2 * p)} = <b>${N(total)}</b>.`, 'part'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Points de pourcentage
// ---------------------------------------------------------------------------

const CTX_POINTS = ['Le taux de chômage', 'Le taux de réussite à un examen', 'La part de marché d’une marque', 'Le taux d’absentéisme d’une entreprise', 'Le taux d’épargne des ménages'];

const pctPoints = {
  id: 'pct-points',
  label: 'Points de pourcentage ou pourcentage ?',
  family: 'points',
  generate(r) {
    const variant = r.pick(['points', 'relatif', 'relatif', 'applique']);
    const what = r.pick(CTX_POINTS);

    if (variant === 'applique') {
      const { a, t } = retry(() => {
        const a = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]);
        const t = r.pick([10, 20, 25, 50, 100, -10, -20, -25, -50]);
        const b = dec(fx(a).mul(cm(t)));
        return b !== null && b !== a + t ? { a, t } : null;
      });
      const b = dec(fx(a).mul(cm(t)));
      return {
        statement: `${what} était de <b>${P(a)}</b>. Il ${evo(t)}.<br>Quel est son nouveau niveau ?`,
        answer: b,
        format: FMT.pct(),
        params: { kind: 'applique', a, t },
        distractors: [
          { value: a + t, trap: `Tu as ${t > 0 ? 'ajouté' : 'retiré'} ${Math.abs(t)} points ; or « ${evo(t)} » est une évolution relative.` },
          { value: (a * Math.abs(t)) / 100, trap: 'C’est seulement la variation, pas le nouveau niveau.' },
          { value: a + t / 100, trap: 'Tu as ajouté t/100 points.' },
          { value: fx(a).mul(cm(-t)).value(), trap: 'Évolution appliquée dans le mauvais sens.' },
        ],
        correction: {
          family: 'points',
          recognize: `« ${evo(t)} » s’applique au niveau lui-même (évolution relative), pas en points.`,
          steps: [step(`${P(a)} × ${CM(t)} = <b>${P(b)}</b>.`, 'coef'), step(`L’écart est de ${N(b - a)} point${Math.abs(b - a) > 1 ? 's' : ''}, pas de ${N(Math.abs(t))}.`)],
        },
      };
    }

    const { a, b } = retry(() => {
      const a = r.pick([2, 4, 5, 8, 10, 16, 20, 25, 40, 50]);
      const b = r.int(1, 60);
      const rel = dec(F(100 * (b - a), a));
      return b !== a && rel !== null && Math.abs(rel) !== Math.abs(b - a) ? { a, b } : null;
    });
    const rel = dec(F(100 * (b - a), a));
    if (variant === 'points') {
      return {
        statement: `${what} passe de <b>${P(a)}</b> à <b>${P(b)}</b>.<br>De combien de <b>points</b> a-t-il varié ?`,
        answer: b - a,
        format: FMT.unit('points', { signed: true, positive: false }),
        params: { kind: 'points', a, b },
        distractors: [
          { value: rel, trap: 'C’est la variation relative (en %), pas l’écart en points.' },
          { value: a - b, trap: 'Erreur de signe.' },
          { value: (100 * (b - a)) / b, trap: 'Variation relative calculée par rapport à la valeur d’arrivée.' },
          { value: a + b, trap: 'Tu as additionné les deux taux.' },
        ],
        correction: {
          family: 'points',
          recognize: 'L’écart entre deux pourcentages se mesure en <b>points</b> : simple soustraction.',
          steps: [step(`${N(b)} − ${N(a)} = <b>${b - a > 0 ? '+' : ''}${N(b - a)} points</b>.`, 'points'), step(`(En pourcentage, la variation serait de ${PS(rel)}.)`)],
        },
      };
    }
    return {
      statement: `${what} passe de <b>${P(a)}</b> à <b>${P(b)}</b>.<br>De quel <b>pourcentage</b> a-t-il varié ?`,
      answer: rel,
      format: FMT.pctSigned(),
      params: { kind: 'relatif', a, b },
      distractors: [
        { value: b - a, trap: `Confusion : ${N(b - a)}, c’est l’écart en <b>points</b> de pourcentage, pas le taux d’évolution.` },
        { value: (100 * (b - a)) / b, trap: 'Tu as divisé par la valeur d’arrivée au lieu de la valeur de départ.' },
        { value: -rel, trap: 'Erreur de signe.' },
        { value: (100 * b) / a, trap: 'Tu as donné le rapport b/a au lieu du taux (il faut retirer 100 %).' },
      ],
      correction: {
        family: 'taux',
        recognize: 'On demande un pourcentage d’évolution : taux = (arrivée − départ) / départ, même si les valeurs sont elles-mêmes des %.',
        steps: [
          step(`Écart : ${N(b)} − ${N(a)} = ${N(b - a)} points.`, 'points'),
          step(`Taux : ${N(b - a)} / ${N(a)} = ${N(rel / 100, 4)} = <b>${PS(rel)}</b>.`, 'taux'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Taux moyen
// ---------------------------------------------------------------------------

const MOYEN = [];
for (const t of [5, 10, 20, 25, 30, 40, 50, 60, 100, -10, -20, -30, -40, -50]) {
  for (const n of [2, 3]) {
    const total = dec(cm(t).pow(n).sub(1).mul(100));
    if (total !== null) MOYEN.push({ t, n });
  }
}

const CTX_MOYEN = [
  (T, n) => `Le prix de l’immobilier dans une ville a ${T > 0 ? 'augmenté' : 'baissé'} de <b>${P(Math.abs(T))}</b> en <b>${n} ans</b>.`,
  (T, n) => `Un capital placé a ${T > 0 ? 'augmenté' : 'diminué'} de <b>${P(Math.abs(T))}</b> en <b>${n} ans</b>.`,
  (T, n) => `La production d’une usine a ${T > 0 ? 'progressé' : 'reculé'} de <b>${P(Math.abs(T))}</b> en <b>${n} ans</b>.`,
  (T, n) => `Le nombre d’utilisateurs d’une application a ${T > 0 ? 'augmenté' : 'baissé'} de <b>${P(Math.abs(T))}</b> en <b>${n} ans</b>.`,
];

const pctMoyen = {
  id: 'pct-moyen',
  label: 'Taux moyen sur plusieurs années',
  family: 'moyen',
  generate(r) {
    const { t, n } = r.pick(MOYEN);
    const total = dec(cm(t).pow(n).sub(1).mul(100));
    return {
      statement: `${r.pick(CTX_MOYEN)(total, n)}<br>Quel est le taux d’évolution annuel moyen ?`,
      answer: t,
      format: FMT.pctSigned(),
      params: { total, n },
      distractors: [
        { value: total / n, trap: `Tu as divisé le taux global par ${n} : les taux se composent (on multiplie les coefficients), ils ne se partagent pas.` },
        { value: total, trap: 'C’est le taux global, pas le taux annuel.' },
        { value: -t, trap: 'Erreur de signe.' },
        { value: t + (t > 0 ? 5 : -5), trap: null },
      ],
      correction: {
        family: 'moyen',
        recognize: `Un même taux répété ${n} fois : on cherche le coefficient CM tel que CM<sup>${n}</sup> = coefficient global.`,
        steps: [
          step(`Coefficient global : 1 ${total > 0 ? '+' : '−'} ${N(Math.abs(total) / 100, 4)} = ${N(cm(total), 6)}.`, 'coef'),
          step(`On cherche CM avec CM<sup>${n}</sup> = ${N(cm(total), 6)} : CM = ${CM(t)} car ${CM(t)}<sup>${n}</sup> = ${N(cm(t).pow(n), 6)}.`, 'moyen'),
          step(`Taux annuel moyen : <b>${PS(t)}</b>.`),
        ],
        fast: `Teste les réponses en les élevant à la puissance ${n} : 1,1² = 1,21 ; 1,1³ = 1,331 ; 1,2² = 1,44…`,
        tip: 'Pour une hausse, le taux moyen est toujours un peu plus petit que (taux global) / n.',
      },
    };
  },
};

export const TYPES = [pctDe, pctTaux, pctSuccessifs, pctReciproque, pctInitial, pctPart, pctPoints, pctMoyen];
