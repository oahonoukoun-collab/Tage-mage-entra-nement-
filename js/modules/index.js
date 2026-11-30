// Registre des modules.
// Pour ajouter un module :
//   1. créer js/modules/<id>/index.js qui exporte un objet module
//      { id, title, icon, description, families, types: [{ id, label, family, generate(rng) }],
//        renderCorrection(question), renderMethod?() }
//      (voir js/core/correction.js pour un rendu de correction prêt à l'emploi)
//   2. l'importer et l'ajouter à MODULES ci-dessous
//   3. ajouter ses tests dans tests/<id>.test.js
import { denombrement } from './denombrement/index.js';
import { pourcentages } from './pourcentages/index.js';
import { vitesses } from './vitesses/index.js';
import { probabilites } from './probabilites/index.js';
import { fractions } from './fractions/index.js';
import { equations } from './equations/index.js';
import { moyennes } from './moyennes/index.js';
import { famColor } from '../core/correction.js';

export const MODULES = [denombrement, pourcentages, vitesses, probabilites, fractions, equations, moyennes];

export const COMING_SOON = [];

/**
 * Épreuve mixte : un module « virtuel » qui regroupe tous les types de tous les modules,
 * comme le sous-test Calcul du Tage Mage. Chaque type garde la référence de son module
 * d'origine (origin) : les statistiques et la correction restent rattachées au vrai module.
 */
export const MIXTE = {
  id: 'mixte',
  title: 'Épreuve mixte',
  icon: '🧮',
  description: 'Toutes les notions mélangées, comme le sous-test Calcul du Tage Mage.',
  families: {},
  types: MODULES.flatMap((m) =>
    m.types.map((t) => ({
      id: `${m.id}.${t.id}`,
      label: t.label,
      family: famColor(m.families, t.family),
      generate: t.generate,
      origin: { moduleId: m.id, typeId: t.id },
    })),
  ),
  /** Tire un module au hasard, puis un type de ce module (chaque module a le même poids). */
  pick(rng) {
    const m = rng.pick(MODULES);
    const t = rng.pick(m.types);
    return MIXTE.types.find((x) => x.origin.moduleId === m.id && x.origin.typeId === t.id);
  },
  renderCorrection(q) {
    return getModule(q.moduleId).renderCorrection(q);
  },
  renderMethod() {
    return `
      <h2>Une épreuve, toutes les notions</h2>
      <div class="card">
        <p>Au Tage Mage, le sous-test <b>Calcul</b> mélange toutes les notions : 15 questions en 20 minutes.
        Le premier réflexe est d’identifier le <b>type</b> de question pour appliquer la bonne méthode.</p>
      </div>
      <h2>Les fiches méthode</h2>
      <div class="module-list">${MODULES.map(
        (m) => `<a class="module-card" href="#/m/${m.id}/methode"><span class="module-icon">${m.icon}</span><span><b>${m.title}</b><br><span class="muted">${m.description}</span></span></a>`,
      ).join('')}</div>`;
  },
};

export function getModule(id) {
  if (id === MIXTE.id) return MIXTE;
  return MODULES.find((m) => m.id === id);
}

export function getType(module, typeId) {
  return module.types.find((t) => t.id === typeId);
}
