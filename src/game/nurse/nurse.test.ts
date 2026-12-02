import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CLAMP_PICTURE,
  DUTIES,
  NURSE_LINES,
  NURSE_MARKS,
  checkNurse,
  chooseClamp,
  cmAt,
  freshNurse,
  giveSyntometrine,
  setFlag,
  type Flag,
  type NurseRun,
} from './model'
import { ROLES } from '../delivery/roles'
import { NURSE_TITLES, nurseGoals } from './steps'

const ON_LINE = CLAMP_PICTURE.umbilicusX + 2.5 * CLAMP_PICTURE.pxPerCm

const FLAGS: Flag[] = [
  'crowning',
  'perineum',
  'anus',
  'push',
  'contractions',
  'membraneRupture',
  'gravidaParity',
  'maturity',
  'anFollowup',
  'medicalHistory',
  'allergy',
  'ppe',
  'set',
  'pad',
  'drugOut',
  'bottles',
  'form',
  'explain',
  'consent',
  'time',
  'cord',
  'liquor',
  'shown',
  'birthmark',
  'palpated',
  'drugTime',
  'edta',
  'clotted',
  'gush',
  'lengthen',
  'fundus',
  'vessels',
  'bag',
  'padOn',
  'warm',
  'loss',
  'pulse',
  'stable',
  'ward',
  'specimens',
  'papers',
  'escort',
]

/** A finished run built the way the buttons do: flags, then a clamp on the cord, then syntometrine after palpation. */
function finished(): NurseRun {
  let r = freshNurse()
  for (const key of FLAGS) {
    const patch = setFlag(r, key)
    assert.ok(patch)
    r = { ...r, ...patch }
  }
  const cm = cmAt(CLAMP_PICTURE.umbilicusX + 4 * CLAMP_PICTURE.pxPerCm, CLAMP_PICTURE.cordY)
  assert.equal(cm, 4)
  const clamp = chooseClamp(r, cm)
  assert.ok(clamp)
  r = { ...r, ...clamp }
  const drug = giveSyntometrine(r)
  assert.ok(drug)
  assert.equal(drug.drugEarly, false)
  return { ...r, ...drug }
}

test('a finished correct run passes every check row', () => {
  const r = finished()
  const rows = checkNurse(r)
  assert.deepEqual(
    rows.map((row) => row.ok),
    [true, true, true, true, true, true, true],
  )
  assert.deepEqual(
    rows.map((row) => row.key),
    [...NURSE_MARKS],
  )
  assert.deepEqual(NURSE_MARKS, ['look', 'ask', 'prepare', 'birth', 'drug', 'mother', 'handover'])
  assert.equal(NURSE_LINES.length, 7)
  assert.equal(DUTIES.length, 7)
  for (let i = 0; i < NURSE_TITLES.length; i++) {
    for (const g of nurseGoals(i, r)) assert.equal(g.state, 'done', `${NURSE_TITLES[i]}: ${g.label}`)
  }
})

test('syntometrine before palpation fails the drug row', () => {
  let r = finished()
  r = { ...r, palpated: false, syntometrine: false, drugEarly: false }
  const early = giveSyntometrine(r)
  assert.equal(early?.drugEarly, true)
  assert.equal(early?.syntometrine, true)
  r = { ...r, ...early, palpated: true }
  const row = checkNurse(r).find((item) => item.key === 'drug')
  assert.equal(row?.ok, false)
  const step = DUTIES.findIndex((d) => d.key === 'drug')
  const goal = nurseGoals(step, r).find((g) => g.label === 'Syntometrine 1 ml IM after that')
  assert.equal(goal?.state, 'fail')
})

test('a clamp under 2.5 cm fails the birth row', () => {
  assert.equal(cmAt(ON_LINE, CLAMP_PICTURE.cordY), 2.5)
  const closeCm = cmAt(CLAMP_PICTURE.umbilicusX + CLAMP_PICTURE.pxPerCm, CLAMP_PICTURE.cordY)
  assert.equal(closeCm, 1)
  let r = finished()
  r = { ...r, clampCm: null }
  const patch = chooseClamp(r, closeCm ?? -1)
  assert.ok(patch)
  r = { ...r, ...patch }
  const row = checkNurse(r).find((item) => item.key === 'birth')
  assert.equal(row?.ok, false)
  const step = DUTIES.findIndex((d) => d.key === 'birth')
  const goal = nurseGoals(step, r).find((g) => g.label.startsWith('Clamp'))
  assert.equal(goal?.state, 'fail')
  const edge = { ...finished(), clampCm: null }
  const onLine = chooseClamp(edge, cmAt(CLAMP_PICTURE.umbilicusX + 2.5 * CLAMP_PICTURE.pxPerCm, CLAMP_PICTURE.cordY) ?? -1)
  assert.equal(checkNurse({ ...edge, ...onLine }).find((item) => item.key === 'birth')?.ok, true)
})

