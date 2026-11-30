// Construction générique d'une question QCM à 5 réponses à partir de ce que renvoie
// un générateur de module :
//   { statement, answer, distractors: [{ value, trap }], correction, params, format? }
// Les distracteurs « pièges » sont prioritaires (dans l'ordre donné par le générateur) ;
// s'il en manque, on complète avec des valeurs proches de la bonne réponse.
//
// format (facultatif, par défaut { kind: 'int' }) décrit le type de valeur :
//   int    : entier strictement positif (module Dénombrement)
//   num    : nombre décimal — options : decimals (2), unit ('%', '€', 'km/h'…), signed (affiche +),
//            positive (true : > 0), allowZero, integer (entiers seulement)
//   frac   : fraction exacte (Frac) — options : positive (true), allowZero, max (ex. 1 pour une probabilité)
//   duree  : durée en minutes (entier > 0), affichée « 1 h 45 min »
//   heure  : heure de la journée en minutes depuis minuit, affichée « 9 h 05 »
// Option commune : order: 'shuffle' pour ne pas ranger les réponses par ordre croissant.

import { Frac } from './frac.js';
import { fmt, fmtNum, fracHtml, fmtDuree, fmtHeure } from './format.js';

export const NB_CHOICES = 5;
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const EPS = 1e-9;

function roundTo(x, dec) {
  const p = 10 ** dec;
  return Math.round(x * p + (x >= 0 ? EPS : -EPS)) / p + 0;
}

function isValidValue(v) {
  return Number.isSafeInteger(v) && v > 0;
}

/** Valeurs « plausibles » autour de la réponse, utilisées en complément (entiers). */
export function nearValues(answer) {
  const c = [
    answer * 2,
    answer / 2,
    answer + 1,
    answer - 1,
    answer * 3,
    answer / 3,
    answer + 2,
    answer - 2,
    Math.round(answer * 1.5),
    Math.round(answer * 0.75),
    answer * 4,
    answer + 10,
    answer * 10,
  ];
  return c.filter(isValidValue);
}

const toNumber = (v) => (v instanceof Frac ? v.n / v.d : v);

const KINDS = {
  int: {
    normalize: (v) => (isValidValue(v) ? v : null),
    exact: (v) => isValidValue(v),
    key: (v) => String(v),
    num: (v) => v,
    html: (v) => fmt(v),
    near: (a) => nearValues(a),
    more: (a, k) => [a + k, a - k],
  },
  num: {
    normalize(v, f) {
      v = toNumber(v);
      if (typeof v !== 'number' || !Number.isFinite(v)) return null;
      const r = roundTo(v, f.decimals ?? 2);
      if (f.integer && !Number.isInteger(r)) return null;
      if (r === 0 && !f.allowZero) return null;
      if (r < 0 && f.positive !== false) return null;
      if (f.max !== undefined && r > f.max) return null;
      return r;
    },
    exact(v, f) {
      if (v instanceof Frac) return v.toDecimal(f.decimals ?? 2) !== null;
      return typeof v === 'number' && Math.abs(roundTo(v, f.decimals ?? 2) - v) < EPS;
    },
    key: (v) => String(v),
    num: (v) => v,
    html(v, f) {
      const sign = v < 0 ? '−' : f.signed && v > 0 ? '+' : '';
      return `${sign}${fmtNum(Math.abs(v), f.decimals ?? 2)}${f.unit ? ` ${f.unit}` : ''}`;
    },
    near(a, f) {
      const c = [a + 1, a - 1, a * 2, a / 2, a + 2, a - 2, a + 5, a - 5, a + 10, a - 10, a * 1.5, a * 0.75, a * 1.2, a * 0.8, a + 0.5, a - 0.5, a * 10, a / 10, a * 3];
      if (f.positive === false) c.push(-a);
      return c;
    },
    more: (a, k) => [a + k, a - k],
  },
  frac: {
    normalize(v, f) {
      if (typeof v === 'number' && Number.isInteger(v)) v = new Frac(v);
      if (!(v instanceof Frac)) return null;
      if (v.n === 0 && !f.allowZero) return null;
      if (v.n < 0 && f.positive !== false) return null;
      if (f.max !== undefined && v.cmp(f.max) > 0) return null;
      if (v.d > (f.maxDen ?? 100000)) return null;
      return v;
    },
    exact: (v) => v instanceof Frac || Number.isInteger(v),
    key: (v) => v.key(),
    num: (v) => v.n / v.d,
    html: (v, f) => `${fracHtml(v)}${f.unit ? ` ${f.unit}` : ''}`,
    near(a, f) {
      const { n, d } = a;
      const c = [];
      const add = (x, y) => {
        if (y > 0 && Number.isSafeInteger(x) && Number.isSafeInteger(y)) c.push(new Frac(x, y));
      };
      add(n + 1, d);
      add(n - 1, d);
      add(n, d + 1);
      add(n, d - 1);
      add(d - n, d);
      add(2 * n, d);
      add(n, 2 * d);
      add(n + 1, d + 1);
      add(n * n, d * d);
      add(d, n);
      if (f.positive === false) add(-n, d);
      return c;
    },
    more: (a, k) => [new Frac(a.n + k * Math.sign(a.n || 1), a.d), new Frac(a.n, a.d + k)],
  },
  duree: {
    normalize(v) {
      v = Math.round(toNumber(v));
      return Number.isSafeInteger(v) && v > 0 ? v : null;
    },
    exact: (v) => Number.isInteger(toNumber(v)) && toNumber(v) > 0,
    key: (v) => String(v),
    num: (v) => v,
    html: (v) => fmtDuree(v),
    near: (a) => [a + 5, a - 5, a + 10, a - 10, a + 15, a - 15, a + 30, a - 30, a + 60, a - 60, a * 2, a / 2, a + 20, a - 20],
    more: (a, k) => [a + 5 * k, a - 5 * k],
  },
  heure: {
    normalize(v) {
      v = Math.round(toNumber(v));
      return Number.isSafeInteger(v) && v >= 0 && v < 1440 ? v : null;
    },
    exact: (v) => Number.isInteger(toNumber(v)) && toNumber(v) >= 0 && toNumber(v) < 1440,
    key: (v) => String(v),
    num: (v) => v,
    html: (v) => fmtHeure(v),
    near: (a) => [a + 5, a - 5, a + 10, a - 10, a + 15, a - 15, a + 30, a - 30, a + 60, a - 60, a + 20, a - 20],
    more: (a, k) => [a + 5 * k, a - 5 * k],
  },
};

