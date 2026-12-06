import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROLES } from '../delivery/roles'
import { advance, arrange, choose, tap, type Station, type StationRun } from '../station/play'
import { WAVE_MS, toco, wavePhase } from './ctg'
import { NURSE_LINES, NURSE_MARKS, checkNurse, freshNurse } from './model'
import { NURSE_STATIONS } from './stations'
import { NURSE_TITLES, nurseGoals } from './steps'

const HISTORY = [
  '1 min strong contraction every 2 min.',
  'Few mins ago with clear fluid.',
  'G2P1',
  '39 weeks',
  'Regular and normal',
  'GPH',
  'NKDA',
]

function station(key: string): Station {
  const found = NURSE_STATIONS.find((item) => item.key === key)
  assert.ok(found, key)
  return found
}

function apply(run: StationRun, patch: Partial<StationRun> | null): StationRun {
  assert.ok(patch)
  return { ...run, ...patch }
}

function finish(run = freshNurse()): StationRun {
  for (const step of NURSE_STATIONS) {
    if (step.kind === 'tap') {
      for (const item of step.items) run = apply(run, tap(run, step, item.id))
    } else if (step.kind === 'choice') {
      const right = step.items.find((item) => item.correct)
      assert.ok(right)
      run = apply(run, choose(run, step, right.id))
    } else if (step.drag) {
      run = apply(run, arrange(run, step, step.items.map((item) => item.id)))
    } else {
      for (const item of step.items) run = apply(run, advance(run, step, item.id))
    }
  }
  return run
}

test('a valid run passes all 12 rows and every goal', () => {
  const run = finish()
  const rows = checkNurse(run)
  assert.equal(rows.length, 12)
  assert.deepEqual(rows.map((row) => row.ok), Array(12).fill(true))
  assert.deepEqual(NURSE_MARKS, NURSE_STATIONS.map((item) => item.key))
  assert.deepEqual(NURSE_LINES, NURSE_STATIONS.map((item) => item.mark))
  assert.equal(NURSE_LINES.length, 12)
  for (let i = 0; i < NURSE_TITLES.length; i++) {
    const goals = nurseGoals(i, run)
    assert.ok(goals.length > 0, NURSE_TITLES[i])
    for (const goal of goals) assert.equal(goal.state, 'done', `${NURSE_TITLES[i]}: ${goal.label}`)
  }
})

test('history findings are the focused obstetric answers', () => {
  const history = station('history')
  assert.deepEqual(history.items.map((item) => item.finding), HISTORY)
  let run = freshNurse()
  for (const item of history.items) run = apply(run, tap(run, history, item.id))
  assert.equal(tap(run, history, history.items[0].id), null)
  assert.deepEqual(nurseGoals(0, run).map((goal) => goal.now), HISTORY)
})

test('plan A and plan C fail the plan row, and plan B passes it', () => {
  const plan = station('plan')
  const row = (id: string) => checkNurse(apply(freshNurse(), choose(freshNurse(), plan, id))).find((item) => item.key === 'plan')
  assert.equal(row('plan-a')?.ok, false)
  assert.equal(row('plan-c')?.ok, false)
  assert.equal(row('plan-b')?.ok, true)
  const step = NURSE_STATIONS.findIndex((item) => item.key === 'plan')
  assert.equal(nurseGoals(step, apply(freshNurse(), choose(freshNurse(), plan, 'plan-a'))).some((goal) => goal.state === 'fail'), true)
  assert.equal(choose(apply(freshNurse(), choose(freshNurse(), plan, 'plan-b')), plan, 'plan-a'), null)
})

test('only dorsal recumbent passes position', () => {
  const position = station('position')
  for (const item of position.items) {
    const ok = checkNurse(apply(freshNurse(), choose(freshNurse(), position, item.id))).find((row) => row.key === 'position')?.ok
    assert.equal(ok, item.id === 'position-a', item.label)
  }
})