test('the look opening does not name the sign', () => {
  const look = DUTIES.find((duty) => duty.key === 'look')
  assert.equal(
    look?.lede,
    'You are an A&E nurse assessing a pregnant woman in the A&E resuscitation room. She says, ‘I have to push!’ Her perineum is exposed for assessment. Look closely at the picture. What sign suggests that birth is imminent?',
  )
  assert.equal(/crown/i.test(look?.lede ?? ''), false)
  assert.equal(/crown/i.test(ROLES.nurse.stem), false)
  assert.match(ROLES.nurse.stem, /A&E resuscitation room/)
  assert.match(ROLES.nurse.stem, /You are an A&E nurse/)
  assert.match(ROLES.nurse.stem, /Midwife Ms Chiu/)
  assert.match(ROLES.doctor.stem, /crowning/)
  assert.match(ROLES.midwife.stem, /crowning/)
  assert.match(ROLES.midwife.stem, /assistance by an A&E nurse, Ms Wong/)
  assert.equal(ROLES.nurse.blurb, 'You assist the birth')
  assert.equal(ROLES.midwife.blurb, 'You conduct the birth')
})

test('prepare tells the player where to tap and keeps eight goals', () => {
  const prepare = DUTIES.find((duty) => duty.key === 'prepare')
  assert.equal(prepare?.goals.length, 8)
  assert.equal(
    prepare?.lede,
    'Tap the nurse for PPE. Tap Mrs Lai to explain, stay, and ask consent. Tap the trolley for the set, the pad, syntometrine, the bottles, and the form.',
  )
  const hows = Object.fromEntries((prepare?.goals ?? []).map((goal) => [goal.label, goal.how(freshNurse())]))
  assert.match(hows['PPE on'] ?? '', /Tap the nurse/)
  assert.match(hows['PPE on'] ?? '', /waterproof gown/)
  assert.match(hows['Sterile delivery set'] ?? '', /Tap the trolley/)
  assert.match(hows['Chlorhexidine and a maternity pad'] ?? '', /Tap the trolley/)
  assert.match(hows['Syntometrine 1 ml on the trolley, not given'] ?? '', /Tap the trolley/)
  assert.match(hows['EDTA for G6PD and a clotted bottle for TSH'] ?? '', /Tap the trolley/)
  assert.match(hows['BBA/BOA form'] ?? '', /Tap the trolley/)
  assert.match(hows['Told her the birth is here, and stayed'] ?? '', /Tap Mrs Lai/)
  assert.match(hows['Verbal consent if an episiotomy is needed'] ?? '', /Tap Mrs Lai/)
  assert.match(hows['Verbal consent if an episiotomy is needed'] ?? '', /Midwife Ms Chiu/)
})

test('birth copy names Midwife Ms Chiu', () => {
  const birth = DUTIES.find((duty) => duty.key === 'birth')
  assert.match(birth?.lede ?? '', /Midwife Ms Chiu delivers/)
  assert.match(birth?.why ?? '', /Midwife Ms Chiu conducts the birth/)
})

test('a run with one separation sign fails the mother row', () => {
  const one = { ...finished(), gush: true, lengthen: false, fundus: false }
  assert.equal(checkNurse(one).find((row) => row.key === 'mother')?.ok, false)
  const two = { ...finished(), gush: true, lengthen: true, fundus: false }
  assert.equal(checkNurse(two).find((row) => row.key === 'mother')?.ok, true)
})

test('ask goals cover all seven history questions, tapped as buttons', () => {
  const ask = DUTIES.find((duty) => duty.key === 'ask')
  assert.equal(ask?.goals.length, 7)
  const hows = Object.fromEntries((ask?.goals ?? []).map((goal) => [goal.label, goal.how(freshNurse())]))
  assert.equal(hows['Contractions'], 'Tap Contractions. 1 min strong contraction every 2 min.')
  assert.equal(hows['Membrane Rupture'], 'Tap Membrane Rupture. Few mins ago with clear fluid.')
  assert.equal(hows['Gravida and parity'], 'Tap Gravida and parity. G2P1.')
  assert.equal(hows['Maturity'], 'Tap Maturity. 39 weeks.')
  assert.equal(hows['AN follow-up'], 'Tap AN follow-up. Regular and normal.')
  assert.equal(hows['Medical History'], 'Tap Medical History. GPH.')
  assert.equal(hows['Allergy'], 'Tap Allergy. NKDA.')
  assert.equal(ask?.lede, 'Tap a question. She answers.')
  for (const how of Object.values(hows)) {
    assert.equal(/sheet|her arm|her abdomen|tap her\b/i.test(how), false)
  }
})
