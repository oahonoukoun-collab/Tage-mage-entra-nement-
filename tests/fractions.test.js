// Module Fractions : chaque réponse est recalculée avec une arithmétique rationnelle
// indépendante (BigInt, écrite ici) ou en flottants, sans passer par les générateurs.
import assert from 'node:assert/strict';
import { fractions } from '../js/modules/fractions/index.js';
import { Frac } from '../js/core/frac.js';
import { checkModule } from './helpers.js';

const bgcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
/** Rationnel BigInt minimal */
class Q {
  constructor(n, d = 1n) {
    n = BigInt(n);
    d = BigInt(d);
    if (d < 0n) [n, d] = [-n, -d];
    const g = bgcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  static parse(s) {
    const [n, d] = String(s).split('/');
    return new Q(n, d ?? 1);
  }
  add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return this.add(new Q(-o.n, o.d)); }
  mul(o) { return new Q(this.n * o.n, this.d * o.d); }
  div(o) { return new Q(this.n * o.d, this.d * o.n); }
  pow(k) {
    let r = new Q(1);
    const b = k < 0 ? new Q(this.d, this.n) : this;
    for (let i = 0; i < Math.abs(k); i++) r = r.mul(b);
    return r;
  }
  toFrac() { return new Frac(Number(this.n), Number(this.d)); }
  value() { return Number(this.n) / Number(this.d); }
}
const q = (pair) => new Q(pair[0], pair[1]);
const ONE = new Q(1);

const VERIFIERS = {
  'frac-somme': (p) => p.terms.reduce((s, t, i) => s.add(q(t).mul(new Q(p.signs[i]))), new Q(0)).toFrac(),

  'frac-produit': (p) => {
    if (p.kind === 'triple') return p.fs.reduce((s, t) => s.mul(q(t)), ONE).toFrac();
    if (p.kind === 'mult') return q(p.a).mul(q(p.b)).toFrac();
    return q(p.a).div(q(p.b)).toFrac();
  },

  'frac-priorites': (p) => {
    if (p.kind === 'etagee') return new Q(p.p).add(ONE.div(new Q(p.q).add(new Q(1, p.k)))).toFrac();
    if (p.kind === 'prio') return q(p.a).add(q(p.b).mul(q(p.c))).toFrac();
    const inner = p.op === '−' ? q(p.x).sub(q(p.y)) : q(p.x).add(q(p.y));
    return inner.div(q(p.c)).toFrac();
  },

  'frac-part': (p) => {
    if (p.kind === 'reste') return ONE.sub(Q.parse(p.p1)).mul(ONE.sub(Q.parse(p.p2))).toFrac();
    if (p.kind === 'salaire') return p.R / ONE.sub(Q.parse(p.p1)).mul(ONE.sub(Q.parse(p.p2))).value();
    if (p.kind === 'reservoir') return p.V / Q.parse(p.f2).sub(Q.parse(p.f1)).value();
    return (p.known / Q.parse(p.a).value()) * Q.parse(p.c).value();
  },

  'frac-comparer': (p, question) => {
    if (p.kind === 'entre') {
      const lo = Q.parse(p.lo).value();
      const hi = Q.parse(p.hi).value();
      const inside = question.choices.filter((c) => c.value.n / c.value.d > lo && c.value.n / c.value.d < hi);
      assert.equal(inside.length, 1, 'une seule proposition doit être dans l’intervalle');
      return inside[0].value;
    }
    const vals = p.fs.map((k) => Q.parse(k));
    const best = vals.reduce((m, x) => ((p.kind === 'max' ? x.value() > m.value() : x.value() < m.value()) ? x : m));
    return best.toFrac();
  },

  'frac-conversion': (p) => {
    if (p.kind === 'dec2frac' || p.kind === 'pct2frac') {
      const s = String(p.value);
      const decs = (s.split('.')[1] || '').length;
      const base = new Q(s.replace('.', ''), 10n ** BigInt(decs));
      return (p.kind === 'pct2frac' ? base.div(new Q(100)) : base).toFrac();
    }
    const f = Q.parse(p.f).value();
    return p.kind === 'frac2pct' ? f * 100 : f;
  },

  'frac-puissances': (p) => {
    if (p.kind === 'pow') return Q.parse(p.base).pow(p.k).toFrac();
    if (p.kind === 'regles') {
      const b = BigInt(p.base);
      return new Q(b ** BigInt(p.x) * (b * b) ** BigInt(p.y), (b * b * b) ** BigInt(p.z)).toFrac();
    }
    return Math.sqrt(p.sq);
  },

  'frac-proportion': (p) => {
    if (p.kind === 'echelle') return (p.cm * p.scale) / 100000;
    if (p.kind === 'conso') return (p.c * p.dist) / 100;
    return (p.p1 / p.q1) * p.q2;
  },
};

checkModule(fractions, VERIFIERS);
