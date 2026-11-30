// Application : routeur par hash + vues. Aucune dépendance, aucun serveur.
import { MODULES, COMING_SOON, MIXTE, getModule, getType } from './modules/index.js';
import { createRng } from './core/rng.js';
import { makeQuestion, formatValue, LETTERS } from './core/qcm.js';
import { fmtTime } from './core/format.js';
import { famColor } from './core/correction.js';
import * as store from './core/storage.js';

const SERIE_SIZE = 15;
const SERIE_DURATION_MS = 20 * 60 * 1000;
const POINTS = { ok: 4, ko: -1, skip: 0 }; // barème Tage Mage : +4 / −1 / 0 → note sur 60

const app = document.getElementById('app');
const rng = createRng();
let cleanup = null; // fonction appelée en quittant une vue (timers…)

// ---------------------------------------------------------------------------
// Routeur
// ---------------------------------------------------------------------------

function parseHash() {
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, query: new URLSearchParams(query || '') };
}

function route() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  const { parts, query } = parseHash();
  window.scrollTo(0, 0);
  if (parts.length === 0) return viewHome();
  if (parts[0] === 'stats') return viewStats();
  if (parts[0] === 'm') {
    const mod = getModule(parts[1]);
    if (!mod) return viewHome();
    if (!parts[2]) return viewModule(mod);
    if (parts[2] === 'methode') return viewMethod(mod);
    if (parts[2] === 'entrainement') return viewPractice(mod, parts[3] || null);
    if (parts[2] === 'serie') return viewSerieIntro(mod, query.get('focus'));
  }
  return viewHome();
}

window.addEventListener('hashchange', route);

function render(html) {
  app.innerHTML = html;
}

function topbar(title, back = '#/') {
  return `<header class="topbar">
    <a class="back" href="${back}" aria-label="Retour">‹</a>
    <h1>${title}</h1>
    <a class="icon-link" href="#/stats" aria-label="Statistiques">📊</a>
  </header>`;
}

// ---------------------------------------------------------------------------
// Accueil
// ---------------------------------------------------------------------------

function viewHome() {
  const mods = MODULES.map(
    (m) => `<a class="module-card" href="#/m/${m.id}">
      <span class="module-icon">${m.icon}</span>
      <span><b>${m.title}</b><br><span class="muted">${m.description}</span></span>
    </a>`,
  ).join('');
  const soon = COMING_SOON.map(
    (m) => `<div class="module-card disabled"><span class="module-icon">${m.icon}</span><span><b>${m.title}</b><br><span class="muted">Bientôt disponible</span></span></div>`,
  ).join('');
  render(`
    <header class="hero">
      <h1>Tage Mage <span class="accent">Entraînement</span></h1>
      <p>Calcul &amp; raisonnement : des exercices générés à l’infini, corrigés pas à pas.</p>
    </header>
    <main class="container">
      <a class="module-card module-card-mixte" href="#/m/${MIXTE.id}">
        <span class="module-icon">${MIXTE.icon}</span>
        <span><b>${MIXTE.title}</b><br><span class="muted">${MIXTE.description}</span></span>
      </a>
      <h2>Modules</h2>
      <div class="module-list">${mods}${soon}</div>
      <a class="btn btn-secondary btn-block" href="#/stats">📊 Mes statistiques et points faibles</a>
    </main>`);
}

// ---------------------------------------------------------------------------
// Page d'un module
// ---------------------------------------------------------------------------

function rateOf(t) {
  return t && t.n ? t.ok / t.n : null;
}

/** Statistiques d'un type (pour l'épreuve mixte : celles du type dans son module d'origine) */
function statOf(mod, t, allStats = store.getStats()) {
  const mid = t.origin?.moduleId ?? mod.id;
  const tid = t.origin?.typeId ?? t.id;
  return allStats[mid]?.[tid];
}

