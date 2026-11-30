// Générateurs d'exercices de dénombrement.
// Chaque générateur renvoie :
//   statement   : énoncé (HTML)
//   answer      : bonne réponse (entier)
//   distractors : [{ value, trap }] — mauvaises réponses construites sur les pièges classiques,
//                 par ordre de priorité
//   params      : paramètres bruts (utilisés par les tests pour recompter par force brute)
//   correction  : { method, family, steps, tip }
//
// method = les 3 questions de la méthode :
//   repetition : un élément peut-il revenir ?
//   ordre      : l'ordre compte-t-il ?
//   tous       : place-t-on tout le monde ?
// Chaque entrée vaut { v: true | false | null, why }.

import { fact, pow, A, C, multinomial } from '../../core/math.js';
import { fmt } from '../../core/format.js';

// ---------------------------------------------------------------------------
// Petits utilitaires d'écriture
// ---------------------------------------------------------------------------

const yes = (why) => ({ v: true, why });
const no = (why) => ({ v: false, why });
const na = (why = 'Inutile : dès qu’un élément peut revenir, c’est une puissance.') => ({ v: null, why });

const pw = (n, k) => `${n}<sup>${k}</sup>`;
const fa = (n) => `${n}!`;
const Ar = (n, k) => `A(${n}, ${k})`;
const Co = (n, k) => `C(${n}, ${k})`;
const N = fmt;
const step = (html, family) => ({ html, family });

/** n × (n−1) × … (k facteurs) écrit en clair */
function prodDesc(n, k) {
  const f = [];
  for (let i = 0; i < k; i++) f.push(n - i);
  return f.join(' × ');
}

