import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, cmAt, placeClamp, tap, type StationRun } from '../station/play'
import { MIDWIFE_LINES, checkMidwife, freshMidwife } from './model'
import { MIDWIFE_STATIONS } from './stations'
import { MIDWIFE_TITLES, midwifeGoals } from './steps'

function apply(run: StationRun, patch: Partial<StationRun> | null): StationRun {
  assert.ok(patch)
  return { ...run, ...patch }
}

function finish(): StationRun {
  let run = freshMidwife()
  for (const step of MIDWIFE_STATIONS) {
    for (const item of step.items) {
      if (item.id === step.clampItemId) {
        const cm = cmAt(128, 62)
        assert.equal(cm, 4)
        run = apply(run, placeClamp(run, step, cm))
      } else if (step.kind === 'tap') {
        run = apply(run, tap(run, step, item.id))
      } else {
        run = apply(run, advance(run, step, item.id))
      }
    }
  }
  return run
}

test('a valid run passes all 6 rows', () => {
  const run = finish()
  const rows = checkMidwife(run)
  assert.deepEqual(rows.map((row) => row.ok), [true, true, true, true, true, true])
  assert.deepEqual(MIDWIFE_LINES, MIDWIFE_STATIONS.map((item) => item.mark))
  for (let i = 0; i < MIDWIFE_TITLES.length; i++) {
    for (const goal of midwifeGoals(i, run)) assert.equal(goal.state, 'done', `${MIDWIFE_TITLES[i]}: ${goal.label}`)
  }
})

test('the nuchal finding is no cord', () => {
  const nuchal = MIDWIFE_STATIONS.find((item) => item.key === 'nuchal')
  assert.equal(nuchal?.items.length, 1)
  assert.equal(nuchal?.items[0]?.finding, 'No nuchal cord around the neck.')
})

test('a clamp under 2.5 cm fails, and 2.5 cm then the far clamp and the cut pass', () => {
  const clamp = MIDWIFE_STATIONS.find((item) => item.key === 'clamp')
  assert.ok(clamp)
  const short = apply(freshMidwife(), placeClamp(freshMidwife(), clamp, 1))
  assert.equal(short.clampCm, 1)
  assert.equal(short.done['clamp-near'], undefined)
  assert.equal(short.bad.clamp, true)
  assert.equal(checkMidwife(short).find((row) => row.key === 'clamp')?.ok, false)

  let run = apply(freshMidwife(), placeClamp(freshMidwife(), clamp, 2.5))
  assert.equal(run.done['clamp-near'], true)
  assert.equal(run.bad.clamp, undefined)
  assert.equal(run.clampCm, 2.5)
  run = apply(run, advance(run, clamp, 'clamp-far'))
  run = apply(run, advance(run, clamp, 'clamp-cut'))
  assert.equal(checkMidwife(run).find((row) => row.key === 'clamp')?.ok, true)
  assert.equal(cmAt(128, 62), 4)
})

test('lifting the posterior shoulder first fails', () => {
  const shoulders = MIDWIFE_STATIONS.find((item) => item.key === 'shoulders')
  assert.ok(shoulders)
  const patch = advance(freshMidwife(), shoulders, 'shoulders-up')
  assert.ok(patch)
  assert.equal(patch.bad?.shoulders, true)
  assert.equal(patch.done, undefined)
  const run = apply(freshMidwife(), patch)
  assert.equal(run.done['shoulders-up'], undefined)
  assert.equal(checkMidwife(run).find((row) => row.key === 'shoulders')?.ok, false)
})

test('the last controlled-cord-traction finding names Nurse Wong', () => {
  const cct = MIDWIFE_STATIONS.find((item) => item.key === 'cct')
  assert.match(cct?.items.at(-1)?.finding ?? '', /Nurse Wong/)
})
