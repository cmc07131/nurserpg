import { useEffect, useRef, useState } from 'react'
import { useBench, type BenchApi } from '../bench/core'
import { StepFrame, useStepper } from '../bench/goals'
import { CheckCard, benchMarks } from '../bench/kit'
import { sfx } from '../sfx'
import { textStyleLabel, useSettings } from '../settings'
import { DragSteps, StationButtons } from '../station/face'
import { advance, arrange, choose, tap, type Station, type StationRun } from '../station/play'
import type { BenchResult, PerformJob } from '../store'
import { AskScene, FieldProgress, LookPicture, PlanScene, PositionScene, type AskKey } from './art'
import { NURSE_MARKS, checkNurse, freshNurse, type NurseRun } from './model'
import { BloodScene, DrugScene, FieldScene, MotherScene, NewbornScene, PlacentaScene, PushCoach, SeparationScene } from './scenes'
import { NURSE_STATIONS } from './stations'
import { NURSE_TITLES, nurseGoals } from './steps'

const HANDS = new Set(['field', 'push', 'newborn', 'drug', 'separation', 'placenta', 'blood', 'mother'])

function speakerFor(key: string): { who: 'midwife' | 'patient' | 'alert' | 'nurse'; tag: string } {
  if (key === 'history') return { who: 'patient', tag: 'Bedside' }
  if (key === 'signs') return { who: 'alert', tag: 'Alert' }
  if (key === 'plan') return { who: 'nurse', tag: 'Decision' }
  return { who: 'midwife', tag: 'Ms Chiu' }
}

function lineFor(station: Station, itemId: string, run: StationRun) {
  const item = station.items.find((row) => row.id === itemId)
  if (!item) return ''
  if (run.bad[station.key] && !run.done[itemId]) return station.kind === 'choice' ? (item.feedback ?? item.finding) : 'Out of order. Follow the clinical sequence.'
  const all = station.items.every((row) => run.done[row.id])
  if (station.key === 'field' && all) return `${item.finding} Good. Now we are well prepared.`
  if (station.key === 'push' && all) return 'Good coaching! We prevent mother from exhaustion and prevent baby from hypoxia.'
  if (station.key === 'mother' && all) return 'All maternal checks and transfer steps complete. Tap Finish.'
  if (station.kind === 'choice') return item.feedback ?? item.finding
  return item.finding
}

