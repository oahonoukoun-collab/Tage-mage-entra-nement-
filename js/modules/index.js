// Registre des modules.
// Pour ajouter un module (pourcentages, vitesses, probabilités…) :
//   1. créer js/modules/<id>/index.js qui exporte un objet module
//      { id, title, icon, description, families, types: [{ id, label, family, generate(rng) }],
//        renderCorrection(question), renderMethod?() }
//   2. l'importer et l'ajouter à MODULES ci-dessous (et le retirer de COMING_SOON)
//   3. ajouter ses tests dans tests/<id>.test.js
import { denombrement } from './denombrement/index.js';

export const MODULES = [denombrement];

export const COMING_SOON = [
  { title: 'Pourcentages', icon: '％' },
  { title: 'Vitesses, distances, débits', icon: '🚆' },
  { title: 'Probabilités', icon: '🎲' },
  { title: 'Fractions', icon: '½' },
  { title: 'Équations et inéquations', icon: '⚖️' },
  { title: 'Barycentre et moyennes', icon: '⚙️' },
];

export function getModule(id) {
  return MODULES.find((m) => m.id === id);
}

export function getType(module, typeId) {
  return module.types.find((t) => t.id === typeId);
}