function viewModule(mod) {
  const allStats = store.getStats();
  const types =
    mod.id === MIXTE.id
      ? MODULES.map(
          (m) => `<a class="type-row" href="#/m/${m.id}"><span>${m.icon} ${m.title}</span><span class="muted small">${m.types.length} types</span></a>`,
        ).join('')
      : mod.types
          .map((t) => {
            const r = rateOf(statOf(mod, t, allStats));
            const badge = r === null ? '<span class="rate rate-none">—</span>' : `<span class="rate ${rateClass(r)}">${Math.round(r * 100)} %</span>`;
            return `<a class="type-row fam-border-${famColor(mod.families, t.family)}" href="#/m/${mod.id}/entrainement/${t.id}">
        <span>${t.label}</span>${badge}
      </a>`;
          })
          .join('');
  render(`
    ${topbar(`${mod.icon} ${mod.title}`)}
    <main class="container">
      <a class="btn btn-primary btn-block btn-big" href="#/m/${mod.id}/serie">⏱️ Série chronométrée<br><small>${SERIE_SIZE} questions · 20 minutes</small></a>
      <div class="btn-row">
        <a class="btn btn-secondary" href="#/m/${mod.id}/entrainement">🎯 Entraînement libre</a>
        <a class="btn btn-secondary" href="#/m/${mod.id}/methode">📘 Méthode</a>
      </div>
      <h2>${mod.id === MIXTE.id ? 'Travailler un module en particulier' : 'S’entraîner sur un type'}</h2>
      <div class="type-list">${types}</div>
    </main>`);
}