const DEFAULT_FORMAT = { kind: 'int' };

function kindOf(format) {
  const K = KINDS[(format || DEFAULT_FORMAT).kind];
  if (!K) throw new Error(`Format inconnu : ${format?.kind}`);
  return K;
}

/** Ramène une valeur à sa forme canonique pour ce format (null si invalide). */
export function normalizeValue(v, format = DEFAULT_FORMAT) {
  return kindOf(format).normalize(v, format);
}

/** Clé d'égalité : deux propositions de même clé s'affichent pareil. */
export function valueKey(v, format = DEFAULT_FORMAT) {
  const K = kindOf(format);
  const n = K.normalize(v, format);
  return n === null ? null : K.key(n);
}

/** Valeur numérique (pour trier). */
export function valueNum(v, format = DEFAULT_FORMAT) {
  return kindOf(format).num(v);
}

/** Affichage HTML d'une proposition. */
export function formatValue(v, format = DEFAULT_FORMAT) {
  return kindOf(format).html(v, format);
}

export function buildChoices(rng, answer, distractors = [], format = DEFAULT_FORMAT) {
  const K = kindOf(format);
  const ans = K.normalize(answer, format);
  if (ans === null || !K.exact(answer, format)) throw new Error(`Réponse invalide : ${answer}`);
  const seen = new Set([K.key(ans)]);
  const wrong = [];
  const tryAdd = (raw, trap, mustBeExact) => {
    if (wrong.length >= NB_CHOICES - 1) return;
    let v;
    try {
      v = K.normalize(raw, format);
    } catch {
      return;
    }
    if (v === null) return;
    if (mustBeExact && !K.exact(raw, format)) return;
    const k = K.key(v);
    if (seen.has(k)) return;
    seen.add(k);
    wrong.push({ value: v, trap: trap || null });
  };
  for (const d of distractors) tryAdd(d.value, d.trap, false);
  for (const v of rng.shuffle(K.near(ans, format))) tryAdd(v, null, true);
  for (let k = 3; wrong.length < NB_CHOICES - 1 && k < 200; k++) {
    try {
      for (const v of K.more(ans, k)) tryAdd(v, null, true);
    } catch {
      /* candidat invalide : on passe au suivant */
    }
  }
  if (wrong.length < NB_CHOICES - 1) throw new Error(`Impossible de compléter le QCM pour ${answer}`);
  const choices = [{ value: ans, trap: null, correct: true }, ...wrong.map((w) => ({ ...w, correct: false }))];
  if (format.order === 'shuffle') return rng.shuffle(choices);
  // Comme au Tage Mage, les réponses sont rangées par ordre croissant.
  choices.sort((a, b) => K.num(a.value) - K.num(b.value));
  return choices;
}

let counter = 0;

/** Génère une question complète pour un type d'un module. */
export function makeQuestion(module, type, rng) {
  const raw = type.generate(rng);
  const format = raw.format || DEFAULT_FORMAT;
  const choices = buildChoices(rng, raw.answer, raw.distractors, format);
  return {
    uid: `${Date.now().toString(36)}-${(counter++).toString(36)}`,
    // Pour l'épreuve mixte, le type porte la référence de son module d'origine.
    moduleId: type.origin?.moduleId ?? module.id,
    typeId: type.origin?.typeId ?? type.id,
    statement: raw.statement,
    answer: raw.answer,
    format,
    choices,
    correctIndex: choices.findIndex((c) => c.correct),
    correction: raw.correction,
    params: raw.params,
  };
}
