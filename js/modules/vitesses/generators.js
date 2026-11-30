// Générateurs du module « Vitesses, distances, débits ».
// Durées en minutes (format « duree »), heures en minutes depuis minuit (format « heure »).
import { F } from '../../core/frac.js';
import { lcm } from '../../core/frac.js';
import { step, N, U, D, H, retry, dec, FMT } from '../../core/gen.js';

const KMH = FMT.unit('km/h');
const KM = FMT.unit('km');

/** « 1,75 h lu comme 1 h 75 min » : durée erronée (en minutes) ou null */
function confusion(tmin) {
  const d = dec(F(tmin, 60), 2);
  if (d === null || Number.isInteger(d)) return null;
  const h = Math.floor(d);
  return h * 60 + Math.round((d - h) * 100);
}
/** durée en heures décimales, écrite à la française */
const hdec = (tmin) => {
  const f = F(tmin, 60);
  const d = f.toDecimal(4);
  return d !== null ? N(d, 4) : f.toString();
};
/** heures « lues » à tort : 2 h 15 → 2,15 */
const misread = (tmin) => Math.floor(tmin / 60) + (tmin % 60) / 100;

const VEHICLES = [
  { s: 'Un train', il: 'il', speeds: [80, 90, 100, 120, 140, 150, 160, 180, 200, 240, 300] },
  { s: 'Une voiture', il: 'elle', speeds: [40, 50, 60, 70, 80, 90, 100, 110, 120, 130] },
  { s: 'Un cycliste', il: 'il', speeds: [12, 15, 16, 18, 20, 24, 25, 30] },
  { s: 'Un camion', il: 'il', speeds: [50, 60, 70, 75, 80, 90] },
];
const MINUTES = [10, 12, 15, 20, 24, 30, 36, 40, 45, 48, 50];

// ---------------------------------------------------------------------------
// 1. Distance, vitesse, temps
// ---------------------------------------------------------------------------

