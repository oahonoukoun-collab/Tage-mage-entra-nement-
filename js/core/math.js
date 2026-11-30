// Fonctions combinatoires de base. Elles renvoient des Number ;
// un résultat hors de Number.MAX_SAFE_INTEGER est détectable avec Number.isSafeInteger.

export function fact(n) {
  if (!Number.isInteger(n) || n < 0) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function pow(n, k) {
  if (!Number.isInteger(k) || k < 0) return NaN;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n;
  return r;
}

/** Arrangements : A(n, k) = n × (n−1) × … × (n−k+1) */
export function A(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || n < 0 || k > n) return NaN;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}

/** Combinaisons : C(n, k) = n! / (k!(n−k)!) — calcul multiplicatif exact */
export function C(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || n < 0 || k > n) return NaN;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/** Permutations d'un multiensemble : n! / (a! b! …) */
export function multinomial(counts) {
  const n = counts.reduce((s, c) => s + c, 0);
  let r = 1;
  let used = 0;
  for (const c of counts) {
    r *= C(used + c, c);
    used += c;
  }
  return n >= 0 ? r : NaN;
}