function NurseStep({ station, run, api }: { station: Station; run: NurseRun; api: BenchApi<NurseRun> }) {
  const [line, setLine] = useState('')
  const [warn, setWarn] = useState(false)
  const [lastAsked, setLastAsked] = useState<AskKey | null>(null)
  const bad = Boolean(run.bad[station.key])

  function press(id: string) {
    const cur = api.runRef.current
    const patch = station.kind === 'tap' ? tap(cur, station, id) : station.kind === 'choice' ? choose(cur, station, id) : advance(cur, station, id)
    if (!patch) return
    const next = api.upd(patch)
    setWarn(false)
    if (station.key === 'history') setLastAsked(id as AskKey)
    if (next.bad[station.key]) {
      sfx.bump()
    } else if (station.items.every((row) => next.done[row.id]) || (station.kind === 'choice' && next.done[id])) {
      sfx.complete()
    } else {
      sfx.select()
    }
    setLine(lineFor(station, id, next))
  }

  function miss(text: string) {
    sfx.bump()
    setWarn(true)
    setLine(text)
  }

  function drop(placed: (string | null)[]) {
    const patch = arrange(api.runRef.current, station, placed)
    if (!patch) return
    const next = api.upd(patch)
    setWarn(false)
    const all = station.items.every((item) => next.done[item.id])
    if (all) {
      sfx.complete()
      setLine('Good. Now we are well prepared.')
      return
    }
    if (placed.every((id) => id)) {
      sfx.bump()
      setLine('That order does not follow her steps. Drag or tap them again.')
      return
    }
    sfx.select()
    setLine('')
  }

  function performField(id: string) {
    const cur = api.runRef.current
    const idx = station.items.findIndex((item) => item.id === id)
    if (idx < 0) return
    const currentSlots = cur.slots[station.key]?.slice() ?? station.items.map(() => null)
    currentSlots[idx] = id
    const patch = arrange(cur, station, currentSlots)
    if (!patch) return
    const next = api.upd(patch)
    setWarn(false)
    const all = station.items.every((item) => next.done[item.id])
    if (all) sfx.complete()
    else sfx.select()
    setLine(lineFor(station, id, next))
  }

  const asked: Record<AskKey, boolean> = {
    contractions: Boolean(run.done.contractions),
    membraneRupture: Boolean(run.done.membraneRupture),
    gravidaParity: Boolean(run.done.gravidaParity),
    maturity: Boolean(run.done.maturity),
    anFollowup: Boolean(run.done.anFollowup),
    medicalHistory: Boolean(run.done.medicalHistory),
    allergy: Boolean(run.done.allergy),
  }

  const cue = speakerFor(station.key)
  const customView =
    HANDS.has(station.key) ||
    station.key === 'history' ||
    station.key === 'signs' ||
    station.key === 'plan' ||
    station.key === 'position'

  return (
    <>
      <div className="sim-cue" data-who={cue.who}>
        <span className="sim-cue-tag">{cue.tag}</span>
        <p className="io-lede">
          {station.key === 'field'
            ? 'Midwife Ms Chiu: Gear up and prepare the sterile field! Drag PPE onto yourself, wipe the perineum with antiseptic, lay the sterile drape, pad the anus, and place the kidney dish.'
            : station.lede}
        </p>
      </div>
      {station.key === 'history' && <AskScene on={asked} onAsk={press} lastAsked={lastAsked} />}
      {station.key === 'signs' && (
        <LookPicture
          on={{ crowning: Boolean(run.done.crowning), perineum: Boolean(run.done.perineum), anus: Boolean(run.done.anus), push: Boolean(run.done.push) }}
          onSign={press}
        />
      )}
      {station.key === 'plan' && <PlanScene station={station} run={run} onChoose={press} />}
      {station.key === 'position' && <PositionScene station={station} run={run} onChoose={press} />}
      {station.key === 'field' && (
        <>
          <FieldProgress done={run.done} />
          <FieldScene done={run.done} onPerform={performField} onMiss={miss} />
        </>
      )}
      {station.key === 'push' && <PushCoach rise={Boolean(run.done['push-rise'])} fade={Boolean(run.done['push-fade'])} onCoach={press} onMiss={miss} />}
      {station.key === 'newborn' && <NewbornScene done={run.done} onAct={press} onMiss={miss} />}
      {station.key === 'drug' && <DrugScene done={run.done} onAct={press} />}
      {station.key === 'separation' && <SeparationScene done={run.done} onAct={press} />}
      {station.key === 'placenta' && <PlacentaScene done={run.done} onAct={press} />}
      {station.key === 'blood' && <BloodScene done={run.done} onAct={press} onMiss={miss} />}
      {station.key === 'mother' && <MotherScene done={run.done} onAct={press} />}
      {station.drag && station.key !== 'field' ? (
        <DragSteps station={station} run={run} testId={(id) => `nurse-${id}`} onArrange={drop} />
      ) : (
        !customView && <StationButtons station={station} run={run} testId={(id) => `nurse-${id}`} onPress={press} />
      )}
      <p className="nurse-say" data-bad={bad || warn || undefined}>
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
      summary: rows.every((row) => row.ok) ? 'Boom—stabilized and ready to roll! 🚑✨' : "The nurse's job is not finished.",
      scene: [job.scene || 'handed-over'],
    })
  }
  const station = NURSE_STATIONS[stepper.index]
  const nurseRows = checkNurse(r)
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
          check={
            <>
              {nurseRows.every((row) => row.ok) && (
                <div className="sim-banner" data-testid="nurse-finish-banner">
                  Boom—stabilized and ready to roll! 🚑✨
                </div>
              )}
              <CheckCard rows={nurseRows} onContinue={finish} testId="nurse-check" />
            </>
          }
        >
          {station && <NurseStep key={station.key} station={station} run={r} api={api} />}
        </StepFrame>
      </div>
    </div>
  )
}