const NAMES = [
  'Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo', 'Inès', 'Jules',
  'Karim', 'Léa', 'Malik', 'Nora', 'Oscar', 'Paul', 'Rania', 'Sami', 'Théo', 'Yasmine',
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const T = {
  inverse: 'Base et exposant inversés (k<sup>n</sup> au lieu de n<sup>k</sup>).',
  arrangementAuLieuPuissance: 'Arrangement : tu as interdit les répétitions alors qu’un élément peut revenir.',
  combiAuLieuPuissance: 'Combinaison : ni répétition ni ordre — or ici les deux sont permis.',
  produitNk: 'Multiplication n × k au lieu de la puissance n<sup>k</sup>.',
  oubliK: 'Oubli de diviser par k! : l’ordre ne compte pas, chaque groupe a été compté k! fois.',
  arrangementAuLieuCombi: 'Arrangement au lieu de combinaison : tu as compté l’ordre alors qu’il ne compte pas.',
  combiAuLieuArrangement: 'Combinaison au lieu d’arrangement : tu as oublié que l’ordre compte.',
  puissanceAuLieuArrangement: 'Puissance : tu as autorisé les répétitions alors qu’un élément ne peut servir qu’une fois.',
  factorielleTotale: 'Factorielle : on ne place pas tout le monde, seulement k éléments.',
};

// ---------------------------------------------------------------------------
// PUISSANCE n^k
// ---------------------------------------------------------------------------

const puissanceCode = {
  id: 'puissance-code',
  label: 'Codes, mots de passe, tirages avec remise',
  family: 'puissance',
  generate(r) {
    const variant = r.pick(['digicode', 'lettres', 'cadenas', 'tirage', 'plaque']);

    if (variant === 'plaque') {
      const L = r.int(1, 2);
      const D = r.int(2, 3);
      const answer = pow(26, L) * pow(10, D);
      return {
        statement: `Un identifiant est formé de <b>${L} lettre${L > 1 ? 's' : ''}</b> (parmi les 26 de l’alphabet) suivie${L > 1 ? 's' : ''} de <b>${D} chiffres</b>. Lettres et chiffres peuvent se répéter.<br>Combien d’identifiants différents peut-on créer ?`,
        answer,
        params: { alphabets: [...Array(L).fill(26), ...Array(D).fill(10)] },
        distractors: [
          { value: pow(26, L) + pow(10, D), trap: 'Addition au lieu de multiplication : on choisit les lettres ET les chiffres, donc on multiplie.' },
          { value: A(26, L) * A(10, D), trap: T.arrangementAuLieuPuissance },
          { value: pow(10, L) * pow(26, D), trap: 'Exposants intervertis entre lettres et chiffres.' },
          { value: pow(36, L + D), trap: 'Toutes les positions acceptent 36 symboles : or les lettres et les chiffres ont des places imposées.' },
          { value: 26 * L * 10 * D, trap: T.produitNk },
        ],
        correction: {
          family: 'puissance',
          method: {
            repetition: yes('Une même lettre ou un même chiffre peut être réutilisé.'),
            ordre: yes('AB12 et BA21 sont deux identifiants différents.'),
            tous: na(),
          },
          steps: [
            step(`Lettres : ${L} position${L > 1 ? 's' : ''} à 26 choix → ${pw(26, L)} = ${N(pow(26, L))}.`, 'puissance'),
            step(`Chiffres : ${D} positions à 10 choix → ${pw(10, D)} = ${N(pow(10, D))}.`, 'puissance'),
            step(`Lettres <b>ET</b> chiffres → on multiplie : ${N(pow(26, L))} × ${N(pow(10, D))} = <b>${N(answer)}</b>.`),
          ],
          tip: '« ET » → on multiplie ; « OU » → on additionne.',
        },
      };
    }

    let n, k, statement, repWhy, ordreWhy, unit;
    if (variant === 'digicode') {
      n = 10;
      k = r.int(3, 5);
      unit = 'chiffres';
      statement = `Un digicode est composé de <b>${k} chiffres</b> (de 0 à 9). Un même chiffre peut apparaître plusieurs fois.<br>Combien de codes différents existe-t-il ?`;
      repWhy = 'Un chiffre peut être réutilisé : 1-1-7-7 est un code valable.';
      ordreWhy = '1-2-3 et 3-2-1 ne sont pas le même code.';
    } else if (variant === 'lettres') {
      do {
        n = r.int(4, 8);
        k = r.int(2, 5);
      } while (n === k);
      unit = 'lettres';
      statement = `Un clavier ne comporte que les <b>${n} lettres de A à ${LETTERS[n - 1]}</b>. Un mot de passe est formé de <b>${k} lettres</b>, répétitions autorisées.<br>Combien de mots de passe différents peut-on former ?`;
      repWhy = `Répétitions autorisées : « ${'A'.repeat(k)} » est valable.`;
      ordreWhy = '« AB… » et « BA… » sont deux mots de passe différents.';
    } else if (variant === 'cadenas') {
      do {
        n = r.int(4, 9);
        k = r.int(3, 5);
      } while (n === k || pow(n, k) > 500000);
      unit = 'symboles';
      statement = `Un cadenas possède <b>${k} molettes</b>. Chaque molette porte les <b>${n} mêmes symboles</b>.<br>Combien de combinaisons d’ouverture différentes sont possibles ?`;
      repWhy = 'Deux molettes peuvent afficher le même symbole.';
      ordreWhy = 'Chaque molette a sa place : changer l’ordre change la combinaison (le mot « combinaison » de l’énoncé est un faux ami !).';
    } else {
      do {
        n = r.int(5, 12);
        k = r.int(2, 4);
      } while (n === k);
      unit = 'boules';
      statement = `Une urne contient <b>${n} boules</b> numérotées de 1 à ${n}. On tire <b>successivement ${k} boules, avec remise</b>, et on note la liste des numéros dans l’ordre du tirage.<br>Combien de résultats différents peut-on obtenir ?`;
      repWhy = 'Avec remise : la même boule peut sortir plusieurs fois.';
      ordreWhy = 'Tirage successif, liste notée dans l’ordre : (1, 2) ≠ (2, 1).';
    }
    const answer = pow(n, k);
    return {
      statement,
      answer,
      params: { alphabets: Array(k).fill(n) },
      distractors: [
        { value: pow(k, n), trap: T.inverse },
        { value: A(n, k), trap: T.arrangementAuLieuPuissance },
        { value: C(n, k), trap: T.combiAuLieuPuissance },
        { value: n * k, trap: T.produitNk },
      ],
      correction: {
        family: 'puissance',
        method: { repetition: yes(repWhy), ordre: yes(ordreWhy), tous: na() },
        steps: [
          step(`${k} positions, et pour chacune ${n} ${unit} possibles, indépendamment des autres.`, 'puissance'),
          step(`${Array(k).fill(n).join(' × ')} = ${pw(n, k)} = <b>${N(answer)}</b>.`, 'puissance'),
        ],
        tip: 'Le nombre de choix est la base, le nombre de positions est l’exposant.',
      },
    };
  },
};

const puissanceQcm = {
  id: 'puissance-qcm',
  label: 'QCM et questionnaires',
  family: 'puissance',
  generate(r) {
    const variant = r.pick(['standard', 'blanc', 'sondage']);
    let n, k, base, statement, extra = [];
    if (variant === 'standard') {
      do {
        n = r.int(3, 5);
        k = r.int(4, 8);
      } while (n === k || pow(n, k) > 400000);
      base = n;
      statement = `Un QCM comporte <b>${k} questions</b>. Pour chacune, <b>${n} réponses</b> sont proposées et le candidat en coche exactement une.<br>Combien de grilles de réponses différentes peut-il remplir ?`;
      extra = [{ value: pow(n + 1, k), trap: 'Tu as ajouté l’option « sans réponse », qui n’existe pas ici.' }];
    } else if (variant === 'blanc') {
      do {
        n = r.int(2, 4);
        k = r.int(3, 6);
      } while (n + 1 === k);
      base = n + 1;
      statement = `Un QCM comporte <b>${k} questions</b>, chacune avec <b>${n} réponses</b> proposées. Pour chaque question, le candidat coche une seule réponse <b>ou laisse la question sans réponse</b>.<br>Combien de grilles différentes peut-il rendre ?`;
      extra = [{ value: pow(n, k), trap: 'Oubli de l’option « sans réponse » : il y a ' + (n + 1) + ' possibilités par question.' }];
    } else {
      n = 3;
      do k = r.int(4, 9); while (k === 3);
      base = 3;
      statement = `Un sondage comporte <b>${k} questions</b>. À chacune, on répond par « oui », « non » ou « sans avis ».<br>Combien de façons différentes y a-t-il de remplir le sondage ?`;
      extra = [{ value: pow(2, k), trap: 'Oubli de la réponse « sans avis » : 3 possibilités par question, pas 2.' }];
    }
    const answer = pow(base, k);
    return {
      statement,
      answer,
      params: { alphabets: Array(k).fill(base) },
      distractors: [
        { value: pow(k, base), trap: T.inverse },
        ...extra,
        { value: base * k, trap: T.produitNk },
        { value: C(base + k - 1, k), trap: 'Formule des répartitions d’objets identiques : or les questions sont distinctes.' },
        { value: A(k, base), trap: 'Arrangement : les réponses peuvent se répéter d’une question à l’autre.' },
      ],
      correction: {
        family: 'puissance',
        method: {
          repetition: yes('La même réponse (par ex. « A ») peut être cochée à plusieurs questions.'),
          ordre: yes('La question 1 n’est pas la question 2 : (A, B) ≠ (B, A).'),
          tous: na(),
        },
        steps: [
          step(`Chaque question offre ${base} possibilités${variant === 'blanc' ? ` (${n} réponses + « sans réponse »)` : ''}.`, 'puissance'),
          step(`${k} questions indépendantes → ${pw(base, k)} = <b>${N(answer)}</b>.`, 'puissance'),
        ],
        tip: 'Base = nombre de possibilités par question ; exposant = nombre de questions.',
      },
    };
  },
};

const REPARTITIONS = [
  { obj: 'lettres (toutes différentes)', objS: 'lettre', box: 'boîtes aux lettres', boxS: 'boîte', verb: 'On poste', end: 'Une boîte peut recevoir plusieurs lettres, ou aucune.' },
  { obj: 'élèves', objS: 'élève', box: 'clubs', boxS: 'club', verb: 'Chacun de', end: 'Plusieurs élèves peuvent choisir le même club.' },
  { obj: 'touristes', objS: 'touriste', box: 'hôtels', boxS: 'hôtel', verb: 'Chacun de', end: 'Un hôtel peut accueillir plusieurs touristes.' },
  { obj: 'clients', objS: 'client', box: 'caisses', boxS: 'caisse', verb: 'Chacun de', end: 'Plusieurs clients peuvent passer à la même caisse.' },
];

const puissanceRepartition = {
  id: 'puissance-repartition',
  label: 'Répartitions (boîtes, clubs, hôtels)',
  family: 'puissance',
  generate(r) {
    let n, k;
    do {
      n = r.int(2, 6);
      k = r.int(2, 7);
    } while (n === k || pow(n, k) === pow(k, n) || pow(n, k) > 300000);
    const s = r.pick(REPARTITIONS);
    const statement =
      s.verb === 'On poste'
        ? `On poste <b>${k} lettres</b> (toutes différentes) dans <b>${n} boîtes aux lettres</b>. ${s.end}<br>De combien de façons peut-on répartir les lettres ?`
        : `<b>${k} ${s.obj}</b> choisissent chacun un ${s.boxS} parmi <b>${n} ${s.box}</b>. ${s.end}<br>Combien de répartitions différentes sont possibles ?`;
    const answer = pow(n, k);
    return {
      statement,
      answer,
      params: { alphabets: Array(k).fill(n) },
      distractors: [
        { value: pow(k, n), trap: `Base et exposant inversés : ce sont les ${k} ${s.objS}s qui choisissent chacun parmi ${n} ${s.boxS}s → ${n}<sup>${k}</sup>.` },
        { value: A(n, k), trap: T.arrangementAuLieuPuissance },
        { value: C(n + k - 1, k), trap: `Formule des objets identiques : ici chaque ${s.objS} est différent.` },
        { value: n * k, trap: T.produitNk },
      ],
      correction: {
        family: 'puissance',
        method: {
          repetition: yes(`Un même ${s.boxS} peut être choisi plusieurs fois : c’est le ${s.boxS} qui « revient ».`),
          ordre: yes(`Les ${s.objS}s sont distincts : (${s.objS} 1 → ${s.boxS} A, ${s.objS} 2 → ${s.boxS} B) ≠ l’inverse.`),
          tous: na(),
        },
        steps: [
          step(`Qui choisit ? Chaque ${s.objS} choisit son ${s.boxS} : ${k} choix successifs.`),
          step(`Chaque ${s.objS} a ${n} possibilités → ${pw(n, k)} = <b>${N(answer)}</b>.`, 'puissance'),
        ],
        tip: `Piège n°1 : écrire ${k}<sup>${n}</sup>. Demande-toi « qui choisit parmi quoi ? » : celui qui choisit donne l’exposant.`,
      },
    };
  },
};

const puissanceParties = {
  id: 'puissance-parties',
  label: 'Sous-ensembles et interrupteurs (2ⁿ)',
  family: 'puissance',
  generate(r) {
    const variant = r.pick(['ensemble', 'pizza', 'interrupteurs']);
    const n = r.int(4, 12);
    let statement, nonEmpty = false, why;
    if (variant === 'ensemble') {
      statement = `Un ensemble contient <b>${n} éléments</b>. Combien possède-t-il de sous-ensembles (en comptant l’ensemble vide et l’ensemble lui-même) ?`;
      why = 'chaque élément est dans le sous-ensemble ou non';
    } else if (variant === 'pizza') {
      nonEmpty = true;
      statement = `Une pizzeria propose <b>${n} garnitures</b>. Chaque client compose sa pizza en choisissant les garnitures qu’il veut, mais <b>au moins une</b>.<br>Combien de pizzas différentes peut-on composer ?`;
      why = 'chaque garniture est prise ou non';
    } else {
      statement = `Un tableau électrique comporte <b>${n} interrupteurs</b>, chacun en position « marche » ou « arrêt ».<br>Combien de configurations différentes existe-t-il ?`;
      why = 'chaque interrupteur est sur marche ou sur arrêt';
    }
    const total = pow(2, n);
    const answer = nonEmpty ? total - 1 : total;
    return {
      statement,
      answer,
      params: { n, nonEmpty },
      distractors: [
        { value: pow(n, 2), trap: T.inverse + ` (${n}² au lieu de 2<sup>${n}</sup>)` },
        nonEmpty
          ? { value: total, trap: 'Oubli de retirer la pizza sans aucune garniture.' }
          : { value: total - 1, trap: 'Tu as retiré l’ensemble vide alors qu’il compte.' },
        { value: 2 * n, trap: 'Addition (2 × n) au lieu de la puissance 2<sup>n</sup>.' },
        { value: fact(n), trap: 'Factorielle : on n’ordonne rien ici.' },
        { value: C(n, 2), trap: 'Tu n’as compté que les sous-ensembles à 2 éléments.' },
      ],
      correction: {
        family: 'puissance',
        method: {
          repetition: yes('Le même choix (« oui » / « non ») se répète pour chaque élément.'),
          ordre: yes('On décide élément par élément : chaque élément est une « position » différente.'),
          tous: na(),
        },
        steps: [
          step(`Pour chacun des ${n} éléments, 2 possibilités : ${why}.`, 'puissance'),
          step(`2 × 2 × … (${n} fois) = ${pw(2, n)} = ${N(total)}.`, 'puissance'),
          ...(nonEmpty ? [step(`On retire le cas « aucune garniture » : ${N(total)} − 1 = <b>${N(answer)}</b>.`, 'special')] : [step(`Résultat : <b>${N(answer)}</b>.`)]),
        ],
        tip: 'Retiens : un ensemble à n éléments a 2<sup>n</sup> sous-ensembles (la somme des C(n, k) pour k de 0 à n).',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// FACTORIELLE n!
// ---------------------------------------------------------------------------

const RANGEMENTS = [
  (n) => `De combien de façons peut-on ranger <b>${n} livres différents</b> côte à côte sur une étagère ?`,
  (n) => `<b>${n} personnes</b> font la queue devant un guichet. Combien d’ordres de passage différents sont possibles ?`,
  (n) => `Un jury doit faire passer <b>${n} candidats</b> à l’oral, l’un après l’autre. Combien d’ordres de passage peut-il établir ?`,
  (n) => `Une course réunit <b>${n} coureurs</b> et on établit le classement complet (pas d’ex æquo). Combien de classements sont possibles ?`,
  (n) => `On veut garer <b>${n} voitures différentes</b> sur <b>${n} places</b> alignées. Combien de dispositions possibles ?`,
];

const factorielleRangement = {
  id: 'factorielle-rangement',
  label: 'Ranger, ordonner tout le monde',
  family: 'factorielle',
  generate(r) {
    if (r.chance(0.25)) {
      // Deux catégories regroupées
      const a = r.int(2, 4);
      const b = r.int(2, 4);
      const answer = 2 * fact(a) * fact(b);
      return {
        statement: `On range sur une étagère <b>${a} romans</b> et <b>${b} bandes dessinées</b>, tous différents, de sorte que <b>les romans soient tous côte à côte</b> et <b>les BD toutes côte à côte</b>.<br>Combien de rangements sont possibles ?`,
        answer,
        params: { kind: 'groupes', a, b },
        distractors: [
          { value: fact(a) * fact(b), trap: 'Oubli du × 2 : le bloc « romans » peut être à gauche ou à droite du bloc « BD ».' },
          { value: fact(a + b), trap: 'Factorielle sans contrainte : les catégories ne sont plus regroupées.' },
          { value: fact(a) + fact(b), trap: 'Addition au lieu de multiplication : on range les romans ET les BD.' },
          { value: C(a + b, a), trap: 'Anagramme : ici les livres sont tous différents, pas interchangeables.' },
        ],
        correction: {
          family: 'factorielle',
          method: {
            repetition: no('Un livre n’occupe qu’une seule place.'),
            ordre: yes('Changer deux livres de place change le rangement.'),
            tous: yes('Tous les livres sont rangés.'),
          },
          steps: [
            step(`Ordre des 2 blocs (romans | BD ou BD | romans) : ${fa(2)} = 2.`, 'factorielle'),
            step(`À l’intérieur du bloc romans : ${fa(a)} = ${fact(a)} ; bloc BD : ${fa(b)} = ${fact(b)}.`, 'factorielle'),
            step(`Total : 2 × ${fact(a)} × ${fact(b)} = <b>${N(answer)}</b>.`),
          ],
          tip: 'Technique du « bloc » : on colle ce qui doit rester ensemble, on range les blocs, puis l’intérieur de chaque bloc.',
        },
      };
    }
    const n = r.int(4, 9);
    const answer = fact(n);
    return {
      statement: r.pick(RANGEMENTS)(n),
      answer,
      params: { kind: 'simple', n },
      distractors: [
        { value: pow(n, n), trap: 'Puissance : tu as autorisé un même élément à occuper plusieurs places.' },
        { value: fact(n - 1), trap: 'Formule de la table ronde (n−1)! : ici il y a un premier et un dernier.' },
        { value: n * n, trap: 'n × n : ce n’est ni une puissance ni une factorielle.' },
        { value: A(n, 2), trap: 'Tu n’as placé que les 2 premiers.' },
        { value: pow(2, n), trap: '2<sup>n</sup> compte des sous-ensembles, pas des ordres.' },
      ],
      correction: {
        family: 'factorielle',
        method: {
          repetition: no('Un même élément ne peut pas être à deux places.'),
          ordre: yes('Échanger deux éléments donne un ordre différent.'),
          tous: yes(`Les ${n} éléments sont tous placés.`),
        },
        steps: [
          step(`1<sup>re</sup> place : ${n} choix, 2<sup>e</sup> : ${n - 1}, … dernière : 1.`, 'factorielle'),
          step(`${prodDesc(n, n)} = ${fa(n)} = <b>${N(answer)}</b>.`, 'factorielle'),
        ],
        tip: 'À connaître par cœur : 5! = 120, 6! = 720, 7! = 5 040, 8! = 40 320, 9! = 362 880.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// ARRANGEMENT A(n, k)
// ---------------------------------------------------------------------------

function arrangementDistractors(n, k) {
  return [
    { value: C(n, k), trap: T.combiAuLieuArrangement },
    { value: pow(n, k), trap: T.puissanceAuLieuArrangement },
    { value: fact(n), trap: T.factorielleTotale },
    { value: pow(k, n), trap: T.inverse },
    { value: n * k, trap: T.produitNk },
    { value: A(n, k - 1), trap: 'Un facteur en moins dans le produit.' },
  ];
}

const arrangementPodium = {
  id: 'arrangement-podium',
  label: 'Podium, tiercé dans l’ordre, tirage sans remise',
  family: 'arrangement',
  generate(r) {
    const variant = r.pick(['podium', 'tierce', 'quinte', 'tirage']);
    let n, k, statement, ordreWhy, repWhy, tousWhy;
    if (variant === 'podium') {
      n = r.int(6, 20);
      k = 3;
      statement = `<b>${n} athlètes</b> disputent une finale. Combien de podiums différents (or, argent, bronze) sont possibles ?`;
      repWhy = 'Un athlète ne peut pas occuper deux marches.';
      ordreWhy = 'Or, argent et bronze sont des places différentes.';
      tousWhy = `Seulement 3 athlètes sur ${n} montent sur le podium.`;
    } else if (variant === 'tierce') {
      n = r.int(8, 20);
      k = 3;
      statement = `Une course hippique compte <b>${n} chevaux</b>. Un parieur joue le <b>tiercé dans l’ordre</b> (les 3 premiers, dans l’ordre exact d’arrivée).<br>Combien de tiercés dans l’ordre différents peut-il jouer ?`;
      repWhy = 'Un cheval ne peut pas arriver à deux places.';
      ordreWhy = '« Dans l’ordre » : 1er-2e-3e est différent de 2e-1er-3e.';
      tousWhy = `On ne classe que 3 chevaux sur ${n}.`;
    } else if (variant === 'quinte') {
      n = r.int(8, 12);
      k = 5;
      statement = `Au quinté, <b>${n} chevaux</b> sont au départ. Combien y a-t-il de quintés <b>dans l’ordre</b> possibles (les 5 premiers, dans l’ordre exact) ?`;
      repWhy = 'Un cheval n’occupe qu’une place à l’arrivée.';
      ordreWhy = 'Dans l’ordre exact : les places sont différentes.';
      tousWhy = `On ne classe que 5 chevaux sur ${n}.`;
    } else {
      n = r.int(6, 15);
      k = r.int(2, 4);
      statement = `Une urne contient <b>${n} boules</b> numérotées. On tire <b>successivement et sans remise ${k} boules</b> et on note les numéros dans l’ordre de sortie.<br>Combien de résultats différents sont possibles ?`;
      repWhy = 'Sans remise : une boule sortie ne peut pas ressortir.';
      ordreWhy = 'Successivement, dans l’ordre de sortie : (3, 7) ≠ (7, 3).';
      tousWhy = `On ne tire que ${k} boules sur ${n}.`;
    }
    const answer = A(n, k);
    return {
      statement,
      answer,
      params: { n, k },
      distractors: arrangementDistractors(n, k),
      correction: {
        family: 'arrangement',
        method: { repetition: no(repWhy), ordre: yes(ordreWhy), tous: no(tousWhy) },
        steps: [
          step(`1<sup>re</sup> place : ${n} choix, puis ${n - 1}${k > 2 ? `, puis ${n - 2}` : ''}${k > 3 ? '…' : ''} (${k} places à remplir).`, 'arrangement'),
          step(`${Ar(n, k)} = ${prodDesc(n, k)} = <b>${N(answer)}</b>.`, 'arrangement'),
        ],
        tip: `A(n, k) = produit de k nombres décroissants à partir de n. Pas besoin d’écrire n!/(n−k)!.`,
      },
    };
  },
};

const POSTES = ['président', 'vice-président', 'trésorier', 'secrétaire'];

const arrangementPostes = {
  id: 'arrangement-postes',
  label: 'Postes distincts, chaises, drapeaux',
  family: 'arrangement',
  generate(r) {
    const variant = r.pick(['bureau', 'chaises', 'drapeau', 'planning']);
    let n, k, statement, repWhy, ordreWhy, tousWhy;
    if (variant === 'bureau') {
      n = r.int(8, 25);
      k = r.int(2, 4);
      const postes = POSTES.slice(0, k);
      statement = `Une association compte <b>${n} membres</b>. Elle doit élire un ${postes.slice(0, -1).join(', un ')} et un ${postes[k - 1]}, ces postes étant <b>occupés par des personnes différentes</b>.<br>Combien de bureaux différents peut-on former ?`;
      repWhy = 'Une personne ne cumule pas deux postes.';
      ordreWhy = `Les postes sont différents : ${NAMES[0]} président et ${NAMES[1]} trésorier ≠ l’inverse.`;
      tousWhy = `Seulement ${k} membres sur ${n} reçoivent un poste.`;
    } else if (variant === 'chaises') {
      k = r.int(3, 4);
      n = r.int(k + 2, 10);
      statement = `<b>${k} personnes</b> entrent dans une salle où <b>${n} chaises</b> sont alignées. Chacune s’assoit sur une chaise différente.<br>Combien de dispositions différentes sont possibles ?`;
      repWhy = 'Une chaise ne reçoit qu’une personne.';
      ordreWhy = 'Les chaises sont des places distinctes : échanger deux personnes change la disposition.';
      tousWhy = `Il reste ${n - k} chaises vides : on ne remplit que ${k} places sur ${n}.`;
    } else if (variant === 'drapeau') {
      n = r.int(5, 10);
      k = 3;
      statement = `On veut créer un drapeau à <b>3 bandes verticales</b> de couleurs <b>toutes différentes</b>, en choisissant parmi <b>${n} couleurs</b>.<br>Combien de drapeaux différents peut-on créer ?`;
      repWhy = 'Les 3 couleurs doivent être différentes.';
      ordreWhy = 'Bleu-blanc-rouge n’est pas rouge-blanc-bleu.';
      tousWhy = `On n’utilise que 3 couleurs sur ${n}.`;
    } else {
      n = r.int(6, 12);
      k = r.int(3, 5);
      statement = `Un cinéma doit programmer <b>${k} films différents</b> sur ${k} soirées (un film par soir), en les choisissant parmi <b>${n} films</b>.<br>Combien de programmations différentes sont possibles ?`;
      repWhy = 'Un même film n’est pas programmé deux fois.';
      ordreWhy = 'Lundi film X / mardi film Y ≠ lundi film Y / mardi film X.';
      tousWhy = `Seulement ${k} films sur ${n} sont programmés.`;
    }
    const answer = A(n, k);
    return {
      statement,
      answer,
      params: { n, k },
      distractors: arrangementDistractors(n, k),
      correction: {
        family: 'arrangement',
        method: { repetition: no(repWhy), ordre: yes(ordreWhy), tous: no(tousWhy) },
        steps: [
          step(`On remplit ${k} places distinctes : ${n} choix, puis ${n - 1}, etc.`, 'arrangement'),
          step(`${Ar(n, k)} = ${prodDesc(n, k)} = <b>${N(answer)}</b>.`, 'arrangement'),
        ],
        tip: 'Des rôles différents (président ≠ trésorier) = l’ordre compte → arrangement.',
      },
    };
  },
};

const arrangementChiffres = {
  id: 'arrangement-chiffres',
  label: 'Nombres à chiffres distincts',
  family: 'arrangement',
  generate(r) {
    const variant = r.pick(['nombre', 'nombre', 'code', 'restreint']);
    if (variant === 'nombre') {
      const k = r.int(2, 5);
      const answer = 9 * A(9, k - 1);
      return {
        statement: `Combien existe-t-il de <b>nombres de ${k} chiffres</b> dont <b>tous les chiffres sont différents</b> ?`,
        answer,
        params: { kind: 'nombre', k },
        distractors: [
          { value: A(10, k), trap: 'Oubli : un nombre de ' + k + ' chiffres ne commence pas par 0.' },
          { value: 9 * pow(10, k - 1), trap: 'Tu as autorisé les répétitions (c’est le nombre total de nombres à ' + k + ' chiffres).' },
          { value: pow(10, k), trap: T.puissanceAuLieuArrangement },
          { value: A(9, k), trap: 'Tu as interdit le 0 partout, alors qu’il est permis après le 1er chiffre.' },
          { value: C(10, k), trap: T.combiAuLieuArrangement },
        ],
        correction: {
          family: 'arrangement',
          method: {
            repetition: no('Les chiffres doivent être tous différents.'),
            ordre: yes('12 et 21 sont deux nombres différents.'),
            tous: no(`On n’utilise que ${k} chiffres sur 10.`),
          },
          steps: [
            step('On commence par la contrainte : le 1<sup>er</sup> chiffre ne peut pas être 0 → 9 choix.', 'special'),
            step(`Il reste 9 chiffres (le 0 est de nouveau possible) pour ${k - 1} place${k > 2 ? 's' : ''} : ${Ar(9, k - 1)} = ${prodDesc(9, k - 1)} = ${N(A(9, k - 1))}.`, 'arrangement'),
            step(`Total : 9 × ${N(A(9, k - 1))} = <b>${N(answer)}</b>.`),
          ],
          tip: 'Toujours traiter la case contrainte en premier (ici le chiffre de tête).',
        },
      };
    }
    if (variant === 'code') {
      const k = r.int(3, 5);
      const answer = A(10, k);
      return {
        statement: `Un code de <b>${k} chiffres</b> (de 0 à 9, le 0 est permis en tête) doit avoir <b>tous ses chiffres différents</b>.<br>Combien de codes sont possibles ?`,
        answer,
        params: { kind: 'code', k },
        distractors: [
          { value: pow(10, k), trap: T.puissanceAuLieuArrangement },
          { value: 9 * A(9, k - 1), trap: 'Tu as interdit le 0 en tête : pour un code, il est autorisé.' },
          { value: C(10, k), trap: T.combiAuLieuArrangement },
          { value: pow(k, 10), trap: T.inverse },
        ],
        correction: {
          family: 'arrangement',
          method: {
            repetition: no('Chiffres tous différents.'),
            ordre: yes('Un code est une suite ordonnée.'),
            tous: no(`${k} chiffres sur 10.`),
          },
          steps: [
            step(`${Ar(10, k)} = ${prodDesc(10, k)} = <b>${N(answer)}</b>.`, 'arrangement'),
          ],
          tip: 'Code ≠ nombre : un code peut commencer par 0.',
        },
      };
    }
    const m = r.int(5, 9);
    const k = r.int(3, 4);
    const digits = Array.from({ length: m }, (_, i) => i + 1);
    const answer = A(m, k);
    return {
      statement: `Avec les chiffres <b>${digits.join(', ')}</b>, combien peut-on écrire de <b>nombres de ${k} chiffres tous différents</b> ?`,
      answer,
      params: { kind: 'restreint', k, m },
      distractors: [
        { value: pow(m, k), trap: T.puissanceAuLieuArrangement },
        { value: C(m, k), trap: T.combiAuLieuArrangement },
        { value: pow(k, m), trap: T.inverse },
        { value: fact(m), trap: T.factorielleTotale },
        { value: A(m, k - 1), trap: 'Un facteur en moins.' },
      ],
      correction: {
        family: 'arrangement',
        method: {
          repetition: no('Chiffres tous différents.'),
          ordre: yes('123 ≠ 321.'),
          tous: no(`On utilise ${k} chiffres sur ${m}.`),
        },
        steps: [step(`Pas de 0 ici, donc pas de contrainte en tête : ${Ar(m, k)} = ${prodDesc(m, k)} = <b>${N(answer)}</b>.`, 'arrangement')],
        tip: 'Vérifie toujours si le 0 fait partie des chiffres disponibles.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// COMBINAISON C(n, k)
// ---------------------------------------------------------------------------

function combinaisonDistractors(n, k) {
  return [
    { value: A(n, k), trap: T.oubliK },
    { value: A(n, k) / k, trap: 'Division par k au lieu de k! .' },
    { value: pow(n, k), trap: 'Puissance : ni répétition ni ordre ici.' },
    { value: C(n, k - 1), trap: 'Mauvais k : C(n, k−1).' },
    { value: n * k, trap: T.produitNk },
  ];
}

const COMITES = [
  (n, k) => [`Une classe compte <b>${n} élèves</b>. On choisit <b>${k} délégués</b> (sans distinction de rôle).<br>Combien de délégations différentes sont possibles ?`, 'élève'],
  (n, k) => [`Pour ses vacances, Léa emporte <b>${k} livres</b> parmi les <b>${n}</b> de sa bibliothèque.<br>Combien de choix différents peut-elle faire ?`, 'livre'],
  (n, k) => [`Un entraîneur dispose de <b>${n} joueurs</b> et doit en sélectionner <b>${k}</b> pour un tournoi (sans attribuer de poste).<br>Combien de sélections sont possibles ?`, 'joueur'],
  (n, k) => [`Un glacier propose <b>${n} parfums</b>. On compose un pot de <b>${k} boules de parfums tous différents</b> (l’ordre des boules n’a pas d’importance).<br>Combien de pots différents ?`, 'parfum'],
  (n, k) => [`Une entreprise de <b>${n} salariés</b> forme un comité de <b>${k} personnes</b>.<br>Combien de comités différents peut-on constituer ?`, 'salarié'],
];

const combinaisonComite = {
  id: 'combinaison-comite',
  label: 'Comités, délégations, sélections',
  family: 'combinaison',
  generate(r) {
    let n, k;
    do {
      n = r.int(6, 20);
      k = r.int(2, 5);
    } while (C(n, k) > 20000 || k >= n - 1);
    const [statement, unit] = r.pick(COMITES)(n, k);
    const answer = C(n, k);
    return {
      statement,
      answer,
      params: { n, k },
      distractors: combinaisonDistractors(n, k),
      correction: {
        family: 'combinaison',
        method: {
          repetition: no(`Un ${unit} ne peut pas être choisi deux fois.`),
          ordre: no(`Choisir {${NAMES[2]}, ${NAMES[3]}} ou {${NAMES[3]}, ${NAMES[2]}}, c’est le même groupe : aucun rôle n’est attribué.`),
          tous: no(`${k} sur ${n} seulement.`),
        },
        steps: [
          step(`Si l’ordre comptait : ${Ar(n, k)} = ${prodDesc(n, k)} = ${N(A(n, k))}.`, 'arrangement'),
          step(`Chaque groupe de ${k} a été compté ${fa(k)} = ${fact(k)} fois → on divise.`, 'combinaison'),
          step(`${Co(n, k)} = ${N(A(n, k))} / ${fact(k)} = <b>${N(answer)}</b>.`, 'combinaison'),
        ],
        tip: 'C(n, k) = A(n, k) / k!. Astuce : C(n, k) = C(n, n−k), calcule avec le plus petit des deux.',
      },
    };
  },
};

const combinaisonTirage = {
  id: 'combinaison-tirage',
  label: 'Tiercé dans le désordre, tirage simultané, cartes',
  family: 'combinaison',
  generate(r) {
    const variant = r.pick(['tierce', 'cartes', 'urne', 'loto']);
    let n, k, statement, repWhy, ordreWhy;
    if (variant === 'tierce') {
      n = r.int(8, 20);
      k = 3;
      statement = `Une course compte <b>${n} chevaux</b>. Un parieur joue le <b>tiercé dans le désordre</b> : il gagne si ses 3 chevaux sont les 3 premiers, quel que soit leur ordre.<br>Combien de tiercés dans le désordre différents existe-t-il ?`;
      repWhy = 'Trois chevaux différents.';
      ordreWhy = '« Dans le désordre » : seul compte le groupe des 3 premiers.';
    } else if (variant === 'cartes') {
      n = 32;
      k = r.int(2, 4);
      statement = `On tire <b>simultanément ${k} cartes</b> d’un jeu de <b>32 cartes</b>.<br>Combien de mains différentes peut-on obtenir ?`;
      repWhy = 'Une carte ne peut pas être tirée deux fois.';
      ordreWhy = 'Tirage simultané : les cartes arrivent ensemble, pas d’ordre.';
    } else if (variant === 'urne') {
      n = r.int(6, 15);
      k = r.int(2, 4);
      statement = `Une urne contient <b>${n} boules</b> numérotées. On tire <b>simultanément ${k} boules</b>.<br>Combien de tirages différents sont possibles ?`;
      repWhy = 'Les boules tirées ensemble sont différentes.';
      ordreWhy = 'Simultanément : pas de 1re ni de 2e boule.';
    } else {
      n = r.int(15, 30);
      k = r.int(3, 5);
      statement = `Pour jouer à une loterie, on coche <b>${k} numéros</b> sur une grille de <b>${n} numéros</b>.<br>Combien de grilles différentes peut-on jouer ?`;
      repWhy = 'On ne coche pas deux fois le même numéro.';
      ordreWhy = 'Cocher 3 puis 12, ou 12 puis 3 : même grille.';
    }
    const answer = C(n, k);
    const d = combinaisonDistractors(n, k);
    if (variant === 'tierce') d[0] = { value: A(n, k), trap: 'Tiercé dans l’ordre : ici le désordre est accepté, il faut diviser par 3!.' };
    return {
      statement,
      answer,
      params: { n, k },
      distractors: d,
      correction: {
        family: 'combinaison',
        method: { repetition: no(repWhy), ordre: no(ordreWhy), tous: no(`${k} parmi ${n}.`) },
        steps: [
          step(`Dans l’ordre, il y aurait ${Ar(n, k)} = ${N(A(n, k))} possibilités.`, 'arrangement'),
          step(`Chaque groupe apparaît ${fa(k)} = ${fact(k)} fois → ${Co(n, k)} = ${N(A(n, k))} / ${fact(k)} = <b>${N(answer)}</b>.`, 'combinaison'),
        ],
        tip: 'Simultané / dans le désordre / un groupe → combinaison. Successif / dans l’ordre → arrangement.',
      },
    };
  },
};

const combinaisonPoignees = {
  id: 'combinaison-poignees',
  label: 'Poignées de main, toasts',
  family: 'combinaison',
  generate(r) {
    const variant = r.pick(['poignees', 'trinquer', 'inverse']);
    if (variant === 'inverse') {
      const n = r.int(6, 25);
      const total = C(n, 2);
      return {
        statement: `À la fin d’une réunion, chaque participant serre la main de chacun des autres, une seule fois. On a compté <b>${N(total)} poignées de main</b> en tout.<br>Combien de personnes participaient à la réunion ?`,
        answer: n,
        params: { kind: 'inverse', total },
        distractors: [
          { value: n + 1, trap: `Tu as résolu n(n+1)/2 = ${total} au lieu de n(n−1)/2.` },
          { value: n - 1, trap: 'C’est le nombre de mains serrées par chaque personne, pas le nombre de personnes.' },
          { value: Math.round(Math.sqrt(total)), trap: 'Racine carrée du total : oubli de la formule n(n−1)/2.' },
          { value: Math.round(Math.sqrt(2 * total)) === n ? null : Math.round(Math.sqrt(2 * total)), trap: 'Approximation n² ≈ 2 × total mal arrondie.' },
          { value: 2 * n, trap: null },
        ],
        correction: {
          family: 'combinaison',
          method: {
            repetition: no('On ne se serre pas la main à soi-même, et chaque paire une seule fois.'),
            ordre: no('A serre la main de B = B serre la main de A.'),
            tous: no('Une poignée de main = un groupe de 2 personnes.'),
          },
          steps: [
            step(`Nombre de poignées pour n personnes : ${Co('n', 2)} = n(n−1)/2.`, 'combinaison'),
            step(`n(n−1)/2 = ${N(total)} ⇔ n(n−1) = ${N(2 * total)}.`),
            step(`Deux entiers consécutifs dont le produit vaut ${N(2 * total)} : ${n} × ${n - 1}. Donc n = <b>${n}</b>.`),
          ],
          tip: 'Pour résoudre n(n−1) = P, prends n ≈ √P arrondi au-dessus et vérifie.',
        },
      };
    }
    const n = variant === 'poignees' ? r.int(5, 30) : r.int(5, 20);
    const answer = C(n, 2);
    const statement =
      variant === 'poignees'
        ? `<b>${n} personnes</b> se retrouvent et chacune serre la main de toutes les autres, une seule fois.<br>Combien de poignées de main sont échangées ?`
        : `Lors d’un dîner, <b>${n} convives</b> trinquent : chacun choque son verre une fois avec chacun des autres.<br>Combien de « tchin » entend-on ?`;
    return {
      statement,
      answer,
      params: { kind: 'direct', n },
      distractors: [
        { value: n * (n - 1), trap: 'Chaque poignée de main comptée deux fois (A→B et B→A) : il faut diviser par 2.' },
        { value: n * n, trap: 'n² : chacun se serre la main à lui-même et chaque paire est comptée deux fois.' },
        { value: C(n + 1, 2), trap: 'n(n+1)/2 : tu t’es compté une personne de trop.' },
        { value: n - 1, trap: 'C’est seulement le nombre de mains serrées par UNE personne.' },
      ],
      correction: {
        family: 'combinaison',
        method: {
          repetition: no('On ne serre pas sa propre main ; chaque paire une seule fois.'),
          ordre: no('A–B et B–A sont la même poignée de main.'),
          tous: no('Une poignée de main = un groupe de 2.'),
        },
        steps: [
          step(`Chaque personne serre ${n - 1} mains → ${n} × ${n - 1} = ${N(n * (n - 1))}, mais chaque poignée est comptée 2 fois.`, 'arrangement'),
          step(`${Co(n, 2)} = ${n} × ${n - 1} / 2 = <b>${N(answer)}</b>.`, 'combinaison'),
        ],
        tip: 'Poignées de main = matchs aller simples = segments entre n points : toujours C(n, 2).',
      },
    };
  },
};

const combinaisonMixte = {
  id: 'combinaison-mixte',
  label: 'Comités mixtes, menus (principe multiplicatif)',
  family: 'combinaison',
  generate(r) {
    if (r.chance(0.3)) {
      const e = r.int(2, 5), p = r.int(2, 6), d = r.int(2, 5);
      const answer = e * p * d;
      const s = e + p + d;
      return {
        statement: `Un restaurant propose <b>${e} entrées</b>, <b>${p} plats</b> et <b>${d} desserts</b>. Un menu se compose d’une entrée, d’un plat et d’un dessert.<br>Combien de menus différents peut-on composer ?`,
        answer,
        params: { kind: 'menu', sizes: [e, p, d] },
        distractors: [
          { value: s, trap: 'Addition au lieu de multiplication : on choisit une entrée ET un plat ET un dessert.' },
          { value: C(s, 3), trap: 'Tu as choisi 3 mets au hasard sans respecter entrée / plat / dessert.' },
          { value: e * p, trap: 'Oubli du dessert.' },
          { value: A(s, 3), trap: 'Arrangement de tous les mets mélangés.' },
        ],
        correction: {
          family: 'combinaison',
          method: {
            repetition: no('Un seul mets par catégorie.'),
            ordre: no('Les catégories sont fixées : pas d’ordre à choisir.'),
            tous: no('On prend 1 mets dans chaque catégorie.'),
          },
          steps: [
            step(`${Co(e, 1)} × ${Co(p, 1)} × ${Co(d, 1)} = ${e} × ${p} × ${d} = <b>${N(answer)}</b>.`, 'combinaison'),
          ],
          tip: 'Principe multiplicatif : des choix successifs et indépendants (« ET ») se multiplient.',
        },
      };
    }
    let H, F, a, b;
    do {
      H = r.int(4, 9);
      F = r.int(4, 9);
      a = r.int(1, 3);
      b = r.int(1, 3);
    } while (a + b < 3 || H === F && a === b);
    const answer = C(H, a) * C(F, b);
    const pl = (x, s) => `${x} ${s}${x > 1 ? 's' : ''}`;
    return {
      statement: `Un club compte <b>${H} hommes</b> et <b>${F} femmes</b>. On forme un comité de <b>${pl(a, 'homme')}</b> et <b>${pl(b, 'femme')}</b>.<br>Combien de comités différents peut-on former ?`,
      answer,
      params: { kind: 'comite', H, F, a, b },
      distractors: [
        { value: C(H, a) + C(F, b), trap: 'Addition au lieu de multiplication : on choisit les hommes ET les femmes.' },
        { value: C(H + F, a + b), trap: `Tu as pris ${a + b} personnes au hasard : la répartition hommes / femmes n’est plus respectée.` },
        { value: A(H, a) * A(F, b), trap: T.arrangementAuLieuCombi },
        { value: C(H, b) * C(F, a), trap: 'Effectifs inversés entre hommes et femmes.' },
        { value: C(H, a) * C(F, b) * fact(a + b), trap: 'Tu as en plus ordonné les membres du comité.' },
      ],
      correction: {
        family: 'combinaison',
        method: {
          repetition: no('Une personne ne siège qu’une fois.'),
          ordre: no('Les membres du comité n’ont pas de rôle.'),
          tous: no('On ne prend qu’une partie du club.'),
        },
        steps: [
          step(`Hommes : ${Co(H, a)} = ${N(C(H, a))}.`, 'combinaison'),
          step(`Femmes : ${Co(F, b)} = ${N(C(F, b))}.`, 'combinaison'),
          step(`Hommes <b>ET</b> femmes → ${N(C(H, a))} × ${N(C(F, b))} = <b>${N(answer)}</b>.`),
        ],
        tip: 'On découpe selon les contraintes, on dénombre chaque groupe, puis on multiplie.',
      },
    };
  },
};

const combinaisonChemins = {
  id: 'combinaison-chemins',
  label: 'Chemins sur un quadrillage',
  family: 'combinaison',
  generate(r) {
    let a, b;
    do {
      a = r.int(2, 7);
      b = r.int(2, 6);
    } while (a + b > 12);
    const answer = C(a + b, a);
    return {
      statement: `Dans un quadrillage, on va du point A au point B situé <b>${a} cases à droite</b> et <b>${b} cases plus haut</b>, en ne se déplaçant que d’une case <b>vers la droite</b> ou <b>vers le haut</b>.<br>Combien de chemins différents mènent de A à B ?`,
      answer,
      params: { a, b },
      distractors: [
        { value: fact(a + b), trap: 'Factorielle : les pas « droite » sont interchangeables entre eux (comme les « haut »).' },
        { value: pow(2, a + b), trap: 'Puissance : 2 choix à chaque pas, mais le nombre de pas à droite est imposé.' },
        { value: A(a + b, a), trap: T.oubliK },
        { value: a * b, trap: 'a × b compte les cases, pas les chemins.' },
        { value: fact(a) * fact(b), trap: 'a! × b! : ce sont les dénominateurs, pas le résultat.' },
      ],
      correction: {
        family: 'combinaison',
        method: {
          repetition: no(`Il y a exactement ${a + b} pas, chacun à une position précise du trajet.`),
          ordre: no(`On choisit seulement <i>quels</i> pas, parmi les ${a + b}, sont « droite » : leur ordre entre eux est sans importance.`),
          tous: no(`On place ${a} « D » parmi ${a + b} positions (les autres sont des « H »).`),
        },
        steps: [
          step(`Un chemin = un mot de ${a + b} lettres avec ${a} « D » et ${b} « H » (ex. ${'D'.repeat(a)}${'H'.repeat(b)}).`),
          step(`Choisir les positions des D : ${Co(a + b, a)}.`, 'combinaison'),
          step(`= (${a + b})! / (${a}! × ${b}!) = <b>${N(answer)}</b>.`, 'anagramme'),
        ],
        tip: 'C’est aussi un problème d’anagrammes : nombre d’anagrammes du mot DD…HH.',
      },
    };
  },
};

const combinaisonGeometrie = {
  id: 'combinaison-geometrie',
  label: 'Diagonales, segments, triangles',
  family: 'combinaison',
  generate(r) {
    const variant = r.pick(['diagonales', 'diagonales', 'triangles', 'segments']);
    if (variant === 'diagonales') {
      const n = r.int(5, 20);
      const answer = (n * (n - 3)) / 2;
      return {
        statement: `Combien de <b>diagonales</b> possède un polygone convexe à <b>${n} côtés</b> ?`,
        answer,
        params: { kind: 'diagonales', n },
        distractors: [
          { value: C(n, 2), trap: `Oubli de retirer les ${n} côtés : C(${n}, 2) compte tous les segments.` },
          { value: n * (n - 3), trap: 'Oubli de diviser par 2 : chaque diagonale est comptée depuis ses deux extrémités.' },
          { value: n * (n - 1), trap: 'Segments ordonnés, côtés compris.' },
          { value: C(n, 2) + n, trap: 'Côtés ajoutés au lieu d’être retirés.' },
        ],
        correction: {
          family: 'combinaison',
          method: {
            repetition: no('Une diagonale relie deux sommets distincts.'),
            ordre: no('La diagonale [AB] est la même que [BA].'),
            tous: no('On choisit 2 sommets parmi ' + n + '.'),
          },
          steps: [
            step(`Segments entre 2 sommets : ${Co(n, 2)} = ${N(C(n, 2))}.`, 'combinaison'),
            step(`On retire les ${n} côtés : ${N(C(n, 2))} − ${n} = <b>${N(answer)}</b>.`, 'special'),
          ],
          tip: 'Formule directe : n(n−3)/2 (chaque sommet se relie à n−3 autres, divisé par 2).',
        },
      };
    }
    const n = variant === 'triangles' ? r.int(5, 15) : r.int(5, 20);
    const k = variant === 'triangles' ? 3 : 2;
    const answer = C(n, k);
    const statement =
      variant === 'triangles'
        ? `On place <b>${n} points</b> dans le plan, <b>trois d’entre eux n’étant jamais alignés</b>.<br>Combien de triangles ont leurs 3 sommets parmi ces points ?`
        : `On place <b>${n} points</b> sur un cercle. Combien de segments différents peut-on tracer en reliant deux de ces points ?`;
    return {
      statement,
      answer,
      params: { kind: variant, n },
      distractors: [
        { value: A(n, k), trap: T.oubliK },
        { value: A(n, k) / k, trap: 'Division par k au lieu de k!.' },
        { value: k === 3 ? C(n, 2) : C(n, 3), trap: k === 3 ? 'Ce sont des segments (2 points), pas des triangles.' : 'Ce sont des triangles (3 points), pas des segments.' },
        { value: pow(n, k), trap: 'Puissance : un point ne peut pas être utilisé deux fois.' },
      ],
      correction: {
        family: 'combinaison',
        method: {
          repetition: no('Les sommets sont distincts.'),
          ordre: no(k === 3 ? 'Le triangle ABC est le même que BCA.' : '[AB] = [BA].'),
          tous: no(`On choisit ${k} points parmi ${n}.`),
        },
        steps: [step(`${Co(n, k)} = ${prodDesc(n, k)} / ${fa(k)} = <b>${N(answer)}</b>.`, 'combinaison')],
        tip: 'Une figure géométrique sans orientation = un ensemble de points → combinaison.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// ANAGRAMMES
// ---------------------------------------------------------------------------

const WORDS = [
  'ANANAS', 'BANANE', 'TOMATE', 'POMME', 'RADAR', 'KAYAK', 'LETTRE', 'CARAMEL', 'PAPILLON',
  'CHOCOLAT', 'ELLIPSE', 'COLLEGE', 'ASSASSIN', 'ENTENTE', 'MAMAN', 'COCORICO', 'BALLON',
  'TERRE', 'SOLEIL', 'ANNEE', 'PARAPLUIE', 'MISSISSIPPI', 'BARBARE', 'CERISE', 'ADDITION',
  'CORRECTION', 'POPULAIRE', 'GIRAFE', 'PIPELINE', 'ANAGRAMME',
];

function letterCounts(word) {
  const m = new Map();
  for (const ch of word) m.set(ch, (m.get(ch) || 0) + 1);
  return m;
}

const anagramme = {
  id: 'anagramme',
  label: 'Anagrammes (lettres répétées)',
  family: 'anagramme',
  generate(r) {
    let items, label, statement, isWord;
    if (r.chance(0.75)) {
      let word;
      do word = r.pick(WORDS); while (fact(word.length) > 1e9 || [...letterCounts(word).values()].every((c) => c === 1));
      items = [...word];
      label = word;
      isWord = true;
      statement = `Combien d’<b>anagrammes</b> (ayant un sens ou non) peut-on former avec toutes les lettres du mot <b>${word}</b> ?`;
    } else {
      // multiensemble de chiffres non nuls
      let digits;
      do {
        const nbDistinct = r.int(2, 4);
        const vals = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], nbDistinct).sort((a, b) => a - b);
        digits = [];
        for (const v of vals) for (let i = r.int(1, 3); i > 0; i--) digits.push(v);
      } while (digits.length < 5 || digits.length > 8 || new Set(digits).size === digits.length);
      items = digits.map(String);
      label = digits.join(', ');
      isWord = false;
      statement = `Combien de nombres différents de <b>${digits.length} chiffres</b> peut-on écrire en utilisant <b>exactement</b> les chiffres <b>${label}</b> (chacun autant de fois qu’il apparaît) ?`;
    }
    const n = items.length;
    const counts = letterCounts(items);
    const reps = [...counts.entries()].filter(([, c]) => c > 1);
    const answer = multinomial([...counts.values()]);
    const denomFact = reps.map(([, c]) => fact(c)).reduce((x, y) => x * y, 1);
    const denomProd = reps.map(([, c]) => c).reduce((x, y) => x * y, 1);
    const sumRep = reps.reduce((s, [, c]) => s + c, 0);
    const what = isWord ? 'lettres' : 'chiffres';
    const one = isWord ? 'lettre' : 'chiffre';
    const e = isWord ? 'e' : ''; // accord féminin / masculin
    const une = isWord ? 'Une' : 'Un';
    const repText = reps.map(([ch, c]) => `${c} « ${ch} »`).join(', ');
    const distractors = [
      { value: fact(n), trap: `Oubli des ${what} répété${e}s : échanger deux ${what} identiques ne crée pas de nouvelle écriture.` },
    ];
    if (reps.length >= 2) distractors.push({ value: fact(n) / fact(reps[0][1]), trap: `Une seule répétition prise en compte (« ${reps[0][0]} ») : il faut diviser pour chaque ${one} répété${e}.` });
    distractors.push({ value: fact(n) / denomProd, trap: 'Division par le nombre de répétitions au lieu de sa factorielle (diviser par 3!, pas par 3).' });
    if (reps.length >= 2) distractors.push({ value: fact(n) / fact(sumRep), trap: 'Division par (a + b)! au lieu de a! × b!.' });
    distractors.push({ value: C(n, reps[0][1]), trap: `Tu as seulement choisi les places des « ${reps[0][0]} » sans ranger les autres ${what}.` });
    distractors.push({ value: fact(n - 1), trap: `${une} ${one} de moins dans la factorielle.` });
    distractors.push({ value: answer * 2, trap: null });
    return {
      statement,
      answer,
      params: { items },
      distractors,
      correction: {
        family: 'anagramme',
        method: {
          repetition: no(`On utilise exactement les ${what} donné${e}s, ni plus ni moins.`),
          ordre: yes(isWord ? 'Changer l’ordre des lettres change le mot.' : 'Changer l’ordre des chiffres change le nombre.'),
          tous: yes(`Les ${n} ${what} sont tou${isWord ? 'tes' : 's'} placé${e}s → ${fa(n)}… mais certain${e}s sont identiques.`),
        },
        steps: [
          step(`Si tou${isWord ? 'tes' : 's'} les ${what} étaient différent${e}s : ${fa(n)} = ${N(fact(n))}.`, 'factorielle'),
          step(`Répétitions : ${repText}. Permuter des ${what} identiques ne change rien → on divise par ${reps.map(([, c]) => fa(c)).join(' × ')} = ${N(denomFact)}.`, 'anagramme'),
          step(`${fa(n)} / (${reps.map(([, c]) => fa(c)).join(' × ')}) = ${N(fact(n))} / ${N(denomFact)} = <b>${N(answer)}</b>.`, 'anagramme'),
        ],
        tip: 'Anagrammes : n! divisé par la factorielle du nombre d’apparitions de chaque lettre répétée.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// CAS SPÉCIAUX
// ---------------------------------------------------------------------------

const specialTableRonde = {
  id: 'special-table-ronde',
  label: 'Table ronde, colliers',
  family: 'special',
  generate(r) {
    const variant = r.pick(['table', 'table', 'collier', 'couple']);
    const n = r.int(4, 9);
    if (variant === 'collier') {
      const answer = fact(n - 1) / 2;
      return {
        statement: `On enfile <b>${n} perles toutes différentes</b> sur un fil que l’on ferme pour faire un collier. Le collier peut tourner et se retourner.<br>Combien de colliers différents peut-on obtenir ?`,
        answer,
        params: { kind: 'collier', n },
        distractors: [
          { value: fact(n - 1), trap: 'Oubli du retournement : un collier retourné reste le même collier → diviser par 2.' },
          { value: fact(n), trap: 'Disposition en ligne : oubli des rotations et du retournement.' },
          { value: fact(n) / 2, trap: 'Retournement pris en compte, mais pas les rotations.' },
          { value: fact(n - 2), trap: null },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Chaque perle est unique.'),
            ordre: yes('L’ordre des perles autour du fil compte…'),
            tous: yes('… et toutes les perles sont placées → base n!, puis on corrige.'),
          },
          steps: [
            step(`En ligne : ${fa(n)}.`, 'factorielle'),
            step(`Les ${n} rotations donnent le même collier → ${fa(n)} / ${n} = ${fa(n - 1)} = ${N(fact(n - 1))}.`, 'special'),
            step(`Un collier se retourne (miroir) → ÷ 2 : <b>${N(answer)}</b>.`, 'special'),
          ],
          tip: 'Table ronde : (n−1)!. Collier ou bracelet (on peut le retourner) : (n−1)!/2.',
        },
      };
    }
    if (variant === 'couple') {
      const nn = Math.max(n, 5);
      const answer = 2 * fact(nn - 2);
      const [x, y] = r.sample(NAMES, 2);
      return {
        statement: `<b>${nn} personnes</b>, dont ${x} et ${y}, s’assoient autour d’une <b>table ronde</b>. ${x} et ${y} veulent être <b>côte à côte</b>. Deux dispositions qui se déduisent par rotation sont identiques.<br>Combien de dispositions sont possibles ?`,
        answer,
        params: { kind: 'couple', n: nn },
        distractors: [
          { value: fact(nn - 2), trap: `Oubli du × 2 : ${x} peut être à gauche ou à droite de ${y}.` },
          { value: 2 * fact(nn - 1), trap: 'Le bloc a été rangé comme sur une ligne : autour d’une table, il reste (n−1) entités → (n−2)! rotations près.' },
          { value: fact(nn - 1), trap: 'Table ronde sans la contrainte « côte à côte ».' },
          { value: 2 * fact(nn - 3), trap: null },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Chacun n’a qu’une place.'),
            ordre: yes('Les voisins comptent.'),
            tous: yes('Tout le monde est assis.'),
          },
          steps: [
            step(`On colle ${x} et ${y} en un bloc : il reste ${nn - 1} « entités » autour de la table.`, 'special'),
            step(`Table ronde de ${nn - 1} entités : (${nn - 1} − 1)! = ${fa(nn - 2)} = ${N(fact(nn - 2))}.`, 'factorielle'),
            step(`Dans le bloc : ${x}${y} ou ${y}${x} → × 2 = <b>${N(answer)}</b>.`),
          ],
          tip: 'Bloc + table ronde : on applique (entités − 1)! puis on multiplie par les ordres internes du bloc.',
        },
      };
    }
    const answer = fact(n - 1);
    return {
      statement: r.pick([
        `<b>${n} amis</b> s’installent autour d’une <b>table ronde</b>. Deux dispositions qui se déduisent l’une de l’autre par rotation sont considérées comme identiques.<br>Combien de dispositions différentes sont possibles ?`,
        `<b>${n} enfants</b> font une ronde en se donnant la main. Deux rondes sont identiques si chaque enfant a les mêmes voisins de gauche et de droite.<br>Combien de rondes différentes peuvent-ils former ?`,
      ]),
      answer,
      params: { kind: 'table', n },
      distractors: [
        { value: fact(n), trap: 'Disposition en ligne : autour d’une table, les rotations donnent la même disposition (on fixe une personne).' },
        { value: fact(n - 1) / 2, trap: 'Tu as aussi divisé par 2 (retournement) : c’est la formule du collier ; autour d’une table, gauche ≠ droite.' },
        { value: fact(n) / 2, trap: null },
        { value: fact(n - 2), trap: 'Une personne de trop fixée.' },
      ],
      correction: {
        family: 'special',
        method: {
          repetition: no('Chacun n’occupe qu’une place.'),
          ordre: yes('L’ordre autour de la table compte (qui est à côté de qui).'),
          tous: yes(`Les ${n} sont assis → base ${fa(n)}… mais il n’y a ni début ni fin.`),
        },
        steps: [
          step(`En ligne il y aurait ${fa(n)} = ${N(fact(n))} dispositions.`, 'factorielle'),
          step(`Chaque disposition circulaire correspond à ${n} rotations → ${N(fact(n))} / ${n}.`, 'special'),
          step(`Ou : on fixe une personne, et on range les ${n - 1} autres : ${fa(n - 1)} = <b>${N(answer)}</b>.`, 'special'),
        ],
        tip: 'Table ronde : (n − 1)!.',
      },
    };
  },
};

const specialAuMoinsUn = {
  id: 'special-au-moins-un',
  label: '« Au moins un » (complémentaire)',
  family: 'special',
  generate(r) {
    const variant = r.pick(['comite', 'comite', 'code', 'des']);
    if (variant === 'comite') {
      let H, F, k;
      do {
        H = r.int(4, 8);
        F = r.int(3, 7);
        k = r.int(2, 4);
      } while (k > H);
      const total = C(H + F, k);
      const sans = C(H, k);
      const answer = total - sans;
      return {
        statement: `Un groupe compte <b>${H} hommes</b> et <b>${F} femmes</b>. On forme un comité de <b>${k} personnes</b> comprenant <b>au moins une femme</b>.<br>Combien de comités sont possibles ?`,
        answer,
        params: { kind: 'comite', H, F, k },
        distractors: [
          { value: total, trap: 'Oubli de retirer les comités sans aucune femme.' },
          { value: F * C(H + F - 1, k - 1), trap: '« Je choisis une femme, puis le reste » : les comités à 2 femmes ou plus sont comptés plusieurs fois.' },
          { value: F * C(H, k - 1), trap: 'C’est « exactement une femme », pas « au moins une ».' },
          { value: sans, trap: 'Ce sont les comités SANS femme (le complémentaire).' },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Une personne ne siège qu’une fois.'),
            ordre: no('Pas de rôle dans le comité.'),
            tous: no(`${k} personnes sur ${H + F}.`),
          },
          steps: [
            step(`« Au moins un » → on passe par le complémentaire : total − (aucune femme).`, 'special'),
            step(`Total : ${Co(H + F, k)} = ${N(total)}.`, 'combinaison'),
            step(`Aucune femme (que des hommes) : ${Co(H, k)} = ${N(sans)}.`, 'combinaison'),
            step(`${N(total)} − ${N(sans)} = <b>${N(answer)}</b>.`, 'special'),
          ],
          tip: '« Au moins un » = Tout − Aucun. C’est presque toujours le plus rapide.',
        },
      };
    }
    const isCode = variant === 'code';
    const base = isCode ? 10 : 6;
    const k = isCode ? r.int(3, 5) : r.int(2, 5);
    const target = isCode ? r.pick([0, 7, 3, 5]) : 6;
    const total = pow(base, k);
    const aucun = pow(base - 1, k);
    const answer = total - aucun;
    const statement = isCode
      ? `Combien de codes de <b>${k} chiffres</b> (de 0 à 9, répétitions autorisées) contiennent <b>au moins un ${target}</b> ?`
      : `On lance <b>${k} dés</b> à six faces, discernables (de couleurs différentes), et on note le résultat de chacun. Dans combien de résultats obtient-on <b>au moins un 6</b> ?`;
    return {
      statement,
      answer,
      params: { kind: variant, base, k, target: isCode ? target : base - 1 },
      distractors: [
        { value: total, trap: 'Oubli de retirer les cas sans aucun ' + target + '.' },
        { value: k * pow(base, k - 1), trap: `« Je place un ${target} puis le reste » : les résultats avec plusieurs ${target} sont comptés plusieurs fois.` },
        { value: k * pow(base - 1, k - 1), trap: `C’est « exactement un ${target} », pas « au moins un ».` },
        { value: aucun, trap: `Ce sont les cas SANS aucun ${target} (le complémentaire).` },
      ],
      correction: {
        family: 'special',
        method: {
          repetition: yes(isCode ? 'Les chiffres peuvent se répéter.' : 'Plusieurs dés peuvent donner la même valeur.'),
          ordre: yes(isCode ? 'Un code est ordonné.' : 'Les dés sont discernables : (1, 6) ≠ (6, 1).'),
          tous: na(),
        },
        steps: [
          step('« Au moins un » → total − aucun.', 'special'),
          step(`Total : ${pw(base, k)} = ${N(total)}.`, 'puissance'),
          step(`Aucun ${target} : ${base - 1} possibilités par position → ${pw(base - 1, k)} = ${N(aucun)}.`, 'puissance'),
          step(`${N(total)} − ${N(aucun)} = <b>${N(answer)}</b>.`, 'special'),
        ],
        tip: '« Au moins un » = Tout − Aucun.',
      },
    };
  },
};

const specialCoteACote = {
  id: 'special-cote-a-cote',
  label: 'Côte à côte, séparés (en ligne)',
  family: 'special',
  generate(r) {
    const variant = r.pick(['ensemble', 'separes', 'trio']);
    const n = variant === 'trio' ? r.int(5, 9) : r.int(4, 9);
    const [x, y, z] = r.sample(NAMES, 3);
    if (variant === 'trio') {
      const answer = fact(3) * fact(n - 2);
      return {
        statement: `<b>${n} personnes</b>, dont ${x}, ${y} et ${z}, posent en ligne pour une photo. ${x}, ${y} et ${z} veulent être <b>tous les trois côte à côte</b>.<br>Combien de photos différentes sont possibles ?`,
        answer,
        params: { kind: 'trio', n },
        distractors: [
          { value: fact(n - 2), trap: 'Oubli de l’ordre à l’intérieur du bloc (× 3!).' },
          { value: 2 * fact(n - 2), trap: '× 2 au lieu de × 3! pour l’ordre interne du bloc de 3.' },
          { value: fact(3) * fact(n - 3), trap: `Bloc mal compté : il reste n − 2 = ${n - 2} entités (le bloc + ${n - 3} personnes).` },
          { value: fact(n), trap: 'Sans la contrainte.' },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Chacun a une seule place.'),
            ordre: yes('L’ordre sur la photo compte.'),
            tous: yes('Tout le monde est sur la photo.'),
          },
          steps: [
            step(`Bloc {${x}, ${y}, ${z}} + ${n - 3} autres = ${n - 2} entités à ranger : ${fa(n - 2)} = ${N(fact(n - 2))}.`, 'factorielle'),
            step(`Ordre dans le bloc : ${fa(3)} = 6.`, 'factorielle'),
            step(`${N(fact(n - 2))} × 6 = <b>${N(answer)}</b>.`, 'special'),
          ],
          tip: 'Bloc de m personnes parmi n : (n − m + 1)! × m!.',
        },
      };
    }
    const ensemble = 2 * fact(n - 1);
    if (variant === 'ensemble') {
      return {
        statement: `<b>${n} personnes</b>, dont ${x} et ${y}, s’assoient sur un banc de ${n} places. ${x} et ${y} veulent être <b>côte à côte</b>.<br>Combien de dispositions sont possibles ?`,
        answer: ensemble,
        params: { kind: 'ensemble', n },
        distractors: [
          { value: fact(n - 1), trap: `Oubli du × 2 : ${x}${y} ou ${y}${x}.` },
          { value: fact(n) - ensemble, trap: 'C’est le complémentaire : les dispositions où ils sont séparés.' },
          { value: 2 * fact(n - 2), trap: 'Bloc mal compté : il reste n − 1 entités, pas n − 2.' },
          { value: fact(n), trap: 'Sans la contrainte.' },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Une place par personne.'),
            ordre: yes('Les places du banc sont ordonnées.'),
            tous: yes('Tout le monde est assis.'),
          },
          steps: [
            step(`On colle ${x} et ${y} en un bloc → ${n - 1} entités : ${fa(n - 1)} = ${N(fact(n - 1))}.`, 'factorielle'),
            step(`Ordre dans le bloc : 2 (${x}${y} ou ${y}${x}).`),
            step(`2 × ${N(fact(n - 1))} = <b>${N(ensemble)}</b>.`, 'special'),
          ],
          tip: 'Côte à côte en ligne : 2 × (n − 1)!.',
        },
      };
    }
    const answer = fact(n) - ensemble;
    return {
      statement: `<b>${n} personnes</b>, dont ${x} et ${y}, s’alignent pour une photo. ${x} et ${y} sont en froid et <b>refusent d’être côte à côte</b>.<br>Combien de photos différentes sont possibles ?`,
      answer,
      params: { kind: 'separes', n },
      distractors: [
        { value: ensemble, trap: 'C’est le nombre de photos où ils SONT côte à côte.' },
        { value: fact(n) - fact(n - 1), trap: 'Oubli du × 2 dans le cas « côte à côte » retiré.' },
        { value: fact(n), trap: 'Sans la contrainte.' },
        { value: fact(n) - 2 * fact(n - 2), trap: 'Bloc mal compté (n − 2 au lieu de n − 1 entités).' },
      ],
      correction: {
        family: 'special',
        method: {
          repetition: no('Une place par personne.'),
          ordre: yes('L’ordre sur la photo compte.'),
          tous: yes('Tout le monde est sur la photo.'),
        },
        steps: [
          step(`Total sans contrainte : ${fa(n)} = ${N(fact(n))}.`, 'factorielle'),
          step(`Côte à côte (bloc) : 2 × ${fa(n - 1)} = ${N(ensemble)}.`, 'special'),
          step(`Séparés = total − côte à côte = ${N(fact(n))} − ${N(ensemble)} = <b>${N(answer)}</b>.`, 'special'),
        ],
        tip: '« Jamais côte à côte » = Tout − « côte à côte ».',
      },
    };
  },
};

const specialMatchs = {
  id: 'special-matchs',
  label: 'Matchs, tournois, messages',
  family: 'special',
  generate(r) {
    const variant = r.pick(['simple', 'aller-retour', 'poules', 'elimination', 'sms']);
    if (variant === 'elimination') {
      const j = r.int(3, 6);
      const n = pow(2, j);
      const answer = n - 1;
      return {
        statement: `Un tournoi de tennis à <b>élimination directe</b> réunit <b>${n} joueurs</b> (le perdant de chaque match est éliminé, pas de match nul).<br>Combien de matchs faut-il jouer pour désigner le vainqueur ?`,
        answer,
        params: { kind: 'elimination', n },
        distractors: [
          { value: n / 2, trap: 'Ce n’est que le premier tour.' },
          { value: j, trap: 'C’est le nombre de tours, pas de matchs.' },
          { value: C(n, 2), trap: 'Tout le monde contre tout le monde : ce n’est pas un championnat.' },
          { value: n, trap: 'Un match de trop : le vainqueur n’est jamais éliminé.' },
        ],
        correction: {
          family: 'special',
          method: {
            repetition: no('Un joueur éliminé ne rejoue pas.'),
            ordre: no('Un match oppose une paire de joueurs, sans ordre.'),
            tous: no('Tous les joueurs ne se rencontrent pas : seuls les vainqueurs avancent.'),
          },
          steps: [
            step('Chaque match élimine exactement un joueur.', 'special'),
            step(`Il faut éliminer tout le monde sauf le vainqueur : ${n} − 1 = <b>${answer}</b> matchs.`, 'special'),
            step(`Vérification : ${Array.from({ length: j }, (_, i) => n / pow(2, i + 1)).join(' + ')} = ${answer}.`),
          ],
          tip: 'Élimination directe : n − 1 matchs, quelle que soit la forme du tableau.',
        },
      };
    }
    if (variant === 'poules') {
      const p = r.int(2, 4);
      const m = r.int(3, 6);
      const answer = p * C(m, 2);
      return {
        statement: `Un tournoi réunit <b>${p * m} équipes</b>, réparties en <b>${p} poules de ${m}</b>. Dans chaque poule, chaque équipe rencontre une fois chacune des autres.<br>Combien de matchs de poule sont joués au total ?`,
        answer,
        params: { kind: 'poules', p, m },
        distractors: [
          { value: C(p * m, 2), trap: 'Tout le monde contre tout le monde : les équipes ne jouent que dans leur poule.' },
          { value: p * m * (m - 1), trap: 'Chaque match compté deux fois (oubli de diviser par 2).' },
          { value: C(m, 2), trap: 'Une seule poule comptée.' },
          { value: p * m, trap: null },
        ],
        correction: {
          family: 'combinaison',
          method: {
            repetition: no('Une équipe ne joue pas contre elle-même.'),
            ordre: no('A–B = B–A : un seul match par paire.'),
            tous: no('Un match = une paire de 2 équipes.'),
          },
          steps: [
            step(`Dans une poule : ${Co(m, 2)} = ${C(m, 2)} matchs.`, 'combinaison'),
            step(`${p} poules : ${p} × ${C(m, 2)} = <b>${answer}</b>.`),
          ],
          tip: 'Découpe en poules → dénombre une poule, puis multiplie.',
        },
      };
    }
    const n = r.int(4, 20);
    const ordered = variant !== 'simple';
    const answer = ordered ? n * (n - 1) : C(n, 2);
    const statement =
      variant === 'simple'
        ? `Dans un championnat, <b>${n} équipes</b> se rencontrent chacune <b>une seule fois</b>.<br>Combien de matchs sont joués ?`
        : variant === 'aller-retour'
          ? `Dans un championnat, <b>${n} équipes</b> se rencontrent en <b>matchs aller et retour</b> (chaque équipe reçoit une fois chacune des autres).<br>Combien de matchs sont joués ?`
          : `Dans un groupe de <b>${n} amis</b>, chacun envoie <b>un SMS à chacun des autres</b>.<br>Combien de SMS sont envoyés au total ?`;
    return {
      statement,
      answer,
      params: { kind: ordered ? 'ordonne' : 'simple', n },
      distractors: ordered
        ? [
            { value: C(n, 2), trap: variant === 'sms' ? 'Un SMS de A vers B n’est pas un SMS de B vers A : on ne divise pas par 2.' : 'Oubli des matchs retour.' },
            { value: n * n, trap: 'Personne ne s’envoie de message / ne joue contre soi-même.' },
            { value: 2 * n, trap: null },
            { value: (n - 1) * (n - 1), trap: null },
          ]
        : [
            { value: n * (n - 1), trap: 'Chaque match compté deux fois (aller-retour).' },
            { value: n * n, trap: 'Une équipe ne joue pas contre elle-même.' },
            { value: C(n + 1, 2), trap: 'n(n+1)/2 : une équipe de trop.' },
            { value: n - 1, trap: 'Seulement les matchs d’une équipe.' },
          ],
      correction: {
        family: ordered ? 'arrangement' : 'combinaison',
        method: {
          repetition: no('On ne joue pas contre soi-même.'),
          ordre: ordered
            ? yes(variant === 'sms' ? 'A→B et B→A sont deux SMS différents.' : 'Le match à domicile de A contre B ≠ le match à domicile de B contre A.')
            : no('A–B et B–A sont le même match.'),
          tous: no('Chaque match concerne 2 équipes.'),
        },
        steps: ordered
          ? [step(`Couples ordonnés (émetteur, destinataire) : ${Ar(n, 2)} = ${n} × ${n - 1} = <b>${N(answer)}</b>.`, 'arrangement')]
          : [step(`Paires d’équipes : ${Co(n, 2)} = ${n} × ${n - 1} / 2 = <b>${N(answer)}</b>.`, 'combinaison')],
        tip: 'Match simple / poignée de main → C(n, 2). Aller-retour / message envoyé → A(n, 2) = n(n−1).',
      },
    };
  },
};

export const TYPES = [
  puissanceCode,
  puissanceQcm,
  puissanceRepartition,
  puissanceParties,
  factorielleRangement,
  arrangementPodium,
  arrangementPostes,
  arrangementChiffres,
  combinaisonComite,
  combinaisonTirage,
  combinaisonPoignees,
  combinaisonMixte,
  combinaisonChemins,
  combinaisonGeometrie,
  anagramme,
  specialTableRonde,
  specialAuMoinsUn,
  specialCoteACote,
  specialMatchs,
];
