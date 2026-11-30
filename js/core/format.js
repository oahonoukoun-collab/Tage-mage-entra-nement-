const nf = new Intl.NumberFormat('fr-FR');
const nfDec = {};

/** 1234567 → « 1 234 567 » */
export function fmt(n) {
  return typeof n === 'number' ? nf.format(n) : String(n);
}

/** Nombre à la française avec au plus maxDec décimales : 1234.5 → « 1 234,5 », −3 → « −3 » */
export function fmtNum(x, maxDec = 2) {
  const f = (nfDec[maxDec] ??= new Intl.NumberFormat('fr-FR', { maximumFractionDigits: maxDec }));
  return f.format(x + 0).replace('-', '−');
}

/** Fraction affichée « empilée » (HTML). Accepte tout objet { n, d }. */
export function fracHtml(f) {
  if (f.d === 1) return fmtNum(f.n, 0);
  const sign = f.n < 0 ? '−' : '';
  return `${sign}<span class="frac"><span class="frac-n">${fmt(Math.abs(f.n))}</span><span class="frac-d">${fmt(f.d)}</span></span>`;
}

/** Durée en minutes → « 2 h 15 min », « 45 min », « 3 h » */
export function fmtDuree(min) {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  if (r === 0) return `${h} h`;
  return `${h} h ${String(r).padStart(2, '0')} min`;
}

/** Minutes depuis minuit → « 9 h 05 » */
export function fmtHeure(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

export function fmtTime(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
