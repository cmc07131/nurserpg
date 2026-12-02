/**
 * The A&E nurse's job at an imminent normal birth. Ms Chiu conducts the birth.
 * Facts from the department note on the A&E nurse's role. Practice, not a prescription.
 */

export type Row = { key: string; label: string; value: string; range: string; ok: boolean; why: string; critical?: boolean }

export type NurseRun = {
  crowning: boolean
  perineum: boolean
  anus: boolean
  push: boolean
  contractions: boolean
  membraneRupture: boolean
  gravidaParity: boolean
  maturity: boolean
  anFollowup: boolean
  medicalHistory: boolean
  allergy: boolean
  ppe: boolean
  set: boolean
  pad: boolean
  drugOut: boolean
  bottles: boolean
  form: boolean
  explain: boolean
  consent: boolean
  time: boolean
  cord: boolean
  liquor: boolean
  shown: boolean
  birthmark: boolean
  /** Centimetres from the umbilicus. Null until the first tap. A short clamp stays until the step is redone. */
  clampCm: number | null
  palpated: boolean
  syntometrine: boolean
  /** Set if syntometrine went in before the abdomen was palpated. Stays until the step is redone. */
  drugEarly: boolean
  drugTime: boolean
  edta: boolean
  clotted: boolean
  gush: boolean
  lengthen: boolean
  fundus: boolean
  vessels: boolean
  bag: boolean
  padOn: boolean
  warm: boolean
  loss: boolean
  pulse: boolean
  stable: boolean
  ward: boolean
  specimens: boolean
  papers: boolean
  escort: boolean
}

export type Flag =
  | 'crowning'
  | 'perineum'
  | 'anus'
  | 'push'
  | 'contractions'
  | 'membraneRupture'
  | 'gravidaParity'
  | 'maturity'
  | 'anFollowup'
  | 'medicalHistory'
  | 'allergy'
  | 'ppe'
  | 'set'
  | 'pad'
  | 'drugOut'
  | 'bottles'
  | 'form'
  | 'explain'
  | 'consent'
  | 'time'
  | 'cord'
  | 'liquor'
  | 'shown'
  | 'birthmark'
  | 'palpated'
  | 'drugTime'
  | 'edta'
  | 'clotted'
  | 'gush'
  | 'lengthen'
  | 'fundus'
  | 'vessels'
  | 'bag'
  | 'padOn'
  | 'warm'
  | 'loss'
  | 'pulse'
  | 'stable'
  | 'ward'
  | 'specimens'
  | 'papers'
  | 'escort'

export function freshNurse(): NurseRun {
  return {
    crowning: false,
    perineum: false,
    anus: false,
    push: false,
    contractions: false,
    membraneRupture: false,
    gravidaParity: false,
    maturity: false,
    anFollowup: false,
    medicalHistory: false,
    allergy: false,
    ppe: false,
    set: false,
    pad: false,
    drugOut: false,
    bottles: false,
    form: false,
    explain: false,
    consent: false,
    time: false,
    cord: false,
    liquor: false,
    shown: false,
    birthmark: false,
    clampCm: null,
    palpated: false,
    syntometrine: false,
    drugEarly: false,
    drugTime: false,
    edta: false,
    clotted: false,
    gush: false,
    lengthen: false,
    fundus: false,
    vessels: false,
    bag: false,
    padOn: false,
    warm: false,
    loss: false,
    pulse: false,
    stable: false,
    ward: false,
    specimens: false,
    papers: false,
    escort: false,
  }
}

export function setFlag(r: NurseRun, key: Flag): Partial<NurseRun> | null {
  if (r[key]) return null
  return { [key]: true } as Partial<NurseRun>
}

/** The cord picture. 20 user units are 1 cm. The 2.5 cm line is where a clamp may start. */
export const CLAMP_PICTURE = { w: 240, h: 120, umbilicusX: 48, cordY: 62, pxPerCm: 20, hit: 22 }

export const MIN_CLAMP_CM = 2.5

/** Tenths, rounded down, so a tap short of 2.5 cm cannot display as 2.5. Off the cord: null. */
export function cmAt(x: number, y: number): number | null {
  const p = CLAMP_PICTURE
  if (Math.abs(y - p.cordY) > p.hit || x < p.umbilicusX || x > p.w - 6) return null
  const raw = (x - p.umbilicusX) / p.pxPerCm
  return Math.floor(raw * 10 + 1e-6) / 10
}

