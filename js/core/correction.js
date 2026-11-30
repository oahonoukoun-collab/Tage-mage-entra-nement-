// Rendu générique des corrections et des fiches méthode pour les modules
// (Pourcentages, Vitesses, Probabilités, Fractions, Équations, Moyennes).
//
// Une famille : { label, formula, when, color } — color ∈ violet, orange, blue, green, pink,
// yellow, cyan, lime, indigo (classes CSS fam-<color>, fam-bg-<color>, fam-border-<color>).
//
// La correction renvoyée par un générateur :
//   { family, recognize, steps: [{ html, family? }], fast?, tip? }

/** Classe de couleur d'une famille (le module Dénombrement utilise directement l'id). */
export function famColor(families, id) {
  return families?.[id]?.color ?? id;
}

export function chip(families, id, text) {
  return `<span class="chip fam-${famColor(families, id)}">${text ?? families[id].label}</span>`;
}

export function makeRenderCorrection(families) {
  return function renderCorrection(q) {
    const c = q.correction;
    const fam = families[c.family];
    const col = famColor(families, c.family);
    const steps = c.steps
      .map(
        (s) =>
          `<li class="step ${s.family ? `fam-border-${famColor(families, s.family)}` : ''}">${s.family ? chip(families, s.family) : ''}<span>${s.html}</span></li>`,
      )
      .join('');
    return `
    <section class="method">
      <h3>Reconnaître la situation</h3>
      <p class="recognize">${c.recognize}</p>
      <div class="formula fam-bg-${col}">
        <div class="formula-name">⇒ ${fam.label}</div>
        <div class="formula-expr">${fam.formula}</div>
      </div>
    </section>
    <section class="steps">
      <h3>Calcul</h3>
      <ol class="step-list">${steps}</ol>
      ${c.fast ? `<p class="fast">⚡ <b>Plus vite :</b> ${c.fast}</p>` : ''}
      ${c.tip ? `<p class="tip">💡 ${c.tip}</p>` : ''}
    </section>`;
  };
}

/** Grille « formules et couleurs » pour la page Méthode. */
export function familyGrid(families) {
  const cards = Object.entries(families)
    .map(
      ([id, f]) => `
      <div class="card fam-border-${famColor(families, id)}">
        ${chip(families, id)}
        <div class="formula-expr">${f.formula}</div>
        <p class="muted">${f.when}</p>
      </div>`,
    )
    .join('');
  return `<div class="fam-grid">${cards}</div>`;
}