test('the sterile field is a drag into her order, and a wrong drop can be dragged again', () => {
  const field = station('field')
  assert.equal(field.drag, true)
  assert.equal(advance(freshNurse(), field, 'field-ppe'), null)
  const wrong = arrange(freshNurse(), field, ['field-cleanse', 'field-drape', 'field-pad', 'field-dish', 'field-ppe'])
  const missed = apply(freshNurse(), wrong)
  assert.equal(missed.bad.field, undefined)
  assert.equal(missed.done['field-drape'], undefined)
  assert.equal(checkNurse(missed).find((row) => row.key === 'field')?.ok, false)
  const run = apply(missed, arrange(missed, field, field.items.map((item) => item.id)))
  assert.equal(checkNurse(run).find((row) => row.key === 'field')?.ok, true)
  assert.deepEqual(
    nurseGoals(NURSE_STATIONS.findIndex((item) => item.key === 'field'), run).map((goal) => goal.state),
    ['done', 'done', 'done', 'done', 'done'],
  )
})

test('the contraction wave rises, fades, then rests, and a mistimed coach does not stick', () => {
  const push = station('push')
  assert.equal(push.kind, 'tap')
  assert.equal(advance(freshNurse(), push, 'push-rise'), null)
  assert.equal(wavePhase(0), 'rise')
  assert.equal(wavePhase(WAVE_MS * 0.39), 'rise')
  assert.equal(wavePhase(WAVE_MS * 0.4), 'fade')
  assert.equal(wavePhase(WAVE_MS * 0.79), 'fade')
  assert.equal(wavePhase(WAVE_MS * 0.8), 'rest')
  assert.equal(wavePhase(WAVE_MS), 'rise')
  assert.equal(wavePhase(-1), 'rest')
  assert.ok(toco(WAVE_MS * 0.2) > toco(0))
  assert.ok(toco(WAVE_MS * 0.4) > toco(WAVE_MS * 0.6))
  assert.equal(toco(WAVE_MS * 0.85), 0)
  assert.equal(toco(-WAVE_MS / 2), toco(WAVE_MS / 2))
  const early = apply(freshNurse(), tap(freshNurse(), push, 'push-fade'))
  assert.equal(early.bad.push, undefined)
  assert.equal(early.done['push-fade'], true)
})

test('syntometrine before palpation fails the drug row', () => {
  const drug = station('drug')
  const run = apply(freshNurse(), advance(freshNurse(), drug, 'drug-give'))
  assert.equal(run.done['drug-give'], undefined)
  assert.equal(run.bad.drug, true)
  assert.equal(checkNurse(run).find((row) => row.key === 'drug')?.ok, false)
})

test('three separation signs leave the row open, and four on an otherwise finished run pass it', () => {
  const separation = station('separation')
  const done = { ...finish().done }
  for (const item of separation.items) delete done[item.id]
  let run: StationRun = { ...finish(), done }
  for (const item of separation.items.slice(0, 3)) run = apply(run, tap(run, separation, item.id))
  assert.equal(checkNurse(run).find((row) => row.key === 'separation')?.ok, false)
  run = apply(run, tap(run, separation, separation.items[3].id))
  assert.equal(checkNurse(run).find((row) => row.key === 'separation')?.ok, true)
})

test('purple before red fails the blood row', () => {
  const blood = station('blood')
  let run = freshNurse()
  for (const id of ['blood-syringe', 'blood-draw', 'blood-purple']) run = apply(run, advance(run, blood, id))
  assert.equal(run.done['blood-purple'], undefined)
  assert.equal(run.done['blood-red'], undefined)
  assert.equal(run.bad.blood, true)
  assert.equal(checkNurse(run).find((row) => row.key === 'blood')?.ok, false)
})

test('the stems name the room, and the nurse choices are not a hidden crown ban', () => {
  assert.match(ROLES.nurse.stem, /crowning/)
  assert.match(ROLES.nurse.stem, /A&E resuscitation room/)
  assert.match(ROLES.nurse.stem, /Nurse Wong \(A&E\)/)
  assert.match(ROLES.nurse.stem, /Midwife Ms Chiu/)
  assert.match(ROLES.nurse.stem, /Mrs Lai/)
  assert.match(ROLES.doctor.stem, /You are the doctor/)
  assert.match(ROLES.doctor.stem, /crowning/)
  assert.match(ROLES.midwife.stem, /crowning/)
  assert.match(ROLES.midwife.stem, /You are a midwife/)
  assert.match(ROLES.midwife.stem, /A&E nurse Ms Wong assists you/)
  assert.equal(ROLES.nurse.blurb, 'You assist the birth')
  assert.equal(ROLES.midwife.blurb, 'You conduct the birth')
  assert.equal(ROLES.doctor.blurb, 'You conduct the birth')
  assert.match(station('signs').lede, /Imminent delivery/)
})
