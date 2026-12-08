import { useEffect, useRef, useState } from 'react'
import { useBench, type BenchApi } from '../bench/core'
import { StepFrame, useStepper } from '../bench/goals'
import { CheckCard, benchMarks } from '../bench/kit'
import { sfx } from '../sfx'
import { textStyleLabel, useSettings } from '../settings'
import { StationButtons } from '../station/face'
import { MIN_CLAMP_CM, advance, placeClamp, tap, type Station, type StationRun } from '../station/play'
import type { BenchResult, PerformJob } from '../store'
import { MIDWIFE_MARKS, checkMidwife, freshMidwife, type MidwifeRun } from './model'
import { CctScene, ClampScene, CrownScene, NuchalScene, ShouldersScene, TrunkScene } from './scenes'
import { MIDWIFE_STATIONS } from './stations'
import { MIDWIFE_TITLES, midwifeGoals } from './steps'

function lineFor(station: Station, itemId: string, run: StationRun) {
  const item = station.items.find((row) => row.id === itemId)
  if (!item) return ''
  if (run.bad[station.key] && !run.done[itemId]) return 'Out of order. Follow the clinical sequence.'
  if (itemId === 'cct-twist') return 'Placenta is out! Tap Finish to complete handover.'
  return item.finding
}

function MidwifeStep({ station, run, api }: { station: Station; run: MidwifeRun; api: BenchApi<MidwifeRun> }) {
  const [line, setLine] = useState('')
  const [warn, setWarn] = useState(false)
  const bad = Boolean(run.bad[station.key])

  function press(id: string) {
    const cur = api.runRef.current
    const patch = station.kind === 'tap' ? tap(cur, station, id) : advance(cur, station, id)
    if (!patch) return
    const next = api.upd(patch)
    setWarn(false)
    if (next.bad[station.key]) {
      sfx.bump()
    } else if (id === 'clamp-far') {
      sfx.clamp()
    } else if (id === 'clamp-cut') {
      sfx.snip()
    } else if (station.items.every((row) => next.done[row.id])) {
      sfx.complete()
    } else {
      sfx.select()
    }
    setLine(lineFor(station, id, next))
  }

  function onClamp(cm: number) {
    const patch = placeClamp(api.runRef.current, station, cm)
    if (!patch) return
    const next = api.upd(patch)
    const short = next.clampCm !== null && next.clampCm < MIN_CLAMP_CM
    setWarn(false)
    if (short) sfx.bump()
    else sfx.clamp()
    setLine(short ? `${cm.toFixed(1)} cm is closer than 2.5 cm from the umbilicus.` : `First clamp locked at ${cm.toFixed(1)} cm from the umbilicus.`)
  }

  function onWarn(text: string) {
    sfx.bump()
    setWarn(true)
    setLine(text)
  }

  return (
    <>
      <div className="sim-cue" data-who="midwife">
        <span className="sim-cue-tag">Ms Chiu</span>
        <p className="io-lede">{station.lede}</p>
      </div>
      {station.key === 'crown' && <CrownScene done={run.done} onAct={press} />}
      {station.key === 'nuchal' && <NuchalScene done={run.done} onAct={press} />}
      {station.key === 'shoulders' && <ShouldersScene done={run.done} onAct={press} onWarn={onWarn} />}
      {station.key === 'trunk' && <TrunkScene done={run.done} onAct={press} />}
      {station.key === 'clamp' && <ClampScene cm={run.clampCm} done={run.done} onPick={onClamp} onAct={press} onWarn={onWarn} />}
      {station.key === 'cct' && <CctScene done={run.done} onAct={press} onWarn={onWarn} />}
      <StationButtons station={station} run={run} testId={(id) => `midwife-${id}`} onPress={press} />
      <p className="nurse-say" data-bad={bad || warn || undefined}>
        {line}
      </p>
    </>
  )
}

export function MidwifeProcedure({ job, coach, onDone }: { job: PerformJob; coach: boolean; onDone: (r: BenchResult) => void }) {
  const api = useBench(freshMidwife, coach)
  const body = useRef<HTMLDivElement>(null)
  const stepper = useStepper(api, MIDWIFE_TITLES, midwifeGoals, body)
  const done = useRef(false)
  const r = api.run
  const textStyle = useSettings((s) => s.textStyle)
  const toggleTextStyle = useSettings((s) => s.toggleTextStyle)
  const loadSettings = useSettings((s) => s.load)
  useEffect(() => {
    loadSettings()
  }, [loadSettings])
  function finish() {
    if (done.current) return
    done.current = true
    const run = api.runRef.current
    const rows = checkMidwife(run)
    const { marks, faults } = benchMarks(rows, MIDWIFE_MARKS, job.grantMarks)
    onDone({
      marks,
      faults,
      summary: rows.every((row) => row.ok) ? 'Postnatal care is handed over to you, Nurse Wong. thank you!🫡' : 'The birth is not finished.',
      scene: [job.scene || 'handed-over'],
    })
  }
  const station = MIDWIFE_STATIONS[stepper.index]
  const midwifeRows = checkMidwife(r)
  return (
    <div className="io-bench nurse-bench flex min-h-0 flex-1 flex-col select-none" data-testid="midwife-bench">
      <div ref={body} className="min-h-0 flex-1 overflow-auto px-3 pb-3" style={{ scrollbarGutter: 'stable' }}>
        <StepFrame
          prefix="midwife"
          titles={MIDWIFE_TITLES}
          stepper={stepper}
          goals={midwifeGoals(stepper.index, r)}
          note={api.note}
          bar={
            <>
              <span>MIDWIFE</span>
              <button type="button" className="nurse-text-style" data-testid="midwife-text-style" onClick={toggleTextStyle}>
                Text: {textStyleLabel(textStyle)}
              </button>
              <span>{r.clampCm === null ? 'MRS LAI' : `CLAMP ${r.clampCm.toFixed(1)} CM`}</span>
            </>
          }
          check={
            <>
              {midwifeRows.every((row) => row.ok) && (
                <div className="sim-banner" data-testid="midwife-finish-banner">
                  Postnatal care is handed over to you, Nurse Wong. thank you!🫡
                </div>
              )}
              <CheckCard rows={midwifeRows} onContinue={finish} testId="midwife-check" />
            </>
          }
        >
          {station && <MidwifeStep key={station.key} station={station} run={r} api={api} />}
        </StepFrame>
      </div>
    </div>
  )
}