function viewMethod(mod) {
  render(`${topbar('Méthode', `#/m/${mod.id}`)}<main class="container prose">${mod.renderMethod ? mod.renderMethod() : ''}</main>`);
}

// ---------------------------------------------------------------------------
// Rendu d'une question
// ---------------------------------------------------------------------------

function renderChoices(q, chosen, answered) {
  return q.choices
    .map((c, i) => {
      let cls = 'choice';
      if (answered) {
        if (c.correct) cls += ' correct';
        else if (i === chosen) cls += ' wrong';
        else cls += ' dim';
      }
      return `<button class="${cls}" data-action="answer" data-index="${i}" ${answered ? 'disabled' : ''}>
        <span class="letter">${LETTERS[i]}</span><span class="value">${formatValue(c.value, q.format)}</span>
      </button>`;
    })
    .join('');
}

function feedbackHtml(mod, q, chosen) {
  const good = q.correctIndex;
  const right = `${LETTERS[good]}. ${formatValue(q.choices[good].value, q.format)}`;
  let head;
  if (chosen === null) head = `<div class="feedback skip">Question passée. Bonne réponse : <b>${right}</b></div>`;
  else if (chosen === good) head = `<div class="feedback ok">✅ Bonne réponse !</div>`;
  else {
    const trap = q.choices[chosen].trap;
    head = `<div class="feedback ko">❌ Raté. Bonne réponse : <b>${right}</b>
      ${trap ? `<div class="trap"><b>Le piège :</b> ${trap}</div>` : ''}</div>`;
  }
  return `${head}<div class="correction">${mod.renderCorrection(q)}</div>`;
}

function typeLabel(mod, q) {
  const m = getModule(q.moduleId);
  const t = getType(m, q.typeId);
  return `<span class="chip fam-${famColor(m.families, t.family)}">${mod.id === MIXTE.id ? `${m.icon} ` : ''}${t.label}</span>`;
}

// ---------------------------------------------------------------------------
// Entraînement libre
// ---------------------------------------------------------------------------

function viewPractice(mod, typeId) {
  const type = typeId ? getType(mod, typeId) : null;
  const session = { ok: 0, n: 0 };
  let q, start, answered, chosen;

  const next = () => {
    const t = type || (mod.pick ? mod.pick(rng) : rng.pick(mod.types));
    q = makeQuestion(mod, t, rng);
    start = Date.now();
    answered = false;
    chosen = null;
    draw();
  };

  const draw = () => {
    render(`
      ${topbar(type ? type.label : 'Entraînement libre', `#/m/${mod.id}`)}
      <main class="container">
        <div class="status-bar"><span>${typeLabel(mod, q)}</span><span class="muted">Session : ${session.ok}/${session.n}</span></div>
        <article class="question">${q.statement}</article>
        <div class="choices">${renderChoices(q, chosen, answered)}</div>
        ${answered ? '' : '<button class="btn btn-ghost btn-block" data-action="skip">Je ne sais pas — voir la correction</button>'}
        ${answered ? feedbackHtml(mod, q, chosen) + '<div class="sticky-next"><button class="btn btn-primary btn-block" data-action="next">Question suivante →</button></div>' : ''}
      </main>`);
  };

  const onClick = (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if ((action === 'answer' || action === 'skip') && !answered) {
      answered = true;
      chosen = action === 'answer' ? Number(el.dataset.index) : null;
      const result = chosen === null ? 'skip' : chosen === q.correctIndex ? 'ok' : 'ko';
      session.n += 1;
      if (result === 'ok') session.ok += 1;
      store.recordAnswer(q.moduleId, q.typeId, result, Date.now() - start);
      draw();
      app.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (action === 'next') {
      next();
      window.scrollTo(0, 0);
    }
  };
  app.addEventListener('click', onClick);
  cleanup = () => app.removeEventListener('click', onClick);
  next();
}

// ---------------------------------------------------------------------------
// Série chronométrée
// ---------------------------------------------------------------------------

/** Choisit 15 types : tous différents si possible ; pondérés vers les points faibles si demandé. */
function pickSerieTypes(mod, focusWeak) {
  const allStats = store.getStats();
  if (!focusWeak) {
    if (mod.pick) {
      // épreuve mixte : les modules à tour de rôle, dans un ordre aléatoire
      const order = [];
      while (order.length < SERIE_SIZE) order.push(...rng.shuffle(MODULES));
      return rng.shuffle(
        order.slice(0, SERIE_SIZE).map((m) => {
          const t = rng.pick(m.types);
          return mod.types.find((x) => x.origin.moduleId === m.id && x.origin.typeId === t.id);
        }),
      );
    }
    const out = [];
    while (out.length < SERIE_SIZE) out.push(...rng.shuffle(mod.types));
    return out.slice(0, SERIE_SIZE);
  }
  const weight = (t) => {
    const r = rateOf(statOf(mod, t, allStats));
    return r === null ? 2 : 1 + 6 * (1 - r) ** 2;
  };
  const out = [];
  for (let i = 0; i < SERIE_SIZE; i++) {
    const pool = mod.types.map((t) => ({ t, w: weight(t) / (1 + out.filter((o) => o === t).length) }));
    const total = pool.reduce((s, p) => s + p.w, 0);
    let x = rng.next() * total;
    const hit = pool.find((p) => (x -= p.w) <= 0) || pool[pool.length - 1];
    out.push(hit.t);
  }
  return rng.shuffle(out);
}

function viewSerieIntro(mod, focus) {
  const prefs = store.getPrefs();
  render(`
    ${topbar('Série chronométrée', `#/m/${mod.id}`)}
    <main class="container">
      <div class="card">
        <h2>${SERIE_SIZE} questions · 20 minutes</h2>
        <p>Barème Tage Mage : <b>+4</b> bonne réponse, <b>−1</b> mauvaise, <b>0</b> sans réponse. Note sur 60.</p>
        ${focus === 'weak' ? '<p class="pill">🎯 Série ciblée sur tes points faibles</p>' : ''}
        <fieldset class="radio-group">
          <legend>Correction</legend>
          <label><input type="radio" name="mode" value="each" ${prefs.correctionMode !== 'end' ? 'checked' : ''}> Après chaque question (le chrono continue)</label>
          <label><input type="radio" name="mode" value="end" ${prefs.correctionMode === 'end' ? 'checked' : ''}> À la fin (conditions réelles)</label>
        </fieldset>
      </div>
      <button class="btn btn-primary btn-block btn-big" data-action="start">C’est parti !</button>
    </main>`);
  const onClick = (e) => {
    if (!e.target.closest('[data-action="start"]')) return;
    const mode = app.querySelector('input[name="mode"]:checked')?.value || 'each';
    store.setPrefs({ correctionMode: mode });
    app.removeEventListener('click', onClick);
    runSerie(mod, mode, focus === 'weak');
  };
  app.addEventListener('click', onClick);
  cleanup = () => app.removeEventListener('click', onClick);
}

function runSerie(mod, mode, focusWeak) {
  const questions = pickSerieTypes(mod, focusWeak).map((t) => makeQuestion(mod, t, rng));
  const answers = questions.map(() => ({ chosen: undefined, timeMs: 0 }));
  const deadline = Date.now() + SERIE_DURATION_MS;
  const startedAt = Date.now();
  let idx = 0;
  let qStart = Date.now();
  let showing = false; // correction affichée (mode « each »)
  let finished = false;

  const timeLeft = () => deadline - Date.now();

  const draw = () => {
    const q = questions[idx];
    const a = answers[idx];
    render(`
      <header class="topbar serie-bar">
        <button class="back" data-action="quit" aria-label="Abandonner">✕</button>
        <h1>Question ${idx + 1}/${SERIE_SIZE}</h1>
        <span class="timer" id="timer">${fmtTime(timeLeft())}</span>
      </header>
      <div class="progress"><div style="width:${(idx / SERIE_SIZE) * 100}%"></div></div>
      <main class="container">
        <div class="status-bar"><span>${typeLabel(mod, q)}</span></div>
        <article class="question">${q.statement}</article>
        <div class="choices">${renderChoices(q, a.chosen ?? null, showing)}</div>
        ${showing ? feedbackHtml(mod, q, a.chosen) : '<button class="btn btn-ghost btn-block" data-action="skip">Passer (0 point)</button>'}
        ${showing ? `<div class="sticky-next"><button class="btn btn-primary btn-block" data-action="next">${idx + 1 < SERIE_SIZE ? 'Question suivante →' : 'Voir mon résultat'}</button></div>` : ''}
      </main>`);
  };

  const advance = () => {
    showing = false;
    if (idx + 1 >= SERIE_SIZE) return finish();
    idx += 1;
    qStart = Date.now();
    draw();
    window.scrollTo(0, 0);
  };

  const answer = (chosen) => {
    const q = questions[idx];
    const a = answers[idx];
    if (a.chosen !== undefined) return;
    a.chosen = chosen;
    a.timeMs = Date.now() - qStart;
    const result = chosen === null ? 'skip' : chosen === q.correctIndex ? 'ok' : 'ko';
    store.recordAnswer(q.moduleId, q.typeId, result, a.timeMs);
    if (mode === 'each') {
      showing = true;
      draw();
      app.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else advance();
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    stop();
    let ok = 0, ko = 0, skip = 0;
    questions.forEach((q, i) => {
      const c = answers[i].chosen;
      if (c === undefined || c === null) skip++;
      else if (c === q.correctIndex) ok++;
      else ko++;
    });
    const score = ok * POINTS.ok + ko * POINTS.ko;
    const duration = Math.min(Date.now() - startedAt, SERIE_DURATION_MS);
    store.recordSeries({ moduleId: mod.id, date: new Date().toISOString(), ok, ko, skip, score, durationMs: duration });
    showResult({ ok, ko, skip, score, duration });
  };

  const showResult = ({ ok, ko, skip, score, duration }) => {
    const items = questions
      .map((q, i) => {
        const c = answers[i].chosen;
        const status = c === undefined ? 'nr' : c === null ? 'skip' : c === q.correctIndex ? 'ok' : 'ko';
        const icon = { ok: '✅', ko: '❌', skip: '⏭️', nr: '⌛' }[status];
        return `<details class="recap recap-${status}">
          <summary><span>${icon} Q${i + 1}</span> ${typeLabel(mod, q)}</summary>
          <article class="question">${q.statement}</article>
          <div class="choices">${renderChoices(q, c ?? null, true)}</div>
          ${feedbackHtml(mod, q, c ?? null)}
        </details>`;
      })
      .join('');
    render(`
      ${topbar('Résultat', `#/m/${mod.id}`)}
      <main class="container">
        <div class="card score-card">
          <div class="score">${score}<small>/60</small></div>
          <p>${ok} bonne${ok > 1 ? 's' : ''} · ${ko} fausse${ko > 1 ? 's' : ''} · ${skip} sans réponse · ${fmtTime(duration)}</p>
          <p class="muted">${scoreComment(score)}</p>
        </div>
        <div class="btn-row">
          <a class="btn btn-primary" href="#/m/${mod.id}/serie">Nouvelle série</a>
          <a class="btn btn-secondary" href="#/stats">Points faibles</a>
        </div>
        <h2>Correction détaillée</h2>
        ${items}
      </main>`);
  };

  const tick = () => {
    const el = document.getElementById('timer');
    const left = timeLeft();
    if (el) {
      el.textContent = fmtTime(left);
      el.classList.toggle('urgent', left < 2 * 60 * 1000);
    }
    if (left <= 0) finish();
  };
  const interval = setInterval(tick, 1000);
  const stop = () => clearInterval(interval);

  const onClick = (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || finished) return;
    const action = el.dataset.action;
    if (action === 'answer' && !showing) answer(Number(el.dataset.index));
    else if (action === 'skip' && !showing) answer(null);
    else if (action === 'next') advance();
    else if (action === 'quit' && confirm('Abandonner la série ? Les réponses déjà données restent comptées dans tes statistiques.')) {
      location.hash = `#/m/${mod.id}`;
    }
  };
  app.addEventListener('click', onClick);
  cleanup = () => {
    stop();
    app.removeEventListener('click', onClick);
  };
  draw();
}

function scoreComment(score) {
  if (score >= 48) return 'Excellent — niveau top écoles.';
  if (score >= 36) return 'Très bien ! Continue à travailler la vitesse.';
  if (score >= 24) return 'Correct. Revois les types où tu perds des points.';
  return 'Reprends la méthode des 3 questions, type par type, en entraînement libre.';
}

// ---------------------------------------------------------------------------
// Statistiques
// ---------------------------------------------------------------------------

function rateClass(r) {
  if (r >= 0.75) return 'rate-good';
  if (r >= 0.5) return 'rate-mid';
  return 'rate-bad';
}

function viewStats() {
  const stats = store.getStats();
  const series = store.getSeries();
  const blocks = MODULES.map((mod) => {
    const s = stats[mod.id] || {};
    const rows = mod.types.map((t) => ({ t, d: s[t.id] }));
    const done = rows.filter((r) => r.d && r.d.n > 0);
    const total = done.reduce((a, r) => a + r.d.n, 0);
    const ok = done.reduce((a, r) => a + r.d.ok, 0);
    const weak = done
      .filter((r) => r.d.n >= 3 && rateOf(r.d) < 0.7)
      .sort((a, b) => rateOf(a.d) - rateOf(b.d))
      .slice(0, 3);
    const untried = rows.filter((r) => !r.d || !r.d.n);
    const sorted = done.sort((a, b) => rateOf(a.d) - rateOf(b.d));
    const table = sorted
      .map(({ t, d }) => {
        const r = rateOf(d);
        const recent = d.recent?.length ? d.recent.reduce((x, y) => x + y, 0) / d.recent.length : r;
        return `<a class="stat-row fam-border-${famColor(mod.families, t.family)}" href="#/m/${mod.id}/entrainement/${t.id}">
          <div class="stat-head"><span>${t.label}</span><span class="rate ${rateClass(r)}">${Math.round(r * 100)} %</span></div>
          <div class="bar"><div class="${rateClass(r)}" style="width:${Math.max(3, r * 100)}%"></div></div>
          <div class="muted small">${d.ok}/${d.n} juste${d.ok > 1 ? 's' : ''} · ${fmtTime(d.timeMs / d.n)} en moyenne · 10 dernières : ${Math.round(recent * 100)} %</div>
        </a>`;
      })
      .join('');
    const weakHtml = weak.length
      ? weak
          .map(
            ({ t, d }) => `<a class="weak-item" href="#/m/${mod.id}/entrainement/${t.id}">
              <span>⚠️ ${t.label}</span><span class="rate rate-bad">${Math.round(rateOf(d) * 100)} %</span></a>`,
          )
          .join('') + `<a class="btn btn-primary btn-block" href="#/m/${mod.id}/serie?focus=weak">🎯 Série ciblée sur mes points faibles</a>`
      : `<p class="muted">${total < 10 ? 'Réponds à quelques questions de chaque type pour faire apparaître tes points faibles (3 réponses minimum par type).' : 'Aucun point faible marqué (sous 70 %) — bravo !'}</p>`;
    const modSeries = series.filter((x) => x.moduleId === mod.id).slice(-8).reverse();
    const seriesHtml = modSeries.length
      ? `<ul class="series-list">${modSeries
          .map((x) => `<li><span>${new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><b>${x.score}/60</b><span class="muted small">${x.ok}✓ ${x.ko}✗ ${x.skip}–</span></li>`)
          .join('')}</ul>`
      : '<p class="muted">Aucune série terminée.</p>';
    if (!total && !modSeries.length) {
      return `<a class="type-row stat-empty" href="#/m/${mod.id}"><span>${mod.icon} ${mod.title}</span><span class="muted small">pas encore commencé</span></a>`;
    }
    return `
      <section>
        <h2>${mod.icon} ${mod.title}</h2>
        <div class="kpis">
          <div class="kpi"><b>${total}</b><span>réponses</span></div>
          <div class="kpi"><b>${total ? Math.round((ok / total) * 100) + ' %' : '—'}</b><span>de réussite</span></div>
          <div class="kpi"><b>${modSeries.length ? Math.max(...modSeries.map((x) => x.score)) : '—'}</b><span>meilleure série</span></div>
        </div>
        <h3>Points faibles</h3>
        <div class="card">${weakHtml}</div>
        <h3>Par type (du plus faible au plus fort)</h3>
        ${table || '<p class="muted">Pas encore de données.</p>'}
        ${untried.length ? `<h3>Pas encore travaillés</h3><div class="type-list">${untried.map(({ t }) => `<a class="type-row fam-border-${famColor(mod.families, t.family)}" href="#/m/${mod.id}/entrainement/${t.id}"><span>${t.label}</span><span class="rate rate-none">—</span></a>`).join('')}</div>` : ''}
        <h3>Dernières séries</h3>
        ${seriesHtml}
      </section>`;
  }).join('');
  const mixSeries = series.filter((x) => x.moduleId === MIXTE.id).slice(-8).reverse();
  const mixHtml = mixSeries.length
    ? `<section>
        <h2>${MIXTE.icon} ${MIXTE.title}</h2>
        <div class="kpis">
          <div class="kpi"><b>${mixSeries.length}</b><span>séries récentes</span></div>
          <div class="kpi"><b>${Math.max(...mixSeries.map((x) => x.score))}</b><span>meilleure série</span></div>
          <div class="kpi"><b>${Math.round(mixSeries.reduce((t, x) => t + x.score, 0) / mixSeries.length)}</b><span>score moyen</span></div>
        </div>
        <ul class="series-list">${mixSeries
          .map((x) => `<li><span>${new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><b>${x.score}/60</b><span class="muted small">${x.ok}✓ ${x.ko}✗ ${x.skip}–</span></li>`)
          .join('')}</ul>
      </section>`
    : '';
  render(`
    ${topbar('Statistiques')}
    <main class="container">
      ${mixHtml}
      ${blocks}
      <button class="btn btn-ghost btn-block danger" data-action="reset">Réinitialiser mes statistiques</button>
    </main>`);
  const onClick = (e) => {
    if (e.target.closest('[data-action="reset"]') && confirm('Effacer toutes tes statistiques ?')) {
      store.resetAll();
      route();
    }
  };
  app.addEventListener('click', onClick);
  cleanup = () => app.removeEventListener('click', onClick);
}

route();
