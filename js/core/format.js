const nf = new Intl.NumberFormat('fr-FR');

/** 1234567 → « 1 234 567 » */
export function fmt(n) {
  return typeof n === 'number' ? nf.format(n) : String(n);
}

export function fmtTime(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