/** The first tap stays, including one closer than 2.5 cm, until this step is redone. */
export function chooseClamp(r: NurseRun, cm: number): Partial<NurseRun> | null {
  if (r.clampCm !== null) return null
  return { clampCm: cm }
}

/** Giving it before palpation stays a failed dose until this step is redone. */
export function giveSyntometrine(r: NurseRun): Partial<NurseRun> | null {
  if (r.syntometrine) return null
  return { syntometrine: true, drugEarly: !r.palpated }
}

export const separationCount = (r: NurseRun) => [r.gush, r.lengthen, r.fundus].filter(Boolean).length

const clampOk = (r: NurseRun) => r.clampCm !== null && r.clampCm >= MIN_CLAMP_CM

type GoalSpec = {
  label: string
  how: (r: NurseRun) => string
  ok: (r: NurseRun) => boolean
  failed?: (r: NurseRun) => boolean
  now?: (r: NurseRun) => string | undefined
}

export type Duty = {
  key: 'look' | 'ask' | 'prepare' | 'birth' | 'drug' | 'mother' | 'handover'
  title: string
  label: string
  range: string
  why: string
  lede: string
  goals: GoalSpec[]
  value: (r: NurseRun) => string
}

const said = (parts: [boolean, string][]) => {
  const on = parts.filter(([ok]) => ok).map(([, text]) => text)
  return on.length ? on.join('; ') : 'Not done'
}

