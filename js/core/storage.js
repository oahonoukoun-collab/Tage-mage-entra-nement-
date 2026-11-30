// Persistance dans le navigateur (localStorage), avec repli en mémoire
// si le stockage est indisponible (navigation privée, etc.).

const STATS_KEY = 'tm.stats.v1';
const SERIES_KEY = 'tm.series.v1';
const PREFS_KEY = 'tm.prefs.v1';

const memory = {};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return key in memory ? memory[key] : fallback;
  }
}

function write(key, value) {
  memory[key] = value;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : on garde la copie en mémoire */
  }
}

/** Statistiques : { [moduleId]: { [typeId]: { n, ok, skip, timeMs, recent: [0|1…] } } } */
export function getStats() {
  return read(STATS_KEY, {});
}

/**
 * Enregistre une réponse.
 * @param {'ok'|'ko'|'skip'} result
 */
export function recordAnswer(moduleId, typeId, result, timeMs) {
  const stats = getStats();
  const mod = (stats[moduleId] ||= {});
  const t = (mod[typeId] ||= { n: 0, ok: 0, skip: 0, timeMs: 0, recent: [] });
  t.n += 1;
  if (result === 'ok') t.ok += 1;
  if (result === 'skip') t.skip += 1;
  t.timeMs += Math.min(timeMs || 0, 10 * 60 * 1000);
  t.recent = [...t.recent, result === 'ok' ? 1 : 0].slice(-10);
  write(STATS_KEY, stats);
}

export function getSeries() {
  return read(SERIES_KEY, []);
}

export function recordSeries(entry) {
  const list = getSeries();
  list.push(entry);
  write(SERIES_KEY, list.slice(-50));
}

export function getPrefs() {
  return read(PREFS_KEY, { correctionMode: 'each' });
}

export function setPrefs(p) {
  write(PREFS_KEY, { ...getPrefs(), ...p });
}

export function resetAll() {
  for (const k of [STATS_KEY, SERIES_KEY]) {
    delete memory[k];
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}