const vitDvt = {
  id: 'vit-dvt',
  label: 'Distance, vitesse, temps',
  family: 'dvt',
  generate(r) {
    const variant = r.pick(['distance', 'temps', 'vitesse']);
    const veh = r.pick(VEHICLES);
    const { v, t } = retry(() => {
      const v = r.pick(veh.speeds);
      const t = 60 * r.int(0, 3) + r.pick(MINUTES);
      return (v * t) % 60 === 0 && t >= 20 ? { v, t } : null;
    });
    const d = (v * t) / 60;
    const h = Math.floor(t / 60);

    if (variant === 'distance') {
      const distractors = [{ value: v * misread(t), trap: `${D(t)} ≠ ${N(misread(t))} h : ${t % 60} min = ${N((t % 60) / 60, 4)} h.` }];
      if (h > 0) distractors.push({ value: v * h, trap: 'Tu as oublié les minutes.' });
      distractors.push({ value: (v * t) / 100, trap: 'Tu as divisé les minutes par 100 au lieu de 60.' });
      distractors.push({ value: 2 * d, trap: null });
      return {
        statement: `${veh.s} roule à <b>${U(v, 'km/h')}</b> pendant <b>${D(t)}</b>.<br>Quelle distance parcourt-${veh.il} ?`,
        answer: d,
        format: KM,
        params: { kind: 'distance', v, t },
        distractors,
        correction: {
          family: 'dvt',
          recognize: 'On connaît la vitesse et la durée : d = v × t, avec t en heures.',
          steps: [
            step(`Durée en heures : ${D(t)} = ${hdec(t)} h.`, 'conversion'),
            step(`d = ${N(v)} × ${hdec(t)} = <b>${U(d, 'km')}</b>.`, 'dvt'),
          ],
          fast: `En ${D(t)} on fait ${N(t)}/60 de ${N(v)} km : ${N(v / 60, 4)} km par minute × ${t} = ${N(d)} km.`,
        },
      };
    }

    if (variant === 'temps') {
      const distractors = [];
      const c = confusion(t);
      if (c) distractors.push({ value: c, trap: `${hdec(t)} h ne fait pas ${D(c)} : la partie décimale se multiplie par 60.` });
      distractors.push({ value: Math.round((d / v) * 100), trap: 'Tu as converti les heures en minutes en multipliant par 100 au lieu de 60.' });
      distractors.push({ value: t + 60, trap: null });
      distractors.push({ value: Math.round((v / d) * 60), trap: 'Rapport inversé : t = d / v (et non v / d).' });
      return {
        statement: `${veh.s} parcourt <b>${U(d, 'km')}</b> à la vitesse constante de <b>${U(v, 'km/h')}</b>.<br>Combien de temps dure le trajet ?`,
        answer: t,
        format: FMT.duree(),
        params: { kind: 'temps', v, d },
        distractors,
        correction: {
          family: 'dvt',
          recognize: 'On connaît la distance et la vitesse : t = d / v.',
          steps: [
            step(`t = ${N(d)} / ${N(v)} = ${hdec(t)} h.`, 'dvt'),
            step(`${hdec(t)} h = ${h} h + ${N(t / 60 - h, 4)} × 60 min = <b>${D(t)}</b>.`, 'conversion'),
          ],
          tip: 'Partie décimale × 60 : 0,25 h = 15 min ; 0,4 h = 24 min ; 0,75 h = 45 min.',
        },
      };
    }

    const distractors = [{ value: d / misread(t), trap: `${D(t)} ≠ ${N(misread(t))} h : ${t % 60} min = ${N((t % 60) / 60, 4)} h.` }];
    if (h > 0) distractors.push({ value: d / h, trap: 'Tu as oublié les minutes.' });
    distractors.push({ value: d / t, trap: 'Tu as divisé par des minutes : on obtient des km par minute, pas des km/h.' });
    distractors.push({ value: (d * t) / 60, trap: 'Tu as multiplié au lieu de diviser.' });
    return {
      statement: `${veh.s} parcourt <b>${U(d, 'km')}</b> en <b>${D(t)}</b>.<br>Quelle est sa vitesse moyenne ?`,
      answer: v,
      format: KMH,
      params: { kind: 'vitesse', d, t },
      distractors,
      correction: {
        family: 'dvt',
        recognize: 'On connaît la distance et la durée : v = d / t, avec t en heures.',
        steps: [step(`${D(t)} = ${hdec(t)} h.`, 'conversion'), step(`v = ${N(d)} / ${hdec(t)} = <b>${U(v, 'km/h')}</b>.`, 'dvt')],
        fast: `En minutes : ${N(d)} km en ${t} min → × 60 / ${t} : ${N(d)} × 60 / ${t} = ${N(v)} km/h.`,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 2. Conversions
// ---------------------------------------------------------------------------

const HDEC = [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.7, 0.75, 0.8, 0.9, 1.2, 1.25, 1.4, 1.5, 1.6, 1.75, 1.8, 2.2, 2.4, 2.6, 2.75, 2.8, 3.3, 3.4, 3.75];

const vitConversion = {
  id: 'vit-conversion',
  label: 'Conversions (km/h, m/s, heures décimales)',
  family: 'conversion',
  generate(r) {
    const variant = r.pick(['kmh2ms', 'ms2kmh', 'h2min', 'min2h']);
    if (variant === 'kmh2ms') {
      const v = 18 * r.int(1, 12);
      return {
        statement: `Une moto roule à <b>${U(v, 'km/h')}</b>.<br>Quelle est sa vitesse en mètres par seconde ?`,
        answer: v / 3.6,
        format: FMT.unit('m/s'),
        params: { kind: 'kmh2ms', v },
        distractors: [
          { value: v * 3.6, trap: 'Tu as multiplié par 3,6 : pour passer des km/h aux m/s, on <b>divise</b> par 3,6.' },
          { value: (v * 1000) / 60, trap: 'Tu as obtenu des mètres par <b>minute</b> (÷ 60 au lieu de ÷ 3 600).' },
          { value: v / 60, trap: 'Tu as seulement divisé par 60 (oubli des mètres).' },
          { value: v / 10, trap: null },
        ],
        correction: {
          family: 'conversion',
          recognize: '1 km/h = 1 000 m / 3 600 s = 1/3,6 m/s.',
          steps: [step(`${N(v)} km/h = ${N(v)} × 1 000 m / 3 600 s = ${N(v)} ÷ 3,6 = <b>${U(v / 3.6, 'm/s')}</b>.`, 'conversion')],
          fast: '÷ 3,6 = ÷ 36 × 10 ; ou retiens : 36 km/h = 10 m/s, 72 km/h = 20 m/s, 90 km/h = 25 m/s, 108 km/h = 30 m/s.',
        },
      };
    }
    if (variant === 'ms2kmh') {
      const w = r.int(2, 45);
      return {
        statement: `Un sprinteur court à <b>${U(w, 'm/s')}</b>.<br>À combien de km/h cela correspond-il ?`.replace('Un sprinteur court', w > 15 ? 'Un guépard court' : 'Un sprinteur court'),
        answer: w * 3.6,
        format: KMH,
        params: { kind: 'ms2kmh', w },
        distractors: [
          { value: w / 3.6, trap: 'Tu as divisé par 3,6 : des m/s aux km/h, on <b>multiplie</b> par 3,6.' },
          { value: w * 60, trap: 'Tu as multiplié par 60 seulement (m/min).' },
          { value: w * 36, trap: 'Erreur de virgule : c’est × 3,6.' },
          { value: w * 6, trap: null },
        ],
        correction: {
          family: 'conversion',
          recognize: '1 m/s = 3 600 m/h = 3,6 km/h.',
          steps: [step(`${N(w)} m/s × 3,6 = <b>${U(w * 3.6, 'km/h')}</b>.`, 'conversion')],
          fast: `× 3,6 = × 4 − × 0,4 : ${N(w)} × 4 = ${N(4 * w)}, moins ${N(w * 0.4)} → ${N(w * 3.6)}.`,
        },
      };
    }
    if (variant === 'h2min') {
      const x = r.pick(HDEC);
      const m = Math.round(x * 60);
      const ctx = r.pick([`Un trajet dure <b>${N(x)} h</b>.`, `Un vol est annoncé pour une durée de <b>${N(x)} h</b>.`, `Un logiciel estime une tâche à <b>${N(x)} heure${x >= 2 ? 's' : ''}</b>.`]);
      return {
        statement: `${ctx}<br>Combien de temps cela représente-t-il en heures et minutes ?`,
        answer: m,
        format: FMT.duree(),
        params: { kind: 'h2min', x },
        distractors: [
          { value: confusion(m), trap: `La partie décimale n’est pas un nombre de minutes : 0,${String(x).split('.')[1]} h = ${N((x - Math.floor(x)) * 60)} min.` },
          { value: Math.round(x * 100), trap: 'Tu as multiplié par 100 au lieu de 60.' },
          { value: m + 10, trap: null },
          { value: Math.floor(x) * 60 + Math.round((x - Math.floor(x)) * 10), trap: 'Tu as pris le chiffre des dixièmes comme un nombre de minutes.' },
        ],
        correction: {
          family: 'conversion',
          recognize: 'Une heure = 60 minutes : la partie décimale se multiplie par 60.',
          steps: [step(`${N(x)} h = ${Math.floor(x)} h + ${N(x - Math.floor(x), 4)} × 60 min = <b>${D(m)}</b>.`, 'conversion')],
          tip: '0,1 h = 6 min, donc 0,7 h = 42 min, 0,25 h = 15 min, 0,75 h = 45 min.',
        },
      };
    }
    const h = r.int(0, 3);
    const mm = r.pick([6, 12, 15, 18, 24, 30, 36, 42, 45, 48, 54]);
    const t = 60 * h + mm;
    return {
      statement: `Un trajet dure <b>${D(t)}</b>.<br>Combien cela fait-il en heures décimales ?`,
      answer: t / 60,
      format: FMT.unit('h'),
      params: { kind: 'min2h', t },
      distractors: [
        { value: misread(t), trap: `${D(t)} ≠ ${N(misread(t))} h : ${mm} min = ${N(mm / 60, 4)} h.` },
        { value: t / 100, trap: 'Tu as divisé les minutes par 100 au lieu de 60.' },
        { value: h + mm / 10, trap: null },
        { value: h + 60 / mm / 10, trap: null },
      ],
      correction: {
        family: 'conversion',
        recognize: 'Pour passer des minutes aux heures, on divise par 60.',
        steps: [step(`${mm} min = ${mm}/60 h = ${N(mm / 60, 4)} h, donc ${D(t)} = <b>${N(t / 60, 4)} h</b>.`, 'conversion')],
        tip: '6 min = 0,1 h ; 12 min = 0,2 h ; 15 min = 0,25 h ; 45 min = 0,75 h.',
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 3. Vitesse moyenne
// ---------------------------------------------------------------------------

/** couples (v1, v2) dont la moyenne harmonique tombe juste au dixième */
const HARMO = [];
for (let a = 10; a <= 150; a += 5) {
  for (let b = 10; b <= 150; b += 5) {
    if (a === b) continue;
    const h = dec(F(2 * a * b, a + b), 1);
    if (h !== null && lcm(a, b) <= 600) HARMO.push([a, b]);
  }
}

const vitMoyenne = {
  id: 'vit-moyenne',
  label: 'Vitesse moyenne (aller-retour, étapes)',
  family: 'moyenne',
  generate(r) {
    const variant = r.pick(['allerRetour', 'allerRetour', 'etapes', 'tempsEgaux', 'retour']);
    const [v1, v2] = r.pick(HARMO);
    const harmo = dec(F(2 * v1 * v2, v1 + v2), 1);
    const city = r.pick(['Lyon et Annecy', 'Paris et Rouen', 'Lille et Arras', 'Nantes et Angers', 'Bordeaux et Arcachon', 'Toulouse et Albi']);

    if (variant === 'allerRetour') {
      return {
        statement: `Pour faire l’aller-retour entre ${city}, Sami roule à <b>${U(v1, 'km/h')}</b> à l’aller et à <b>${U(v2, 'km/h')}</b> au retour.<br>Quelle est sa vitesse moyenne sur l’ensemble du trajet ?`,
        answer: harmo,
        format: KMH,
        params: { kind: 'allerRetour', v1, v2 },
        distractors: [
          { value: (v1 + v2) / 2, trap: 'La moyenne simple des vitesses ne marche que si les <b>durées</b> sont égales ; ici ce sont les distances qui le sont, et on roule plus longtemps à la vitesse lente.' },
          { value: (v1 * v1 + v2 * v2) / (v1 + v2), trap: 'Tu as pondéré par les vitesses au lieu des temps.' },
          { value: v1 + v2, trap: 'Tu as additionné les vitesses.' },
          { value: Math.abs(v1 - v2), trap: null },
        ],
        correction: {
          family: 'moyenne',
          recognize: 'Même distance à l’aller et au retour, à des vitesses différentes : v<sub>moy</sub> = distance totale / temps total (moyenne harmonique).',
          steps: [
            step(`Prenons une distance aller de ${N(lcm(v1, v2))} km (multiple commode de ${v1} et ${v2}).`),
            step(`Aller : ${N(lcm(v1, v2) / v1, 4)} h ; retour : ${N(lcm(v1, v2) / v2, 4)} h ; total ${N(lcm(v1, v2) / v1 + lcm(v1, v2) / v2, 4)} h pour ${N(2 * lcm(v1, v2))} km.`, 'dvt'),
            step(`v<sub>moy</sub> = ${N(2 * lcm(v1, v2))} / ${N(lcm(v1, v2) / v1 + lcm(v1, v2) / v2, 4)} = <b>${U(harmo, 'km/h')}</b>.`, 'moyenne'),
          ],
          fast: `Formule : 2 v₁ v₂ / (v₁ + v₂) = 2 × ${v1} × ${v2} / ${v1 + v2} = ${N(harmo)}.`,
          tip: 'La vitesse moyenne d’un aller-retour est toujours inférieure à la moyenne des deux vitesses.',
        },
      };
    }

    if (variant === 'retour') {
      const [go, back] = r.chance() ? [v1, v2] : [v2, v1];
      return {
        statement: `Nora fait l’aller entre ${city} à <b>${U(go, 'km/h')}</b>. À quelle vitesse doit-elle faire le retour pour que sa vitesse moyenne sur l’aller-retour soit de <b>${U(harmo, 'km/h')}</b> ?`,
        answer: back,
        format: KMH,
        params: { kind: 'retour', go, vm: harmo },
        distractors: [
          { value: 2 * harmo - go, trap: 'Moyenne simple : faux, car les durées de l’aller et du retour sont différentes.' },
          { value: harmo, trap: 'Ce serait vrai seulement si l’aller était déjà à cette vitesse.' },
          { value: (go + harmo) / 2, trap: null },
          { value: go + harmo, trap: null },
        ],
        correction: {
          family: 'moyenne',
          recognize: 'Vitesse moyenne sur un aller-retour : on raisonne sur les temps, pas sur les vitesses.',
          steps: [
            step(`Prenons un aller de L = ${N(lcm(go, back))} km : il dure ${N(lcm(go, back))} / ${go} = ${N(lcm(go, back) / go, 4)} h.`, 'dvt'),
            step(`Pour ${N(2 * lcm(go, back))} km à ${N(harmo)} km/h de moyenne, il faut ${N((2 * lcm(go, back)) / harmo, 4)} h au total.`, 'moyenne'),
            step(`Il reste ${N((2 * lcm(go, back)) / harmo - lcm(go, back) / go, 4)} h pour ${N(lcm(go, back))} km → v = <b>${U(back, 'km/h')}</b>.`, 'dvt'),
          ],
          fast: 'Teste les réponses avec 2 v₁ v₂ / (v₁ + v₂).',
        },
      };
    }

    if (variant === 'tempsEgaux') {
      const hh = r.pick([1, 2, 3]);
      return {
        statement: `Un camion roule <b>${hh} h</b> à <b>${U(v1, 'km/h')}</b>, puis <b>${hh} h</b> à <b>${U(v2, 'km/h')}</b>.<br>Quelle est sa vitesse moyenne sur l’ensemble du trajet ?`,
        answer: (v1 + v2) / 2,
        format: KMH,
        params: { kind: 'tempsEgaux', v1, v2, hh },
        distractors: [
          { value: harmo, trap: 'La formule 2v₁v₂/(v₁+v₂) vaut pour des <b>distances</b> égales ; ici les <b>durées</b> sont égales.' },
          { value: v1 + v2, trap: 'Tu as additionné les vitesses.' },
          { value: hh * (v1 + v2), trap: 'C’est la distance totale, pas la vitesse.' },
          { value: Math.abs(v1 - v2), trap: null },
        ],
        correction: {
          family: 'moyenne',
          recognize: 'Durées égales : la vitesse moyenne est la moyenne simple des vitesses.',
          steps: [
            step(`Distance : ${hh} × ${v1} + ${hh} × ${v2} = ${N(hh * (v1 + v2))} km en ${2 * hh} h.`, 'dvt'),
            step(`v<sub>moy</sub> = ${N(hh * (v1 + v2))} / ${2 * hh} = <b>${U((v1 + v2) / 2, 'km/h')}</b>.`, 'moyenne'),
          ],
        },
      };
    }

    // étapes de durées différentes
    const { t1, t2 } = retry(() => {
      const t1 = r.pick([30, 45, 60, 90, 120, 150, 180]);
      const t2 = r.pick([15, 30, 45, 60, 90, 120]);
      if (t1 === t2 || (v1 * t1) % 60 || (v2 * t2) % 60) return null;
      const vm = dec(F(v1 * t1 + v2 * t2, t1 + t2), 1);
      return vm !== null && vm !== (v1 + v2) / 2 ? { t1, t2 } : null;
    });
    const d1 = (v1 * t1) / 60;
    const d2 = (v2 * t2) / 60;
    const vm = dec(F(v1 * t1 + v2 * t2, t1 + t2), 1);
    return {
      statement: `Une cycliste parcourt <b>${U(d1, 'km')}</b> à <b>${U(v1, 'km/h')}</b>, puis <b>${U(d2, 'km')}</b> à <b>${U(v2, 'km/h')}</b>.<br>Quelle est sa vitesse moyenne sur l’ensemble du parcours ?`.replace('Une cycliste', v1 > 30 || v2 > 30 ? 'Une conductrice' : 'Une cycliste'),
      answer: vm,
      format: KMH,
      params: { kind: 'etapes', d1, v1, d2, v2 },
      distractors: [
        { value: (v1 + v2) / 2, trap: 'Moyenne simple des vitesses : faux, les deux étapes ne durent pas le même temps.' },
        { value: (d1 * v1 + d2 * v2) / (d1 + d2), trap: 'Tu as pondéré par les distances : il faut pondérer par les <b>durées</b>.' },
        { value: harmo, trap: 'Formule de l’aller-retour : elle suppose deux distances égales.' },
        { value: (d1 + d2) / 2, trap: null },
      ],
      correction: {
        family: 'moyenne',
        recognize: 'Plusieurs étapes : v<sub>moy</sub> = distance totale / temps total.',
        steps: [
          step(`Étape 1 : ${N(d1)} / ${v1} = ${D(t1)} ; étape 2 : ${N(d2)} / ${v2} = ${D(t2)}.`, 'dvt'),
          step(`Total : ${N(d1 + d2)} km en ${D(t1 + t2)}${(t1 + t2) % 60 ? ` = ${hdec(t1 + t2)} h` : ''}.`),
          step(`v<sub>moy</sub> = ${N(d1 + d2)} / ${hdec(t1 + t2)} = <b>${U(vm, 'km/h')}</b>.`, 'moyenne'),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Croisement et rattrapage
// ---------------------------------------------------------------------------

const CROISE_T = [30, 36, 40, 45, 48, 60, 72, 75, 80, 90, 96, 100, 105, 120, 135, 150, 180];

const vitCroisement = {
  id: 'vit-croisement',
  label: 'Croisement et rattrapage',
  family: 'relatif',
  generate(r) {
    const variant = r.pick(['croiseTemps', 'croiseHeure', 'croiseDistance', 'rattrapageTemps', 'rattrapageDistance']);

    if (variant.startsWith('croise')) {
      const { v1, v2, t } = retry(() => {
        const v1 = 10 * r.int(4, 15);
        const v2 = 10 * r.int(4, 15);
        const t = r.pick(CROISE_T);
        return v1 !== v2 && ((v1 + v2) * t) % 60 === 0 && (v1 * t) % 60 === 0 ? { v1, v2, t } : null;
      });
      const Dist = ((v1 + v2) * t) / 60;
      const [A, B] = r.pick([['Paris', 'Lyon'], ['Lille', 'Bruxelles'], ['Rennes', 'Nantes'], ['Metz', 'Nancy'], ['Nice', 'Marseille']]);
      const intro = `Deux villes A (${A}) et B (${B}) sont distantes de <b>${U(Dist, 'km')}</b>. Une voiture part de A vers B à <b>${U(v1, 'km/h')}</b> ; au même moment, une autre part de B vers A à <b>${U(v2, 'km/h')}</b>.`;
      const recognize = 'Deux mobiles qui vont l’un vers l’autre : la distance qui les sépare diminue de v₁ + v₂ chaque heure.';
      const s1 = step(`Vitesse de rapprochement : ${v1} + ${v2} = ${v1 + v2} km/h.`, 'relatif');
      const s2 = step(`Durée avant le croisement : ${N(Dist)} / ${v1 + v2} = ${hdec(t)} h = ${D(t)}.`, 'dvt');
      if (variant === 'croiseTemps') {
        return {
          statement: `${intro}<br>Au bout de combien de temps se croisent-elles ?`,
          answer: t,
          format: FMT.duree(),
          params: { kind: 'croiseTemps', Dist, v1, v2 },
          distractors: [
            { value: (Dist * 60) / Math.abs(v1 - v2), trap: 'Tu as soustrait les vitesses : quand on va l’un vers l’autre, les distances parcourues s’additionnent.' },
            { value: (Dist * 60) / v1, trap: 'C’est le temps qu’il faudrait à la première voiture pour faire tout le trajet seule.' },
            { value: 2 * t, trap: 'Tu as divisé par la moyenne des vitesses au lieu de leur somme.' },
            { value: confusion(t), trap: `${hdec(t)} h n’est pas ${confusion(t) ? D(confusion(t)) : ''} : la partie décimale se multiplie par 60.` },
          ],
          correction: { family: 'relatif', recognize, steps: [s1, step(`t = ${N(Dist)} / ${v1 + v2} = ${hdec(t)} h = <b>${D(t)}</b>.`, 'dvt')] },
        };
      }
      if (variant === 'croiseHeure') {
        const h0 = 5 * r.int(72, 180); // entre 6 h et 15 h
        return {
          statement: `${intro.replace('au même moment', `au même moment (à ${H(h0)})`)}<br>À quelle heure se croisent-elles ?`,
          answer: h0 + t,
          format: FMT.heure(),
          params: { kind: 'croiseHeure', Dist, v1, v2, h0 },
          distractors: [
            { value: h0 + Math.round((Dist * 60) / Math.abs(v1 - v2)), trap: 'Tu as soustrait les vitesses au lieu de les additionner.' },
            { value: h0 + (confusion(t) ?? t + 15), trap: confusion(t) ? 'La partie décimale des heures se multiplie par 60, ce ne sont pas des minutes.' : null },
            { value: h0 + 2 * t, trap: 'Tu as divisé par la moyenne des vitesses au lieu de leur somme.' },
            { value: h0 + Math.round((Dist * 60) / v1), trap: 'C’est l’heure d’arrivée de la première voiture en B.' },
          ],
          correction: { family: 'relatif', recognize, steps: [s1, s2, step(`Heure : ${H(h0)} + ${D(t)} = <b>${H(h0 + t)}</b>.`, 'horaire')] },
        };
      }
      const d1 = (v1 * t) / 60;
      return {
        statement: `${intro}<br>À quelle distance de A se croisent-elles ?`,
        answer: d1,
        format: KM,
        params: { kind: 'croiseDistance', Dist, v1, v2 },
        distractors: [
          { value: Dist / 2, trap: 'Elles ne se croisent au milieu que si elles roulent à la même vitesse.' },
          { value: Dist - d1, trap: 'C’est la distance depuis B.' },
          { value: (Dist * v1) / Math.abs(v1 - v2), trap: 'Tu as soustrait les vitesses.' },
          { value: v1 * misread(t), trap: 'Erreur de conversion de la durée en heures.' },
        ],
        correction: {
          family: 'relatif',
          recognize,
          steps: [s1, s2, step(`Distance parcourue depuis A : ${v1} × ${hdec(t)} = <b>${U(d1, 'km')}</b>.`, 'dvt')],
          fast: `Les distances sont proportionnelles aux vitesses : ${N(Dist)} × ${v1}/${v1 + v2} = ${N(d1)} km.`,
        },
      };
    }

    // rattrapage
    const { v1, v2, delta, t } = retry(() => {
      const v1 = r.pick([10, 12, 15, 18, 20, 24, 30, 40, 50, 60, 80]);
      const v2 = r.pick([20, 30, 40, 45, 50, 60, 80, 90, 100, 120]);
      const delta = r.pick([15, 20, 30, 40, 45, 60, 90, 120]);
      if (v2 <= v1 || (v1 * delta) % 60) return null;
      const t = (v1 * delta) / (v2 - v1);
      return Number.isInteger(t) && (v2 * t) % 60 === 0 && t >= 10 && t <= 300 ? { v1, v2, delta, t } : null;
    });
    const head = (v1 * delta) / 60;
    const [who1, who2] = v1 <= 30 ? ['un cycliste', 'une voiture'] : ['un camion', 'une voiture'];
    const intro = `${who1[0].toUpperCase() + who1.slice(1)} part de Tours à <b>${U(v1, 'km/h')}</b>. <b>${D(delta)}</b> plus tard, ${who2} part du même endroit, sur la même route et dans le même sens, à <b>${U(v2, 'km/h')}</b>.`;
    const recognize = 'Deux mobiles dans le même sens : l’écart se réduit de v₂ − v₁ chaque heure.';
    const steps = [
      step(`Avance prise par le premier : ${v1} × ${hdec(delta)} = ${N(head)} km.`, 'dvt'),
      step(`Vitesse de rapprochement : ${v2} − ${v1} = ${v2 - v1} km/h.`, 'relatif'),
      step(`Temps de rattrapage : ${N(head)} / ${v2 - v1} = ${hdec(t)} h = ${D(t)}.`, 'dvt'),
    ];
    if (variant === 'rattrapageTemps') {
      return {
        statement: `${intro}<br>Combien de temps après son départ ${who2} rattrape-t-elle ${who1} ?`,
        answer: t,
        format: FMT.duree(),
        params: { kind: 'rattrapageTemps', v1, v2, delta },
        distractors: [
          { value: (head * 60) / (v1 + v2), trap: 'Tu as additionné les vitesses : dans le même sens, on les soustrait.' },
          { value: (head * 60) / v2, trap: 'Tu as oublié que le premier continue d’avancer.' },
          { value: t + delta, trap: 'C’est le temps écoulé depuis le départ du premier.' },
          { value: delta, trap: null },
        ],
        correction: { family: 'relatif', recognize, steps: [...steps.slice(0, 2), step(`Temps de rattrapage : ${N(head)} / ${v2 - v1} = ${hdec(t)} h = <b>${D(t)}</b>.`, 'dvt')] },
      };
    }
    const dist = (v2 * t) / 60;
    return {
      statement: `${intro}<br>À quelle distance de Tours ${who2} rattrape-t-elle ${who1} ?`,
      answer: dist,
      format: KM,
      params: { kind: 'rattrapageDistance', v1, v2, delta },
      distractors: [
        { value: head, trap: 'C’est l’avance du premier au moment du second départ.' },
        { value: (v1 * t) / 60, trap: 'C’est la distance parcourue par le premier pendant le rattrapage seulement.' },
        { value: (v2 * (t + delta)) / 60, trap: 'Tu as compté la durée depuis le départ du premier pour le second.' },
        { value: (head * v2) / (v1 + v2), trap: 'Tu as additionné les vitesses.' },
      ],
      correction: { family: 'relatif', recognize, steps: [...steps, step(`Distance : ${v2} × ${hdec(t)} = <b>${U(dist, 'km')}</b>.`, 'dvt')] },
    };
  },
};

// ---------------------------------------------------------------------------
// 5. Courant, vent, tapis roulant
// ---------------------------------------------------------------------------

const vitCourant = {
  id: 'vit-courant',
  label: 'Courant, vent et tapis roulant',
  family: 'courant',
  generate(r) {
    const variant = r.pick(['dureeAR', 'courant', 'propre', 'tapis']);
    if (variant === 'dureeAR') {
      const { vb, c, Dist } = retry(() => {
        const vb = r.int(8, 30);
        const c = r.int(1, Math.min(8, vb - 3));
        const Dist = r.int(4, 90);
        const ok = (Dist * 60) % (vb + c) === 0 && (Dist * 60) % (vb - c) === 0;
        return ok ? { vb, c, Dist } : null;
      });
      const td = (Dist * 60) / (vb + c);
      const tu = (Dist * 60) / (vb - c);
      return {
        statement: `Un bateau avance à <b>${U(vb, 'km/h')}</b> en eau calme. Il descend une rivière dont le courant est de <b>${U(c, 'km/h')}</b> sur <b>${U(Dist, 'km')}</b>, puis remonte jusqu’à son point de départ.<br>Combien de temps dure l’aller-retour ?`,
        answer: td + tu,
        format: FMT.duree(),
        params: { kind: 'dureeAR', vb, c, Dist },
        distractors: [
          { value: (2 * Dist * 60) / vb, trap: 'Le courant ne se compense pas : on perd plus de temps à le remonter qu’on n’en gagne à le descendre.' },
          { value: 2 * td, trap: 'Tu as compté deux fois la descente.' },
          { value: 2 * tu, trap: 'Tu as compté deux fois la remontée.' },
          { value: (Dist * 60) / vb, trap: 'Tu n’as compté qu’un seul trajet, sans courant.' },
        ],
        correction: {
          family: 'courant',
          recognize: 'Avec le courant on ajoute sa vitesse, contre le courant on la retire.',
          steps: [
            step(`Descente : ${vb} + ${c} = ${vb + c} km/h → ${N(Dist)} / ${vb + c} = ${D(td)}.`, 'courant'),
            step(`Remontée : ${vb} − ${c} = ${vb - c} km/h → ${N(Dist)} / ${vb - c} = ${D(tu)}.`, 'courant'),
            step(`Total : <b>${D(td + tu)}</b>.`),
          ],
        },
      };
    }
    if (variant === 'tapis') {
      const { L, w, s } = retry(() => {
        const L = 10 * r.int(4, 15);
        const w = r.pick([1, 1.2, 1.5, 2]);
        const s = r.pick([0.5, 0.8, 1, 1.5]);
        return dec(F(L * 10, Math.round((w + s) * 10)), 1) !== null && w !== s ? { L, w, s } : null;
      });
      const t = dec(F(L * 10, Math.round((w + s) * 10)), 1);
      return {
        statement: `Dans un aéroport, un tapis roulant de <b>${U(L, 'm')}</b> avance à <b>${U(s, 'm/s')}</b>. Léa marche dessus, dans le sens du tapis, à <b>${U(w, 'm/s')}</b>.<br>Combien de temps met-elle pour le parcourir ?`,
        answer: t,
        format: FMT.unit('s', { decimals: 1 }),
        params: { kind: 'tapis', L, w, s },
        distractors: [
          { value: L / w, trap: 'Tu as oublié la vitesse du tapis.' },
          { value: L / s, trap: 'C’est le temps si Léa restait immobile sur le tapis.' },
          { value: w > s ? L / (w - s) : L / ((w + s) / 2), trap: w > s ? 'Tu as soustrait les vitesses : elle marche dans le sens du tapis.' : 'Tu as pris la moyenne des vitesses au lieu de leur somme.' },
          { value: L / (w + s) / 2, trap: null },
        ],
        correction: {
          family: 'courant',
          recognize: 'Marcher sur un tapis roulant, c’est comme naviguer avec le courant : les vitesses s’additionnent.',
          steps: [
            step(`Vitesse par rapport au sol : ${N(w)} + ${N(s)} = ${N(w + s)} m/s.`, 'courant'),
            step(`t = ${N(L)} / ${N(w + s)} = <b>${U(t, 's', 1)}</b>.`, 'dvt'),
          ],
        },
      };
    }
    const vb = r.int(6, 40);
    const c = r.int(1, Math.min(10, vb - 2));
    const vd = vb + c;
    const vu = vb - c;
    const ctx = r.pick([
      ['Un bateau descend une rivière à', 'et la remonte à', '(vitesses mesurées par rapport à la rive)', 'du courant', 'du bateau en eau calme'],
      ['Un avion vole à', 'avec le vent dans le dos, et à', 'vent de face', 'du vent', 'de l’avion sans vent'],
      ['Un nageur avance à', 'dans le sens du courant, et à', 'à contre-courant', 'du courant', 'du nageur en eau calme'],
    ]);
    const k = ctx[1].startsWith('avec') ? 10 : ctx[0].startsWith('Un nageur') ? 0.1 : 1;
    const [a, b, cc, bb] = [vd * k, vu * k, c * k, vb * k];
    const unit = 'km/h';
    const statement = `${ctx[0]} <b>${U(a, unit)}</b> ${ctx[1]} <b>${U(b, unit)}</b> ${ctx[2]}.<br>Quelle est la vitesse ${variant === 'courant' ? ctx[3] : ctx[4]} ?`;
    if (variant === 'courant') {
      return {
        statement,
        answer: cc,
        format: KMH,
        params: { kind: 'courant', a, b },
        distractors: [
          { value: a - b, trap: 'Tu as oublié de diviser par 2 : l’écart a − b vaut deux fois le courant.' },
          { value: bb, trap: 'C’est la vitesse propre ((a + b)/2), pas celle du courant.' },
          { value: a + b, trap: null },
          { value: (a - b) / 4, trap: null },
        ],
        correction: {
          family: 'courant',
          recognize: 'v + c = vitesse dans le sens du courant, v − c = vitesse contre le courant.',
          steps: [step(`(v + c) − (v − c) = 2c = ${N(a)} − ${N(b)} = ${N(a - b)}.`, 'courant'), step(`c = ${N(a - b)} / 2 = <b>${U(cc, unit)}</b>.`)],
        },
      };
    }
    return {
      statement,
      answer: bb,
      format: KMH,
      params: { kind: 'propre', a, b },
      distractors: [
        { value: cc, trap: 'C’est la vitesse du courant ((a − b)/2).' },
        { value: a - b, trap: null },
        { value: a + b, trap: 'Tu as oublié de diviser par 2.' },
        { value: a, trap: 'C’est la vitesse avec le courant.' },
      ],
      correction: {
        family: 'courant',
        recognize: 'v + c et v − c : leur moyenne donne la vitesse propre v.',
        steps: [step(`(v + c) + (v − c) = 2v = ${N(a)} + ${N(b)} = ${N(a + b)}.`, 'courant'), step(`v = ${N(a + b)} / 2 = <b>${U(bb, unit)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 6. Trains, tunnels, ponts
// ---------------------------------------------------------------------------

const vitTrain = {
  id: 'vit-train',
  label: 'Trains, tunnels et ponts',
  family: 'longueur',
  generate(r) {
    const variant = r.pick(['tunnel', 'poteau', 'pont', 'croisement']);
    const k = r.int(2, 10);
    const v = 18 * k; // km/h
    const vms = 5 * k; // m/s
    const conv = step(`${N(v)} km/h = ${N(v)} ÷ 3,6 = ${N(vms)} m/s.`, 'conversion');

    if (variant === 'poteau') {
      const T = r.int(4, 20);
      const L = vms * T;
      return {
        statement: `Un train roulant à <b>${U(v, 'km/h')}</b> met <b>${U(T, 's', 0)}</b> pour passer entièrement devant un poteau.<br>Quelle est la longueur du train ?`,
        answer: L,
        format: FMT.unit('m'),
        params: { kind: 'poteau', v, T },
        distractors: [
          { value: v * T, trap: 'Tu n’as pas converti les km/h en m/s.' },
          { value: (v * T) / 60, trap: 'Tu as divisé par 60 au lieu de 3,6.' },
          { value: L / 2, trap: null },
          { value: v * T * 3.6, trap: 'Tu as multiplié par 3,6 au lieu de diviser.' },
        ],
        correction: {
          family: 'longueur',
          recognize: 'Passer devant un poteau : le train avance exactement de sa propre longueur.',
          steps: [conv, step(`L = ${N(vms)} × ${T} = <b>${U(L, 'm')}</b>.`, 'dvt')],
        },
      };
    }

    if (variant === 'croisement') {
      const { k2, L1, L2 } = retry(() => {
        const k2 = r.int(2, 10);
        const L1 = 20 * r.int(5, 20);
        const L2 = 20 * r.int(5, 20);
        return dec(F(L1 + L2, 5 * (k + k2)), 1) !== null ? { k2, L1, L2 } : null;
      });
      const v2 = 18 * k2;
      const t = dec(F(L1 + L2, 5 * (k + k2)), 1);
      return {
        statement: `Deux trains roulent en sens contraires sur des voies parallèles : le premier mesure <b>${U(L1, 'm')}</b> et roule à <b>${U(v, 'km/h')}</b>, le second mesure <b>${U(L2, 'm')}</b> et roule à <b>${U(v2, 'km/h')}</b>.<br>Combien de temps dure leur croisement (de la rencontre des locomotives à la séparation des derniers wagons) ?`,
        answer: t,
        format: FMT.unit('s', { decimals: 1 }),
        params: { kind: 'croisement', v, v2, L1, L2 },
        distractors: [
          { value: k !== k2 ? (L1 + L2) / Math.abs(vms - 5 * k2) : (L1 + L2) / vms, trap: k !== k2 ? 'Tu as soustrait les vitesses : en sens contraires, elles s’additionnent.' : 'Tu as oublié la vitesse du second train.' },
          { value: L1 / (vms + 5 * k2), trap: 'Il faut parcourir la somme des deux longueurs.' },
          { value: (L1 + L2) / (v + v2), trap: 'Tu n’as pas converti les km/h en m/s.' },
          { value: 2 * t, trap: null },
        ],
        correction: {
          family: 'longueur',
          recognize: 'Croisement de deux trains : il faut « parcourir » L₁ + L₂, à la vitesse relative v₁ + v₂.',
          steps: [
            step(`Vitesses : ${N(vms)} m/s et ${N(5 * k2)} m/s → rapprochement ${N(vms + 5 * k2)} m/s.`, 'relatif'),
            step(`Distance à couvrir : ${L1} + ${L2} = ${L1 + L2} m.`, 'longueur'),
            step(`t = ${L1 + L2} / ${N(vms + 5 * k2)} = <b>${U(t, 's', 1)}</b>.`, 'dvt'),
          ],
        },
      };
    }

    const { Lt, Lu } = retry(() => {
      const Lt = 20 * r.int(5, 20);
      const Lu = 100 * r.int(2, 20);
      return (Lt + Lu) % vms === 0 && Lu !== Lt ? { Lt, Lu } : null;
    });
    const T = (Lt + Lu) / vms;
    const what = r.pick(['un tunnel', 'un pont', 'un viaduc']);
    if (variant === 'tunnel') {
      return {
        statement: `Un train de <b>${U(Lt, 'm')}</b> roule à <b>${U(v, 'km/h')}</b> et franchit ${what} de <b>${U(Lu, 'm')}</b>.<br>Combien de temps s’écoule-t-il entre l’entrée de la locomotive et la sortie du dernier wagon ?`,
        answer: T,
        format: FMT.unit('s', { decimals: 1 }),
        params: { kind: 'tunnel', v, Lt, Lu },
        distractors: [
          { value: Lu / vms, trap: 'Tu as oublié la longueur du train : le dernier wagon doit sortir lui aussi.' },
          { value: Math.abs(Lu - Lt) / vms, trap: 'C’est la durée pendant laquelle le train est entièrement sur l’ouvrage.' },
          { value: (Lt + Lu) / v, trap: 'Tu n’as pas converti les km/h en m/s.' },
          { value: (Lt + Lu) / vms / 60, trap: null },
        ],
        correction: {
          family: 'longueur',
          recognize: 'De l’entrée de la locomotive à la sortie du dernier wagon, le train parcourt L<sub>ouvrage</sub> + L<sub>train</sub>.',
          steps: [conv, step(`Distance : ${N(Lu)} + ${N(Lt)} = ${N(Lt + Lu)} m.`, 'longueur'), step(`t = ${N(Lt + Lu)} / ${N(vms)} = <b>${U(T, 's', 1)}</b>.`, 'dvt')],
        },
      };
    }
    return {
      statement: `Un train roulant à <b>${U(v, 'km/h')}</b> met <b>${U(T, 's', 1)}</b> pour franchir entièrement ${what} de <b>${U(Lu, 'm')}</b> (de l’entrée de la locomotive à la sortie du dernier wagon).<br>Quelle est la longueur du train ?`,
      answer: Lt,
      format: FMT.unit('m'),
      params: { kind: 'pont', v, T, Lu },
      distractors: [
        { value: vms * T, trap: 'C’est la distance totale parcourue : il faut retirer la longueur de l’ouvrage.' },
        { value: vms * T + Lu, trap: 'Tu as ajouté la longueur de l’ouvrage au lieu de la retirer.' },
        { value: v * T - Lu, trap: 'Tu n’as pas converti les km/h en m/s.' },
        { value: Lt / 2, trap: null },
      ],
      correction: {
        family: 'longueur',
        recognize: 'Le train parcourt L<sub>ouvrage</sub> + L<sub>train</sub> : on en déduit L<sub>train</sub>.',
        steps: [conv, step(`Distance parcourue : ${N(vms)} × ${N(T)} = ${N(vms * T)} m.`, 'dvt'), step(`L<sub>train</sub> = ${N(vms * T)} − ${N(Lu)} = <b>${U(Lt, 'm')}</b>.`, 'longueur')],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 7. Débits et remplissage
// ---------------------------------------------------------------------------

const TIMES = [30, 40, 45, 60, 72, 75, 80, 90, 120, 150, 180, 200, 240, 300, 360, 480, 600, 720];

const vitDebit = {
  id: 'vit-debit',
  label: 'Débits, robinets et remplissage',
  family: 'debit',
  generate(r) {
    const variant = r.pick(['volume', 'deux', 'deux', 'vidange', 'second']);
    if (variant === 'volume') {
      const { V, q } = retry(() => {
        const V = 5 * r.int(2, 30);
        const q = r.pick([5, 8, 10, 12, 15, 20, 25, 40, 50]);
        const m = (V * 1000) / (60 * q);
        return Number.isInteger(m) && m >= 10 && m <= 600 ? { V, q } : null;
      });
      const m = (V * 1000) / (60 * q);
      return {
        statement: `Une piscine de <b>${U(V, 'm³')}</b> est remplie par une pompe dont le débit est de <b>${U(q, 'L/s')}</b>.<br>Combien de temps dure le remplissage ?`,
        answer: m,
        format: FMT.duree(),
        params: { kind: 'volume', V, q },
        distractors: [
          { value: (V * 1000) / (100 * q), trap: 'Tu as divisé les secondes par 100 au lieu de 60.' },
          { value: (V * 1000) / q, trap: 'Tu as obtenu des secondes et tu les as lues comme des minutes.' },
          { value: Math.round((V / q) * 60), trap: 'Oubli de la conversion 1 m³ = 1 000 L.' },
          { value: 2 * m, trap: null },
        ],
        correction: {
          family: 'debit',
          recognize: 'Durée = volume / débit, dans des unités cohérentes (1 m³ = 1 000 L).',
          steps: [
            step(`${N(V)} m³ = ${N(V * 1000)} L.`, 'conversion'),
            step(`t = ${N(V * 1000)} / ${q} = ${N((V * 1000) / q)} s = ${N((V * 1000) / q)} / 60 min = <b>${D(m)}</b>.`, 'debit'),
          ],
        },
      };
    }
    const pick2 = (cond) =>
      retry(() => {
        const a = r.pick(TIMES);
        const b = r.pick(TIMES);
        return a !== b && cond(a, b) ? [a, b] : null;
      });
    if (variant === 'deux') {
      const [a, b] = pick2((a, b) => Number.isInteger((a * b) / (a + b)));
      const T = (a * b) / (a + b);
      return {
        statement: `Un robinet remplit une cuve en <b>${D(a)}</b> ; un second robinet la remplit en <b>${D(b)}</b>.<br>Combien de temps faut-il pour la remplir avec les deux robinets ouverts ensemble ?`,
        answer: T,
        format: FMT.duree(),
        params: { kind: 'deux', a, b },
        distractors: [
          { value: (a + b) / 2, trap: 'Les temps ne se moyennent pas : ce sont les débits qui s’additionnent.' },
          { value: a + b, trap: 'Tu as additionné les temps : à deux, on va plus vite que chacun seul !' },
          { value: Math.abs(a - b), trap: 'Les temps ne se soustraient pas.' },
          { value: Math.min(a, b) / 2, trap: 'Ce serait vrai si les deux robinets avaient le même débit.' },
        ],
        correction: {
          family: 'debit',
          recognize: 'Deux robinets ensemble : on additionne les débits (fractions de cuve remplies par minute).',
          steps: [
            step(`En une minute : 1/${a} + 1/${b} = ${F(a + b, a * b).toString()} de la cuve.`, 'debit'),
            step(`T = 1 ÷ ${F(a + b, a * b).toString()} = ${T} min = <b>${D(T)}</b>.`),
          ],
          fast: `Formule : T = T₁ × T₂ / (T₁ + T₂) = ${a} × ${b} / ${a + b} = ${T} min.`,
        },
      };
    }
    if (variant === 'vidange') {
      const [a, b] = pick2((a, b) => a < b && Number.isInteger((a * b) / (b - a)) && (a * b) / (b - a) <= 1440);
      const T = (a * b) / (b - a);
      return {
        statement: `Un robinet remplit un bassin en <b>${D(a)}</b>. Par erreur, la bonde est restée ouverte : seule, elle viderait le bassin plein en <b>${D(b)}</b>.<br>Combien de temps faut-il pour remplir le bassin ?`,
        answer: T,
        format: FMT.duree(),
        params: { kind: 'vidange', a, b },
        distractors: [
          { value: (a * b) / (a + b), trap: 'Tu as additionné les débits : la bonde enlève de l’eau, il faut soustraire.' },
          { value: b - a, trap: 'Les temps ne se soustraient pas : ce sont les débits.' },
          { value: a + b, trap: null },
          { value: 2 * a, trap: null },
        ],
        correction: {
          family: 'debit',
          recognize: 'Un robinet qui remplit et une bonde qui vide : on soustrait les débits.',
          steps: [
            step(`En une minute : 1/${a} − 1/${b} = ${F(b - a, a * b).toString()} du bassin.`, 'debit'),
            step(`T = 1 ÷ ${F(b - a, a * b).toString()} = ${T} min = <b>${D(T)}</b>.`),
          ],
        },
      };
    }
    const [a, b] = pick2((a, b) => Number.isInteger((a * b) / (a + b)));
    const T = (a * b) / (a + b);
    return {
      statement: `Deux pompes ensemble vident une cave inondée en <b>${D(T)}</b>. La première, seule, mettrait <b>${D(a)}</b>.<br>Combien de temps mettrait la seconde pompe seule ?`,
      answer: b,
      format: FMT.duree(),
      params: { kind: 'second', T, a },
      distractors: [
        { value: a - T, trap: 'Les temps ne se soustraient pas : on soustrait les débits (1/T − 1/T₁).' },
        { value: 2 * T, trap: 'Ce serait vrai si les deux pompes avaient le même débit.' },
        { value: a + T, trap: null },
        { value: (a * T) / (a + T), trap: 'Tu as additionné les débits au lieu de les soustraire.' },
      ],
      correction: {
        family: 'debit',
        recognize: 'Débit de la seconde = débit total − débit de la première.',
        steps: [step(`En une minute : 1/${T} − 1/${a} = ${F(a - T, a * T).toString()}.`, 'debit'), step(`T₂ = 1 ÷ ${F(a - T, a * T).toString()} = ${b} min = <b>${D(b)}</b>.`)],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 8. Travail en commun et proportionnalité inverse
// ---------------------------------------------------------------------------

const vitTravail = {
  id: 'vit-travail',
  label: 'Travail en commun, ouvriers et machines',
  family: 'proportion',
  generate(r) {
    const variant = r.pick(['ensemble', 'ouvriers', 'ouvriers', 'machines']);
    if (variant === 'ensemble') {
      const trio = r.chance(0.3);
      const hours = trio
        ? r.pick([[2, 3, 6], [3, 6, 6], [4, 6, 12], [2, 4, 4], [3, 4, 12], [4, 5, 20], [6, 10, 15]])
        : retry(() => {
            const a = r.int(2, 12);
            const b = r.int(2, 12);
            return a !== b && ((60 * a * b) % (a + b) === 0) ? [a, b] : null;
          });
      const inv = hours.reduce((s, x) => s.add(F(1, x)), F(0));
      const T = F(60).div(inv).value();
      const names = r.sample(['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Hugo'], hours.length);
      return {
        statement: `${names.map((n, i) => `${n} repeint seul${['Alice', 'Chloé', 'Emma'].includes(n) ? 'e' : ''} un appartement en <b>${hours[i]} h</b>`).join(', ')}.<br>Combien de temps leur faut-il en travaillant ensemble ?`,
        answer: T,
        format: FMT.duree(),
        params: { kind: 'ensemble', hours },
        distractors: [
          { value: (60 * hours.reduce((s, x) => s + x, 0)) / hours.length, trap: 'La moyenne des temps ne veut rien dire : ce sont les « vitesses de travail » qui s’additionnent.' },
          { value: 60 * hours.reduce((s, x) => s + x, 0), trap: 'Tu as additionné les temps : à plusieurs, on va plus vite.' },
          { value: (60 * Math.min(...hours)) / hours.length, trap: 'Ce serait vrai si tout le monde travaillait au même rythme.' },
          { value: 2 * T, trap: null },
        ],
        correction: {
          family: 'debit',
          recognize: 'Travail en commun : chacun fait une fraction du travail par heure ; les fractions s’additionnent.',
          steps: [
            step(`En une heure : ${hours.map((x) => `1/${x}`).join(' + ')} = ${inv.toString()} du travail.`, 'debit'),
            step(`Durée : 1 ÷ ${inv.toString()} = ${inv.inv().toString()} h = <b>${D(T)}</b>.`),
          ],
        },
      };
    }
    if (variant === 'ouvriers') {
      const { n, d, m } = retry(() => {
        const n = r.int(2, 12);
        const d = r.int(2, 30);
        const m = r.int(2, 15);
        return n !== m && (n * d) % m === 0 && (n * d) / m !== d * m / n ? { n, d, m } : null;
      });
      const ans = (n * d) / m;
      return {
        statement: `<b>${n} ouvriers</b> construisent un mur en <b>${d} jours</b>. En travaillant au même rythme, combien de jours faudrait-il à <b>${m} ouvriers</b> ?`,
        answer: ans,
        format: FMT.unit('jours', { decimals: 1 }),
        params: { kind: 'ouvriers', n, d, m },
        distractors: [
          { value: (d * m) / n, trap: 'Proportionnalité directe : or plus il y a d’ouvriers, moins il faut de jours (proportionnalité inverse).' },
          { value: d + n - m, trap: 'On ne retire pas un jour par ouvrier supplémentaire.' },
          { value: n * d, trap: 'C’est le nombre total de « jours-ouvriers », pas la durée.' },
          { value: d, trap: null },
        ],
        correction: {
          family: 'proportion',
          recognize: 'Plus d’ouvriers → moins de jours : nombre d’ouvriers × durée = constante.',
          steps: [step(`Travail total : ${n} × ${d} = ${n * d} jours-ouvriers.`, 'proportion'), step(`Avec ${m} ouvriers : ${n * d} / ${m} = <b>${U(ans, 'jours', 1)}</b>.`)],
        },
      };
    }
    const { n, p, t, m, t2 } = retry(() => {
      const n = r.int(2, 8);
      const p = 10 * r.int(2, 60);
      const t = r.int(2, 8);
      const m = r.int(2, 10);
      const t2 = r.int(2, 10);
      const res = (p * m * t2) / (n * t);
      return n !== m && t !== t2 && Number.isInteger(res) ? { n, p, t, m, t2 } : null;
    });
    const ans = (p * m * t2) / (n * t);
    return {
      statement: `<b>${n} machines</b> identiques produisent <b>${N(p)} pièces</b> en <b>${t} h</b>.<br>Combien de pièces <b>${m} machines</b> produisent-elles en <b>${t2} h</b> ?`,
      answer: ans,
      format: FMT.int(),
      params: { kind: 'machines', n, p, t, m, t2 },
      distractors: [
        { value: (p * m) / n, trap: 'Tu as oublié de tenir compte de la durée.' },
        { value: (p * t2) / t, trap: 'Tu as oublié de tenir compte du nombre de machines.' },
        { value: (p * n * t2) / (m * t), trap: 'Les machines et la production sont proportionnelles (pas inversement).' },
        { value: 2 * ans, trap: null },
      ],
      correction: {
        family: 'proportion',
        recognize: 'Production proportionnelle au nombre de machines ET à la durée : on ramène à « 1 machine pendant 1 h ».',
        steps: [
          step(`1 machine en 1 h : ${N(p)} / (${n} × ${t}) = ${N(p / (n * t), 4)} pièces.`, 'proportion'),
          step(`${m} machines en ${t2} h : ${N(p / (n * t), 4)} × ${m} × ${t2} = <b>${N(ans)}</b>.`),
        ],
      },
    };
  },
};

// ---------------------------------------------------------------------------
// 9. Horaires
// ---------------------------------------------------------------------------

const vitHoraires = {
  id: 'vit-horaires',
  label: 'Horaires de départ et d’arrivée',
  family: 'horaire',
  generate(r) {
    const variant = r.pick(['arrivee', 'depart', 'pause']);
    const veh = r.pick(VEHICLES.filter((x) => x.s !== 'Un cycliste'));
    const { v, t } = retry(() => {
      const v = r.pick(veh.speeds);
      const t = 60 * r.int(0, 4) + r.pick(MINUTES);
      return (v * t) % 60 === 0 && t >= 25 ? { v, t } : null;
    });
    const d = (v * t) / 60;
    const c = confusion(t);
    const h0 = 5 * r.int(72, 180);
    const s1 = step(`Durée : ${N(d)} / ${N(v)} = ${hdec(t)} h = ${D(t)}.`, 'dvt');
    if (variant === 'depart') {
      const ha = h0 + t;
      return {
        statement: `${veh.s} doit arriver à destination à <b>${H(ha)}</b>. Le trajet fait <b>${U(d, 'km')}</b> et se fait à la vitesse moyenne de <b>${U(v, 'km/h')}</b>.<br>À quelle heure doit-${veh.il} partir ?`,
        answer: h0,
        format: FMT.heure(),
        params: { kind: 'depart', ha, d, v },
        distractors: [
          { value: ha - (c ?? t + 20), trap: c ? `${hdec(t)} h ≠ ${D(c)} : la partie décimale se multiplie par 60.` : null },
          { value: ha - Math.round((d / v) * 100), trap: 'Heures converties en minutes avec × 100 au lieu de × 60.' },
          { value: ha - t + 60, trap: null },
          { value: ha - t - 60, trap: null },
        ],
        correction: { family: 'horaire', recognize: 'Départ = arrivée − durée du trajet.', steps: [s1, step(`Départ : ${H(ha)} − ${D(t)} = <b>${H(h0)}</b>.`, 'horaire')] },
      };
    }
    const pause = variant === 'pause' ? r.pick([10, 15, 20, 25, 30, 45]) : 0;
    const arr = h0 + t + pause;
    return {
      statement: `${veh.s} part à <b>${H(h0)}</b> pour un trajet de <b>${U(d, 'km')}</b> à la vitesse moyenne de <b>${U(v, 'km/h')}</b>${pause ? `, avec une pause de <b>${pause} min</b> en route` : ''}.<br>À quelle heure arrive-t-${veh.il} ?`,
      answer: arr,
      format: FMT.heure(),
      params: { kind: variant, h0, d, v, pause },
      distractors: [
        { value: h0 + pause + (c ?? t + 20), trap: c ? `${hdec(t)} h ≠ ${D(c)} : la partie décimale se multiplie par 60.` : null },
        { value: h0 + pause + Math.round((d / v) * 100), trap: 'Heures converties en minutes avec × 100 au lieu de × 60.' },
        pause ? { value: h0 + t, trap: 'Tu as oublié la pause.' } : { value: h0 + t + 60, trap: null },
        { value: arr - 60, trap: null },
      ],
      correction: {
        family: 'horaire',
        recognize: `Arrivée = départ + durée du trajet${pause ? ' + pause' : ''}.`,
        steps: [s1, step(`Arrivée : ${H(h0)} + ${D(t)}${pause ? ` + ${pause} min` : ''} = <b>${H(arr)}</b>.`, 'horaire')],
      },
    };
  },
};

export const TYPES = [vitDvt, vitConversion, vitMoyenne, vitCroisement, vitCourant, vitTrain, vitDebit, vitTravail, vitHoraires];
