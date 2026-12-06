import { useEffect, useRef, useState } from 'react'
import { useBench, type BenchApi } from '../bench/core'
import { StepFrame, useStepper } from '../bench/goals'
import { CheckCard, benchMarks } from '../bench/kit'
import { sfx } from '../sfx'
import { textStyleLabel, useSettings } from '../settings'
import { StationButtons } from '../station/face'
import { advance, choose, tap, type Station, type StationRun } from '../station/play'
import type { BenchResult, PerformJob } from '../store'
import { AskScene, LookPicture, Plate, plateSrc, type AskKey } from './art'
import { NURSE_MARKS, checkNurse, freshNurse, type NurseRun } from './model'
import { NURSE_STATIONS } from './stations'
import { NURSE_TITLES, nurseGoals } from './steps'

const PLATES: Record<string, { file: string; alt: string }> = {
  plan: { file: 'room', alt: 'The A&E resuscitation room, with Mrs Lai on the bed.' },
  position: { file: 'lithotomy-frame', alt: 'The bed frame used for a dorsal recumbent position.' },
  field: { file: 'prepare', alt: 'The delivery trolley laid out in the resuscitation room.' },
  push: { file: 'look', alt: 'The perineum while she is pushing.' },
  newborn: { file: 'birth-time', alt: 'The newborn just born, with the clock for the time of birth.' },
  drug: { file: 'drug-palpate', alt: 'Gloved hands palpating the abdomen.' },
  separation: { file: 'separation', alt: 'The cord and the vulva after the birth.' },
  placenta: { file: 'placenta', alt: 'The placenta laid out for checking.' },
  blood: { file: 'tubes', alt: 'Red and purple blood bottles for the cord blood.' },
  mother: { file: 'mother-care', alt: 'Mrs Lai after the birth, for the final check.' },
}

function lineFor(station: Station, itemId: string, run: StationRun) {
  const item = station.items.find((row) => row.id === itemId)
  if (!item) return ''
  if (run.bad[station.key] && !run.done[itemId]) return station.kind === 'choice' ? (item.feedback ?? item.finding) : 'Out of order.'
  const all = station.items.every((row) => run.done[row.id])
  if (station.key === 'field' && all) return `${item.finding} Good. Now we are well prepared.`
  if (station.key === 'mother' && all) return 'Stabilised and ready to go. Check the transfer list, call O&G, and go with the escort.'
  if (station.kind === 'choice') return item.feedback ?? item.finding
  return item.finding
}

function NurseStep({ station, run, api }: { station: Station; run: NurseRun; api: BenchApi<NurseRun> }) {
  const [line, setLine] = useState('')
  const bad = Boolean(run.bad[station.key])
  function press(id: string) {
    const cur = api.runRef.current
    const patch = station.kind === 'tap' ? tap(cur, station, id) : station.kind === 'choice' ? choose(cur, station, id) : advance(cur, station, id)
    if (!patch) return
    const next = api.upd(patch)
    if (next.bad[station.key]) sfx.bump()
    else sfx.select()
    setLine(lineFor(station, id, next))
  }
  const plate = PLATES[station.key]
  const asked: Record<AskKey, boolean> = {
    contractions: Boolean(run.done.contractions),
    membraneRupture: Boolean(run.done.membraneRupture),
    gravidaParity: Boolean(run.done.gravidaParity),
    maturity: Boolean(run.done.maturity),
    anFollowup: Boolean(run.done.anFollowup),
    medicalHistory: Boolean(run.done.medicalHistory),
    allergy: Boolean(run.done.allergy),
  }
  return (
    <>
      <p className="io-lede">{station.lede}</p>
      {station.key === 'history' && <AskScene on={asked} onAsk={press} />}
      {station.key === 'signs' && (
        <LookPicture
          on={{ crowning: Boolean(run.done.crowning), perineum: Boolean(run.done.perineum), anus: Boolean(run.done.anus), push: Boolean(run.done.push) }}
          onSign={press}
        />
      )}
      {station.key !== 'history' && station.key !== 'signs' && plate && <Plate src={plateSrc(plate.file)} alt={plate.alt} />}
      {station.key !== 'history' && station.key !== 'signs' && <StationButtons station={station} run={run} testId={(id) => `nurse-${id}`} onPress={press} />}
      <p className="nurse-say" data-bad={bad || undefined}>
        {line}
      </p>
    </>
  )
}

export function NurseProcedure({ job, coach, onDone }: { job: PerformJob; coach: boolean; onDone: (r: BenchResult) => void }) {
  const api = useBench(freshNurse, coach)
  const body = useRef<HTMLDivElement>(null)
  const stepper = useStepper(api, NURSE_TITLES, nurseGoals, body)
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
    const rows = checkNurse(run)
    const { marks, faults } = benchMarks(rows, NURSE_MARKS, job.grantMarks)
    onDone({
      marks,
      faults,
      summary: rows.every((row) => row.ok) ? 'Stabilised and ready to go.' : "The nurse's job is not finished.",
      scene: [job.scene || 'handed-over'],
    })
  }
  const station = NURSE_STATIONS[stepper.index]
  return (
    <div className="io-bench nurse-bench flex min-h-0 flex-1 flex-col select-none" data-testid="nurse-bench">
      <div ref={body} className="min-h-0 flex-1 overflow-auto px-3 pb-3" style={{ scrollbarGutter: 'stable' }}>
        <StepFrame
          prefix="nurse"
          titles={NURSE_TITLES}
          stepper={stepper}
          goals={nurseGoals(stepper.index, r)}
          note={api.note}
          bar={
            <>
              <span>A&E NURSE</span>
              <button type="button" className="nurse-text-style" data-testid="nurse-text-style" onClick={toggleTextStyle}>
                Text: {textStyleLabel(textStyle)}
              </button>
              <span>MRS LAI</span>
            </>
          }
          check={<CheckCard rows={checkNurse(r)} onContinue={finish} testId="nurse-check" />}
        >
          {station && <NurseStep key={station.key} station={station} run={r} api={api} />}
        </StepFrame>
      </div>
    </div>
  )
}
