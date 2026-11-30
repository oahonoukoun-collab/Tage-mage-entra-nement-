// Module Vitesses : chaque réponse est recalculée en simulant le mouvement ou le remplissage
// (recherche par dichotomie de l'instant où la condition est remplie), avec les données
// brutes de l'énoncé.
import { vitesses } from '../js/modules/vitesses/index.js';
import { checkModule } from './helpers.js';

/** Plus petit x de [lo, hi] tel que cond(x) devienne vrai (cond croissante). */
function firstTime(cond, lo = 0, hi = 1e5) {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (cond(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

const VERIFIERS = {
  'vit-dvt': (p) => {
    if (p.kind === 'distance') return p.v * (p.t / 60);
    if (p.kind === 'temps') return firstTime((m) => (p.v * m) / 60 >= p.d);
    return p.d / (p.t / 60);
  },
  'vit-conversion': (p) => {
    if (p.kind === 'kmh2ms') return (p.v * 1000) / 3600;
    if (p.kind === 'ms2kmh') return (p.w * 3600) / 1000;
    if (p.kind === 'h2min') return p.x * 60;
    return p.t / 60;
  },
  'vit-moyenne': (p) => {
    const avg = (legs) => legs.reduce((s, l) => s + l.d, 0) / legs.reduce((s, l) => s + l.d / l.v, 0);
    if (p.kind === 'allerRetour') return avg([{ d: 100, v: p.v1 }, { d: 100, v: p.v2 }]);
    if (p.kind === 'tempsEgaux') return avg([{ d: p.v1 * p.hh, v: p.v1 }, { d: p.v2 * p.hh, v: p.v2 }]);
    if (p.kind === 'etapes') return avg([{ d: p.d1, v: p.v1 }, { d: p.d2, v: p.v2 }]);
    // retour : plus petite vitesse de retour donnant la moyenne voulue
    return firstTime((x) => avg([{ d: 100, v: p.go }, { d: 100, v: x }]) >= p.vm, 0.01, 1e4);
  },
  'vit-croisement': (p) => {
    if (p.kind.startsWith('croise')) {
      const tau = firstTime((h) => p.v1 * h >= p.Dist - p.v2 * h); // en heures
      if (p.kind === 'croiseTemps') return tau * 60;
      if (p.kind === 'croiseHeure') return p.h0 + tau * 60;
      return p.v1 * tau;
    }
    const tau = firstTime((h) => p.v2 * h >= p.v1 * (h + p.delta / 60));
    return p.kind === 'rattrapageTemps' ? tau * 60 : p.v2 * tau;
  },
  'vit-courant': (p) => {
    if (p.kind === 'dureeAR') return (60 * p.Dist) / (p.vb + p.c) + (60 * p.Dist) / (p.vb - p.c);
    if (p.kind === 'tapis') return firstTime((s) => (p.w + p.s) * s >= p.L);
    // a = v + c, b = v − c
    const c = firstTime((x) => p.b + 2 * x >= p.a);
    return p.kind === 'courant' ? c : p.b + c;
  },
  'vit-train': (p) => {
    const ms = (kmh) => (kmh * 1000) / 3600;
    if (p.kind === 'tunnel') return firstTime((s) => ms(p.v) * s >= p.Lu + p.Lt);
    if (p.kind === 'poteau') return ms(p.v) * p.T;
    if (p.kind === 'pont') return ms(p.v) * p.T - p.Lu;
    return firstTime((s) => (ms(p.v) + ms(p.v2)) * s >= p.L1 + p.L2);
  },
  'vit-debit': (p) => {
    if (p.kind === 'volume') return firstTime((min) => p.q * 60 * min >= p.V * 1000);
    if (p.kind === 'deux') return firstTime((m) => m / p.a + m / p.b >= 1);
    if (p.kind === 'vidange') return firstTime((m) => m / p.a - m / p.b >= 1);
    // second : durée x de la seconde pompe telle que T/a + T/x = 1 (décroissant en x)
    return firstTime((x) => p.T / p.a + p.T / x <= 1, 0.01, 1e5);
  },
  'vit-travail': (p) => {
    if (p.kind === 'ensemble') return 60 * firstTime((h) => p.hours.reduce((s, x) => s + h / x, 0) >= 1);
    if (p.kind === 'ouvriers') return firstTime((days) => p.m * days >= p.n * p.d);
    const perMachineHour = p.p / (p.n * p.t);
    return perMachineHour * p.m * p.t2;
  },
  'vit-horaires': (p) => {
    const travel = firstTime((m) => (p.v * m) / 60 >= p.d);
    if (p.kind === 'depart') return p.ha - travel;
    return p.h0 + travel + p.pause;
  },
};

checkModule(vitesses, VERIFIERS);
