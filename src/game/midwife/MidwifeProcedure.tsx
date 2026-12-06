import { useEffect, useRef, useState } from 'react'
import { useBench, type BenchApi } from '../bench/core'
import { StepFrame, useStepper } from '../bench/goals'
import { CheckCard, benchMarks } from '../bench/kit'
import { Plate, plateSrc } from '../nurse/art'
import { sfx } from '../sfx'
import { textStyleLabel, useSettings } from '../settings'
import { StationButtons } from '../station/face'
import { MIN_CLAMP_CM, advance, placeClamp, tap, type Station, type StationRun } from '../station/play'
import type { BenchResult, PerformJob } from '../store'
import { ClampPicture } from './art'
import { MIDWIFE_MARKS, checkMidwife, freshMidwife, type MidwifeRun } from './model'
import { MIDWIFE_STATIONS } from './stations'
import { MIDWIFE_TITLES, midwifeGoals } from './steps'

const PLATES: Record<string, { file: string; alt: string }> = {
  crown: { file: 'look', alt: 'The head crowning, with the perineum in view.' },
  cct: { file: 'placenta', alt: 'The placenta at delivery.' },
}

function lineFor(station: Station, itemId: string, run: StationRun) {
  const item = station.items.find((row) => row.id === itemId)
  if (!item) return ''
  if (run.bad[station.key] && !run.done[itemId]) return 'Out of order.'
  return item.finding
}

function MidwifeStep({ station, run, api }: { station: Station; run: MidwifeRun; api: BenchApi<MidwifeRun> }) {
  const [line, setLine] = useState('')
  const bad = Boolean(run.bad[station.key])
  function press(id: string) {
    const cur = api.runRef.current
    const patch = station.kind === 'tap' ? tap(cur, station, id) : advance(cur, station, id)
    if (!patch) return
    const next = api.upd(patch)
    if (next.bad[station.key]) sfx.bump()
    else sfx.select()
    setLine(lineFor(station, id, next))
  }
  function onClamp(cm: number) {
    const patch = placeClamp(api.runRef.current, station, cm)
    if (!patch) return
    const next = api.upd(patch)
    const short = next.clampCm !== null && next.clampCm < MIN_CLAMP_CM
    if (short) sfx.bump()
    else sfx.select()
    setLine(short ? `${cm.toFixed(1)} cm is closer than 2.5 cm.` : `${cm.toFixed(1)} cm from the umbilicus.`)
  }
  const plate = PLATES[station.key]
  return (
    <>
      <p className="io-lede">{station.lede}</p>
      {station.key === 'clamp' ? <ClampPicture cm={run.clampCm} onPick={onClamp} /> : plate && <Plate src={plateSrc(plate.file)} alt={plate.alt} />}
      <StationButtons station={station} run={run} testId={(id) => `midwife-${id}`} onPress={press} />
      <p className="nurse-say" data-bad={bad || undefined}>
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
      summary: rows.every((row) => row.ok) ? 'Postnatal care is handed to you, Nurse Wong.' : 'The birth is not finished.',
      scene: [job.scene || 'handed-over'],
    })
  }
  const station = MIDWIFE_STATIONS[stepper.index]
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
          check={<CheckCard rows={checkMidwife(r)} onContinue={finish} testId="midwife-check" />}
        >
          {station && <MidwifeStep station={station} run={r} api={api} />}
        </StepFrame>
      </div>
    </div>
  )
}