export const DUTIES: readonly Duty[] = [
  {
    key: 'look',
    title: 'Look',
    label: 'Imminent signs',
    range: 'Crowning, vulval gapping with a bulging perineum, anus pouting, and an involuntary urge to push',
    why: 'Those are the signs you can see or hear. Full dilatation is not your examination, and you do not conduct the birth.',
    lede: 'You are an A&E nurse assessing a pregnant woman in the A&E resuscitation room. She says, ‘I have to push!’ Her perineum is exposed for assessment. Look closely at the picture. What sign suggests that birth is imminent?',
    goals: [
      {
        label: 'Crowning',
        ok: (r) => r.crowning,
        how: () => 'Tap the head at the vulva. It stays and does not slip back. That is crowning, and you can see it.',
      },
      {
        label: 'Vulva gaping, perineum bulging',
        ok: (r) => r.perineum,
        how: () => 'Tap the bulging perineum. The vulva is open around the head.',
      },
      {
        label: 'Anus pouting',
        ok: (r) => r.anus,
        how: () => 'Tap the pouting anus. With the other signs, the birth is imminent.',
      },
      {
        label: 'She says she has to push',
        ok: (r) => r.push,
        how: () => 'Tap what she says. An involuntary urge to push is a sign you hear. You do not examine the cervix.',
      },
    ],
    value: (r) => said([
      [r.crowning, 'crowning'],
      [r.perineum, 'vulva gaping, perineum bulging'],
      [r.anus, 'anus pouting'],
      [r.push, 'she has to push'],
    ]),
  },
  {
    key: 'ask',
    title: 'Ask',
    label: 'Rapid history',
    range: 'Contractions 1 min strong every 2 min, membranes ruptured a few minutes ago with clear fluid, G2P1, 39 weeks, AN follow-up regular and normal, GPH, NKDA',
    why: 'The short history is normal, so you prepare for a normal birth in A&E.',
    lede: 'Tap a question. She answers.',
    goals: [
      {
        label: 'Contractions',
        ok: (r) => r.contractions,
        how: () => 'Tap Contractions. 1 min strong contraction every 2 min.',
      },
      {
        label: 'Membrane Rupture',
        ok: (r) => r.membraneRupture,
        how: () => 'Tap Membrane Rupture. Few mins ago with clear fluid.',
      },
      {
        label: 'Gravida and parity',
        ok: (r) => r.gravidaParity,
        how: () => 'Tap Gravida and parity. G2P1.',
      },
      {
        label: 'Maturity',
        ok: (r) => r.maturity,
        how: () => 'Tap Maturity. 39 weeks.',
      },
      {
        label: 'AN follow-up',
        ok: (r) => r.anFollowup,
        how: () => 'Tap AN follow-up. Regular and normal.',
      },
      {
        label: 'Medical History',
        ok: (r) => r.medicalHistory,
        how: () => 'Tap Medical History. GPH.',
      },
      {
        label: 'Allergy',
        ok: (r) => r.allergy,
        how: () => 'Tap Allergy. NKDA.',
      },
    ],
    value: (r) => said([
      [r.contractions, '1 min strong every 2 min'],
      [r.membraneRupture, 'ROM a few minutes ago, clear fluid'],
      [r.gravidaParity, 'G2P1'],
      [r.maturity, '39 weeks'],
      [r.anFollowup, 'AN follow-up regular and normal'],
      [r.medicalHistory, 'GPH'],
      [r.allergy, 'NKDA'],
    ]),
  },
  {
    key: 'prepare',
    title: 'Prepare',
    label: 'Room, trolley, mother',
    range: 'PPE, sterile delivery set, chlorhexidine and a maternity pad, syntometrine 1 ml on the trolley (not given), both bottles, the BBA/BOA form, an explanation, and verbal consent. No ATT injection',
    why: 'Midwife Ms Chiu can deliver only if the trolley and Mrs Lai are ready. Syntometrine waits until a second twin is excluded.',
    lede: 'Tap the nurse for PPE. Tap Mrs Lai to explain, stay, and ask consent. Tap the trolley for the set, the pad, syntometrine, the bottles, and the form.',
    goals: [
      {
        label: 'PPE on',
        ok: (r) => r.ppe,
        how: () => 'Tap the nurse. Wash, then put on a waterproof gown, eye protection, and sterile gloves.',
      },
      {
        label: 'Sterile delivery set',
        ok: (r) => r.set,
        how: () => 'Tap the trolley. Open the sterile delivery set: two straight artery forceps, cord scissors, and two cord clamps.',
      },
      {
        label: 'Chlorhexidine and a maternity pad',
        ok: (r) => r.pad,
        how: () => 'Tap the trolley. Put chlorhexidine 0.05% out, and lay a maternity pad against the anus.',
      },
      {
        label: 'Syntometrine 1 ml on the trolley, not given',
        ok: (r) => r.drugOut,
        how: () => 'Tap the trolley. Put a syntometrine 1 ml ampoule on the trolley. Do not give it yet. There is no ATT injection.',
      },
      {
        label: 'EDTA for G6PD and a clotted bottle for TSH',
        ok: (r) => r.bottles,
        how: () => 'Tap the trolley. Set out an EDTA bottle for G6PD and a clotted bottle for TSH. You label them after the birth.',
      },
      {
        label: 'BBA/BOA form',
        ok: (r) => r.form,
        how: () => 'Tap the trolley. Get the BBA/BOA form out. A birth in A&E is written on it.',
      },
      {
        label: 'Told her the birth is here, and stayed',
        ok: (r) => r.explain,
        how: () => 'Tap Mrs Lai. Tell her the birth will happen here in A&E, and stay with her.',
      },
      {
        label: 'Verbal consent if an episiotomy is needed',
        ok: (r) => r.consent,
        how: () => 'Tap Mrs Lai. Ask verbal consent for an episiotomy if Midwife Ms Chiu needs one. You do not decide to cut.',
      },
    ],
    value: (r) => said([
      [r.ppe, 'PPE'],
      [r.set, 'delivery set'],
      [r.pad, 'chlorhexidine and a pad'],
      [r.drugOut, 'syntometrine 1 ml on the trolley'],
      [r.bottles, 'both bottles'],
      [r.form, 'BBA/BOA'],
      [r.explain, 'explained, stayed'],
      [r.consent, 'episiotomy consent'],
    ]),
  },
  {
    key: 'birth',
    title: 'Birth',
    label: 'At the birth',
    range: 'Time called, no cord around the neck, clear liquor, baby shown and the sex stated, no birthmark, clamp at least 2.5 cm from the umbilicus',
    why: 'You record what you see. The clamp leaves a stump. Midwife Ms Chiu conducts the birth.',
    lede: 'Midwife Ms Chiu delivers. You call it, show the baby, and clamp.',
    goals: [
      {
        label: 'Time of birth called',
        ok: (r) => r.time,
        how: () => 'Tap the clock and call the time of birth.',
      },
      {
        label: 'No cord around the neck',
        ok: (r) => r.cord,
        how: () => 'Look at the neck and say so. There is no cord around it.',
      },
      {
        label: 'Liquor clear',
        ok: (r) => r.liquor,
        how: () => 'Look at the liquor on the pad. It is clear.',
      },
      {
        label: 'Baby shown, sex stated',
        ok: (r) => r.shown,
        how: () => 'Turn the baby so she can see. She says a girl.',
      },
      {
        label: 'No birthmark',
        ok: (r) => r.birthmark,
        how: () => 'Look over her skin with the mother. There is no birthmark.',
      },
      {
        label: 'Clamp at least 2.5 cm from the umbilicus',
        ok: clampOk,
        failed: (r) => r.clampCm !== null && r.clampCm < MIN_CLAMP_CM,
        now: (r) => (r.clampCm === null ? undefined : `${r.clampCm.toFixed(1)} cm`),
        how: (r) =>
          r.clampCm !== null && r.clampCm < MIN_CLAMP_CM
            ? `That clamp is ${r.clampCm.toFixed(1)} cm from the umbilicus, closer than 2.5 cm. REDO THIS STEP and tap further along the cord.`
            : 'Tap the cord at 2.5 cm or further from the umbilicus. That clamp is on the baby’s side. A second clamp goes further along, and the cord is cut between them.',
      },
    ],
    value: (r) =>
      [
        said([
          [r.time, 'time called'],
          [r.cord, 'no cord around the neck'],
          [r.liquor, 'clear liquor'],
          [r.shown, 'shown: a girl'],
          [r.birthmark, 'no birthmark'],
        ]),
        r.clampCm === null ? 'cord not clamped' : `clamp ${r.clampCm.toFixed(1)} cm${r.clampCm < MIN_CLAMP_CM ? ', closer than 2.5 cm' : ''}`,
      ].join('; '),
  },
  {
    key: 'drug',
    title: 'Drug',
    label: 'Twin, then syntometrine',
    range: 'Palpate and exclude a second twin, then syntometrine 1 ml IM, record the time, and label both bottles',
    why: 'Syntometrine before you have felt for a second twin can trap that baby. Both bottles need her name.',
    lede: 'Feel for a second twin, then inject the thigh.',
    goals: [
      {
        label: 'Palpated: no second twin',
        ok: (r) => r.palpated,
        how: () => 'Feel the abdomen with both hands before any syntometrine. One baby. No second twin.',
      },
      {
        label: 'Syntometrine 1 ml IM after that',
        ok: (r) => r.syntometrine && r.palpated && !r.drugEarly,
        failed: (r) => r.drugEarly,
        how: (r) =>
          r.drugEarly
            ? 'You gave syntometrine before feeling for a second twin. It can trap a baby still inside. REDO THIS STEP. Palpate first, then give syntometrine 1 ml IM.'
            : 'After you have felt the abdomen, inject syntometrine 1 ml into the thigh. Not before.',
      },
      {
        label: 'Injection time recorded',
        ok: (r) => r.drugTime,
        how: () => 'Write the time of the syntometrine 1 ml injection.',
      },
      {
        label: 'EDTA bottle labelled',
        ok: (r) => r.edta,
        how: () => 'Label the EDTA bottle with Mrs Lai’s details. It is for G6PD.',
      },
      {
        label: 'Clotted bottle labelled',
        ok: (r) => r.clotted,
        how: () => 'Label the clotted bottle with Mrs Lai’s details. It is for TSH.',
      },
    ],
    value: (r) =>
      [
        r.palpated ? 'palpated: no second twin' : 'not palpated',
        !r.syntometrine ? 'syntometrine not given' : r.drugEarly ? 'syntometrine 1 ml IM before palpation' : 'syntometrine 1 ml IM after palpation',
        r.drugTime ? 'injection time recorded' : 'injection time not recorded',
        `EDTA ${r.edta ? 'labelled' : 'unlabelled'}`,
        `clotted ${r.clotted ? 'labelled' : 'unlabelled'}`,
      ].join('; '),
  },
  {
    key: 'mother',
    title: 'Mother',
    label: 'Placenta and mother',
    range: 'At least two separation signs, two arteries and one vein, placenta in a labelled bag, maternity pad, warm and dry, blood loss estimated, pulse rechecked',
    why: 'You do not pull on the cord. Primary postpartum haemorrhage is more than 500 ml. This birth is not a haemorrhage.',
    lede: 'Watch. It separates on its own. Do not pull.',
    goals: [
      {
        label: 'At least two separation signs',
        ok: (r) => separationCount(r) >= 2,
        now: (r) => `${separationCount(r)} seen`,
        how: () => 'Watch for at least two: a gush, the cord lengthening by itself, and the fundus firm, globular and risen. You do not pull.',
      },
      {
        label: 'Two arteries and one vein',
        ok: (r) => r.vessels,
        how: () => 'Look at the cut end of the cord: two arteries and one vein.',
      },
      {
        label: 'Placenta sealed in a labelled bag',
        ok: (r) => r.bag,
        how: () => 'Seal the placenta in a bag labelled with Mrs Lai’s details. It goes with her. You do not pull it out.',
      },
      {
        label: 'Maternity pad on',
        ok: (r) => r.padOn,
        how: () => 'Put a maternity pad on.',
      },
      {
        label: 'Warm and dry',
        ok: (r) => r.warm,
        how: () => 'Keep her warm and dry.',
      },
      {
        label: 'Blood loss estimated',
        ok: (r) => r.loss,
        how: () => 'Estimate the blood loss. This birth is not a haemorrhage. Primary postpartum haemorrhage is more than 500 ml.',
      },
      {
        label: 'Pulse rechecked',
        ok: (r) => r.pulse,
        how: () => 'Recheck her pulse. A rising pulse is an early sign of bleeding.',
      },
    ],
    value: (r) =>
      [
        `${separationCount(r)} separation sign${separationCount(r) === 1 ? '' : 's'}`,
        said([
          [r.vessels, 'two arteries, one vein'],
          [r.bag, 'placenta bagged and labelled'],
          [r.padOn, 'maternity pad'],
          [r.warm, 'warm and dry'],
          [r.loss, 'loss estimated, not a haemorrhage'],
          [r.pulse, 'pulse rechecked'],
        ]),
      ].join('; '),
  },
  {
    key: 'handover',
    title: 'Handover',
    label: 'Handover',
    range: 'Both stable, labour ward called, labelled bottles and sealed placenta, A&E charts and BBA/BOA, escort with the transfer bag and a phone',
    why: 'The ward needs the mother, the baby, the specimens, and the papers, with a nurse who can call on the way.',
    lede: 'Phone the ward, pack the tray, and walk with them.',
    goals: [
      {
        label: 'Mother and baby stable',
        ok: (r) => r.stable,
        how: () => 'Look at mother and baby. Both are stable.',
      },
      {
        label: 'Labour ward called',
        ok: (r) => r.ward,
        how: () => 'Phone the labour ward so they are ready.',
      },
      {
        label: 'Bottles and placenta go with her',
        ok: (r) => r.specimens,
        how: () => 'Put the labelled bottles and the sealed placenta on the tray that goes with her.',
      },
      {
        label: 'A&E charts and BBA/BOA',
        ok: (r) => r.papers,
        how: () => 'Take the A&E charts and the BBA/BOA form.',
      },
      {
        label: 'Escort with the transfer bag and a phone',
        ok: (r) => r.escort,
        how: () => 'Walk with them. Carry the transfer bag and a phone.',
      },
    ],
    value: (r) => said([
      [r.stable, 'both stable'],
      [r.ward, 'labour ward called'],
      [r.specimens, 'specimens with her'],
      [r.papers, 'charts and BBA/BOA'],
      [r.escort, 'escort, bag, phone'],
    ]),
  },
]

/** Row keys, in duty order. benchMarks pairs row i with grantMarks[i], which are these lines on the station. */
export const NURSE_MARKS = DUTIES.map((d) => d.key)

export const NURSE_LINES = [
  'Recognises imminent birth from what she can see and what the mother says',
  'Takes the rapid history',
  'Prepares the room, the trolley, and the mother',
  'Notes the time, the cord, the liquor, shows the baby, and clamps at least 2.5 cm from the umbilicus',
  'Excludes a second twin, then gives syntometrine 1 ml IM, and labels both cord-blood bottles',
  'Calls separation, checks two arteries and one vein, bags the placenta, and checks the mother',
  'Hands over a stable mother and baby with specimens, papers, and an escort',
] as const

export function checkNurse(r: NurseRun): Row[] {
  return DUTIES.map((d) => ({
    key: d.key,
    label: d.label,
    value: d.value(r),
    range: d.range,
    ok: d.goals.every((g) => g.ok(r)),
    why: d.why,
  }))
}
