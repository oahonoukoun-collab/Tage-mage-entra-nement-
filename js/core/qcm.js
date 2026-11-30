// Construction générique d'une question QCM à 5 réponses à partir de ce que renvoie
// un générateur de module :
//   { statement, answer, distractors: [{ value, trap }], correction, params }
// Les distracteurs « pièges » sont prioritaires (dans l'ordre donné par le générateur) ;
// s'il en manque, on complète avec des valeurs proches de la bonne réponse.

export const NB_CHOICES = 5;
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function isValidValue(v) {
  return Number.isSafeInteger(v) && v > 0;
}

/** Valeurs « plausibles » autour de la réponse, utilisées en complément. */
export function nearValues(answer) {
  const c = [
    answer * 2,
    answer / 2,
    answer + 1,
    answer - 1,
    answer * 3,
    answer / 3,
    answer + 2,
    answer - 2,
    Math.round(answer * 1.5),
    Math.round(answer * 0.75),
    answer * 4,
    answer + 10,
    answer * 10,
  ];
  return c.filter(isValidValue);
}

export function buildChoices(rng, answer, distractors = []) {
  if (!isValidValue(answer)) throw new Error(`Réponse invalide : ${answer}`);
  const seen = new Set([answer]);
  const wrong = [];
  for (const d of distractors) {
    if (wrong.length >= NB_CHOICES - 1) break;
    if (!isValidValue(d.value) || seen.has(d.value)) continue;
    seen.add(d.value);
    wrong.push({ value: d.value, trap: d.trap || null });
  }
  for (const v of rng.shuffle(nearValues(answer))) {
    if (wrong.length >= NB_CHOICES - 1) break;
    if (seen.has(v)) continue;
    seen.add(v);
    wrong.push({ value: v, trap: null });
  }
  const choices = [{ value: answer, trap: null, correct: true }, ...wrong.map((w) => ({ ...w, correct: false }))];
  // Comme au Tage Mage, les réponses sont rangées par ordre croissant.
  choices.sort((a, b) => a.value - b.value);
  return choices;
}

let counter = 0;

/** Génère une question complète pour un type d'un module. */
export function makeQuestion(module, type, rng) {
  const raw = type.generate(rng);
  const choices = buildChoices(rng, raw.answer, raw.distractors);
  return {
    uid: `${Date.now().toString(36)}-${(counter++).toString(36)}`,
    moduleId: module.id,
    typeId: type.id,
    statement: raw.statement,
    answer: raw.answer,
    choices,
    correctIndex: choices.findIndex((c) => c.correct),
    correction: raw.correction,
    params: raw.params,
    display: raw.display, // formatteur optionnel des valeurs
  };
}
