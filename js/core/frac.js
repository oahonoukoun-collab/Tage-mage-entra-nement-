// Fractions exactes (numérateur / dénominateur entiers, toujours réduites, dénominateur > 0).
// Utilisées pour calculer sans erreur d'arrondi (probabilités, pourcentages, équations…).

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function lcm(a, b) {
  return (a / gcd(a, b)) * b;
}

export class Frac {
  constructor(n, d = 1) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) {
      throw new Error(`Fraction invalide : ${n}/${d}`);
    }
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1;
    this.n = n / g + 0; // + 0 : évite −0
    this.d = d / g;
  }

  /** Convertit un entier, un décimal fini (0.375) ou une Frac en Frac. */
  static from(x) {
    if (x instanceof Frac) return x;
    if (Number.isInteger(x)) return new Frac(x, 1);
    if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`Nombre invalide : ${x}`);
    for (let k = 1; k <= 9; k++) {
      const p = 10 ** k;
      const m = Math.round(x * p);
      if (Math.abs(m / p - x) < 1e-12) return new Frac(m, p);
    }
    throw new Error(`Décimal non fini : ${x}`);
  }

  add(o) {
    o = Frac.from(o);
    return new Frac(this.n * o.d + o.n * this.d, this.d * o.d);
  }
  sub(o) {
    o = Frac.from(o);
    return new Frac(this.n * o.d - o.n * this.d, this.d * o.d);
  }
  mul(o) {
    o = Frac.from(o);
    return new Frac(this.n * o.n, this.d * o.d);
  }
  div(o) {
    o = Frac.from(o);
    if (o.n === 0) throw new Error('Division par zéro');
    return new Frac(this.n * o.d, this.d * o.n);
  }
  neg() {
    return new Frac(-this.n, this.d);
  }
  inv() {
    return new Frac(this.d, this.n);
  }
  pow(k) {
    if (!Number.isInteger(k)) throw new Error('Exposant non entier');
    let r = new Frac(1);
    const base = k < 0 ? this.inv() : this;
    for (let i = 0; i < Math.abs(k); i++) r = r.mul(base);
    return r;
  }
  cmp(o) {
    o = Frac.from(o);
    return Math.sign(this.n * o.d - o.n * this.d);
  }
  eq(o) {
    return this.cmp(o) === 0;
  }
  isInt() {
    return this.d === 1;
  }
  value() {
    return this.n / this.d;
  }
  key() {
    return `${this.n}/${this.d}`;
  }
  toString() {
    return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`;
  }
  /** Valeur décimale exacte si elle a au plus maxDec décimales, sinon null. */
  toDecimal(maxDec = 2) {
    for (let k = 0; k <= maxDec; k++) {
      const p = 10 ** k;
      if ((this.n * p) % this.d === 0) return Number(((this.n * p) / this.d / p).toFixed(k));
    }
    return null;
  }
}

export const F = (n, d = 1) => new Frac(n, d);
