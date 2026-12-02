/**
 * The A&E nurse journey, rebuilt as a clinical teaching studio:
 * large painted plates you inspect, not a 240-pixel schematic sprite map.
 *
 * Clinical flags, scoring, and test ids stay in the model / journey.
 * New hit geometry is in this file, in a 1000×750 space (4:3 plates)
 * or the existing CLAMP_PICTURE 240×120 space (so the 4 cm journey tap still lands).
 */
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type Ref } from 'react'
import { toLocal } from '../bench/kit'
import { CLAMP_PICTURE, MIN_CLAMP_CM, cmAt, type NurseRun } from './model'

const PLATE = (name: string) => `/nurse/plates/${name}.jpg`

type Chip = { label: string; on: boolean; hintId?: string }

function Findings({
  items,
  note,
  bad = false,
  onHint,
}: {
  items: Chip[]
  note?: string
  bad?: boolean
  onHint?: (id: string | null) => void
}) {
  const [pinned, setPinned] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const active = hovered ?? pinned

  function emit(nextHover: string | null, nextPin: string | null) {
    setHovered(nextHover)
    setPinned(nextPin)
    onHint?.(nextHover ?? nextPin)
  }

  useEffect(() => {
    if (pinned && items.some((item) => item.hintId === pinned && item.on)) emit(hovered, null)
    if (hovered && items.some((item) => item.hintId === hovered && item.on)) emit(null, pinned)
  }, [items, pinned, hovered])

  return (
    <div className="nurse-caption">
      {items.length > 0 && (
        <ul className="nurse-legend">
          {items.map((item) => (
            <li key={item.label} data-on={item.on ? '' : undefined}>
              {item.hintId && onHint && !item.on ? (
                <button
                  type="button"
                  className="nurse-hint-chip"
                  data-hinted={item.hintId === active ? '' : undefined}
                  onClick={() => emit(hovered, item.hintId === pinned ? null : item.hintId!)}
                  onMouseEnter={() => emit(item.hintId!, pinned)}
                  onMouseLeave={() => emit(null, pinned)}
                >
                  {item.label}
                </button>
              ) : (
                item.label
              )}
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className="nurse-say" data-bad={bad || undefined}>
          {note}
        </p>
      )}
    </div>
  )
}

function useChipHint(plateOf?: Record<string, string>) {
  const [hint, setHint] = useState<string | null>(null)
  useEffect(() => {
    if (!hint || !plateOf) return
    const id = plateOf[hint]
    if (!id) return
    const root = document.querySelector('.nurse-bench') ?? document
    root.querySelector(`[data-nurse-plate="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [hint, plateOf])
  return [hint, setHint] as const
}

function Plate({
  src,
  alt,
  viewBox = '0 0 1000 750',
  testId,
  plateId,
  children,
  svgRef,
  onPointerDown,
}: {
  src: string
  alt: string
  viewBox?: string
  testId?: string
  plateId?: string
  children?: ReactNode
  svgRef?: Ref<SVGSVGElement>
  onPointerDown?: (event: PointerEvent<SVGSVGElement>) => void
}) {
  return (
    <figure className="nurse-shot" data-nurse-plate={plateId}>
      <div className="nurse-plate-frame" data-testid={testId}>
        <img src={src} alt={alt} draggable={false} />
        {(children || onPointerDown) && (
          <svg ref={svgRef} viewBox={viewBox} className="nurse-hotspots" aria-hidden={onPointerDown ? undefined : true} onPointerDown={onPointerDown}>
            {children}
          </svg>
        )}
      </div>
    </figure>
  )
}

function Hit({
  id,
  title,
  on,
  onPress,
  x,
  y,
  w,
  h,
  rx = 10,
  hinted = false,
}: {
  id: string
  title: string
  on: boolean
  onPress: () => void
  x: number
  y: number
  w: number
  h: number
  rx?: number
  hinted?: boolean
}) {
  const showHint = hinted && !on
  return (
    <g
      data-testid={id}
      onPointerDown={(e) => {
        e.stopPropagation()
        onPress()
      }}
      style={{ cursor: 'pointer' }}
      role="button"
      aria-label={title}
      aria-pressed={on}
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill={on ? 'rgba(29,107,69,0.18)' : showHint ? 'rgba(29,107,69,0.10)' : 'rgba(255,255,255,0.0)'}
        stroke={on || showHint ? '#1d6b45' : 'rgba(28,25,23,0.0)'}
        strokeWidth={on ? 4 : showHint ? 3 : 0}
        strokeDasharray={showHint ? '10 8' : undefined}
      />
      {on && <circle cx={x + w - 18} cy={y + 18} r={9} fill="#1d6b45" />}
    </g>
  )
}

function HitEllipse({
  id,
  title,
  on,
  onPress,
  cx,
  cy,
  rx,
  ry,
}: {
  id: string
  title: string
  on: boolean
  onPress: () => void
  cx: number
  cy: number
  rx: number
  ry: number
}) {
  return (
    <g
      data-testid={id}
      onPointerDown={(e) => {
        e.stopPropagation()
        onPress()
      }}
      style={{ cursor: 'pointer' }}
      role="button"
      aria-label={title}
      aria-pressed={on}
    >
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={on ? 'rgba(29,107,69,0.18)' : 'transparent'} stroke={on ? '#1d6b45' : 'transparent'} strokeWidth={on ? 4 : 0} />
    </g>
  )
}

/* ---------------------------------------------------------------- look */

export function LookPicture({ run, onSign }: { run: NurseRun; onSign: (sign: 'crowning' | 'perineum' | 'anus' | 'push') => void }) {
  return (
    <>
      <Plate src={PLATE('look')} alt="Lithotomy view in the A&E resuscitation room: a wet occiput is crowning, the perineum is bulging, and the anus is pouting." testId="nurse-picture">
        <HitEllipse id="nurse-sign-crowning" title="Crowning" on={run.crowning} onPress={() => onSign('crowning')} cx={500} cy={305} rx={120} ry={145} />
        <HitEllipse id="nurse-sign-perineum" title="Bulging perineum" on={run.perineum} onPress={() => onSign('perineum')} cx={500} cy={472} rx={48} ry={28} />
        <HitEllipse id="nurse-sign-anus" title="Pouting anus" on={run.anus} onPress={() => onSign('anus')} cx={500} cy={527} rx={22} ry={20} />
      </Plate>
      <button type="button" className="nurse-quote" data-testid="nurse-sign-push" data-on={run.push || undefined} onClick={() => onSign('push')}>
        “I have to push!”
      </button>
      <Findings
        items={[
          { label: 'Head stays', on: run.crowning },
          { label: 'Perineum bulging', on: run.perineum },
          { label: 'Anus pouting', on: run.anus },
          { label: 'She has to push', on: run.push },
        ]}
        note="Tap what you can see, and what she says."
      />
    </>
  )
}

/* ---------------------------------------------------------------- ask */

export type AskKey = 'contractions' | 'membraneRupture' | 'gravidaParity' | 'maturity' | 'anFollowup' | 'medicalHistory' | 'allergy'

export function AskScene({ run, onAsk }: { run: NurseRun; onAsk: (key: AskKey) => void }) {
  const [line, setLine] = useState('Tap a question. She answers.')
  function ask(key: AskKey, said: string) {
    setLine(said)
    onAsk(key)
  }
  const questions: { id: string; key: AskKey; label: string; title: string; said: string; on: boolean }[] = [
    { id: 'nurse-ask-contractions', key: 'contractions', label: 'Contractions', title: 'Contractions', said: '1 min strong contraction every 2 min.', on: run.contractions },
    { id: 'nurse-ask-membrane', key: 'membraneRupture', label: 'Membrane Rupture', title: 'Membrane Rupture', said: 'Few mins ago with clear fluid.', on: run.membraneRupture },
    { id: 'nurse-ask-gravida', key: 'gravidaParity', label: 'Gravida and parity', title: 'Gravida and parity', said: 'G2P1', on: run.gravidaParity },
    { id: 'nurse-ask-maturity', key: 'maturity', label: 'Maturity', title: 'Maturity', said: '39 weeks', on: run.maturity },
    { id: 'nurse-ask-antenatal', key: 'anFollowup', label: 'AN follow-up', title: 'AN follow-up', said: 'Regular and normal', on: run.anFollowup },
    { id: 'nurse-ask-medical', key: 'medicalHistory', label: 'Medical History', title: 'Medical History', said: 'GPH', on: run.medicalHistory },
    { id: 'nurse-ask-allergy', key: 'allergy', label: 'Allergy', title: 'Allergy', said: 'NKDA', on: run.allergy },
  ]
  return (
    <>
      <Plate src={PLATE('ask')} alt="Mrs Lai in the A&E resuscitation room, late pregnancy, a nurse at the bedside taking a rapid history." />
      <div className="nurse-caption">
        <ul className="nurse-ask-qs">
          {questions.map((q) => (
            <li key={q.id}>
              <button type="button" className="nurse-ask-q" data-testid={q.id} data-on={q.on || undefined} aria-pressed={q.on} aria-label={q.title} onClick={() => ask(q.key, q.said)}>
                {q.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="nurse-say">{line}</p>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- prepare */

export function PrepareScene({
  run,
  onFlag,
}: {
  run: NurseRun
  onFlag: (key: 'ppe' | 'set' | 'pad' | 'drugOut' | 'bottles' | 'form' | 'explain' | 'consent') => void
}) {
  const [hint, setHint] = useChipHint()
  return (
    <>
      <Plate plateId="prepare" src={PLATE('prepare')} alt="A delivery trolley laid out in the A&E resuscitation room, with Mrs Lai on the bed and the nurse putting on a waterproof gown.">
        <Hit id="nurse-explain" title="Explain and stay" on={run.explain} onPress={() => onFlag('explain')} hinted={hint === 'explain'} x={240} y={16} w={280} h={100} />
        <Hit id="nurse-consent" title="Verbal consent if a cut is needed" on={run.consent} onPress={() => onFlag('consent')} hinted={hint === 'consent'} x={200} y={120} w={300} h={90} />
        <Hit id="nurse-ppe" title="PPE" on={run.ppe} onPress={() => onFlag('ppe')} hinted={hint === 'ppe'} x={560} y={10} w={420} h={360} />
        <Hit id="nurse-pad" title="Chlorhexidine and a maternity pad" on={run.pad} onPress={() => onFlag('pad')} hinted={hint === 'pad'} x={30} y={300} w={470} h={200} />
        <Hit id="nurse-set" title="Sterile delivery set" on={run.set} onPress={() => onFlag('set')} hinted={hint === 'set'} x={20} y={500} w={490} h={240} />
        <Hit id="nurse-drug-out" title="Syntometrine 1 ml on the trolley" on={run.drugOut} onPress={() => onFlag('drugOut')} hinted={hint === 'drugOut'} x={520} y={390} w={110} h={220} />
        <Hit id="nurse-bottles" title="EDTA and clotted bottles" on={run.bottles} onPress={() => onFlag('bottles')} hinted={hint === 'bottles'} x={600} y={500} w={200} h={200} />
        <Hit id="nurse-form" title="BBA/BOA form" on={run.form} onPress={() => onFlag('form')} hinted={hint === 'form'} x={800} y={370} w={190} h={280} />
      </Plate>
      <Findings
        items={[
          { label: 'PPE', on: run.ppe, hintId: 'ppe' },
          { label: 'Delivery set', on: run.set, hintId: 'set' },
          { label: 'Chlorhexidine and pad', on: run.pad, hintId: 'pad' },
          { label: 'Syntometrine out', on: run.drugOut, hintId: 'drugOut' },
          { label: 'Both bottles', on: run.bottles, hintId: 'bottles' },
          { label: 'BBA/BOA', on: run.form, hintId: 'form' },
          { label: 'Explained, stayed', on: run.explain, hintId: 'explain' },
          { label: 'Consent', on: run.consent, hintId: 'consent' },
        ]}
        onHint={setHint}
        note="Syntometrine stays on the trolley until a second twin is excluded."
      />
    </>
  )
}

/* ---------------------------------------------------------------- birth */

const BIRTH_HINT_PLATE: Record<string, string> = {
  time: 'birth-time',
  cord: 'birth-baby',
  liquor: 'birth-liquor',
  shown: 'birth-show',
  birthmark: 'birth-skin',
}

export function BirthScene({ run, onFlag }: { run: NurseRun; onFlag: (key: 'time' | 'cord' | 'liquor' | 'shown' | 'birthmark') => void }) {
  const [hint, setHint] = useChipHint(BIRTH_HINT_PLATE)
  const progress = !run.time ? 'birth-time' : !run.cord ? 'birth-baby' : !run.liquor ? 'birth-liquor' : !run.shown ? 'birth-show' : 'birth-skin'
  const plate = (hint && BIRTH_HINT_PLATE[hint]) || progress
  const alt =
    plate === 'birth-time'
      ? 'Midwife Ms Chiu holds the wrapped newborn; the wall clock is there to call the time of birth.'
      : plate === 'birth-baby'
        ? 'Midwife Ms Chiu holds the wrapped newborn; the neck is clear, with no cord around it.'
        : plate === 'birth-liquor'
          ? 'A tray in the foreground shows clear liquor; the wrapped newborn is with Mrs Lai.'
          : plate === 'birth-show'
            ? 'The wrapped newborn is shown to Mrs Lai; she sees a girl.'
            : 'The newborn’s back and shoulder on a hospital cot, wrapped below, with no birthmark.'
  return (
    <>
      <Plate plateId={plate} src={PLATE(plate)} alt={alt}>
        {plate === 'birth-time' && <Hit id="nurse-time" title="Time of birth" on={run.time} onPress={() => onFlag('time')} hinted={hint === 'time'} x={35} y={0} w={185} h={195} />}
        {plate === 'birth-baby' && <Hit id="nurse-cord" title="No cord around the neck" on={run.cord} onPress={() => onFlag('cord')} hinted={hint === 'cord'} x={370} y={230} w={560} h={480} />}
        {plate === 'birth-liquor' && <Hit id="nurse-liquor" title="Liquor clear" on={run.liquor} onPress={() => onFlag('liquor')} hinted={hint === 'liquor'} x={20} y={400} w={960} h={340} />}
        {plate === 'birth-show' && <Hit id="nurse-show" title="Baby shown, sex stated" on={run.shown} onPress={() => onFlag('shown')} hinted={hint === 'shown'} x={240} y={250} w={500} h={420} />}
        {plate === 'birth-skin' && <Hit id="nurse-look" title="No birthmark" on={run.birthmark} onPress={() => onFlag('birthmark')} hinted={hint === 'birthmark'} x={70} y={220} w={650} h={500} />}
      </Plate>
      <Findings
        items={[
          { label: 'Time called', on: run.time, hintId: 'time' },
          { label: 'No cord on the neck', on: run.cord, hintId: 'cord' },
          { label: 'Liquor clear', on: run.liquor, hintId: 'liquor' },
          { label: 'Shown: a girl', on: run.shown, hintId: 'shown' },
          { label: 'No birthmark', on: run.birthmark, hintId: 'birthmark' },
        ]}
        onHint={setHint}
        note="Midwife Ms Chiu delivers. You call it, look, and show the baby."
      />
    </>
  )
}

export function ClampPicture({ run, onPick }: { run: NurseRun; onPick: (cm: number) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const p = CLAMP_PICTURE
  const xAt = (cm: number) => p.umbilicusX + cm * p.pxPerCm
  const placed = run.clampCm
  const close = placed !== null && placed < MIN_CLAMP_CM
  const secondCm = placed === null ? null : Math.min(placed + 1.6, (p.w - 18 - p.umbilicusX) / p.pxPerCm)
  const note =
    placed === null
      ? 'Tap the baby’s side of the cord, 2.5 cm or further from the umbilicus.'
      : close
        ? `${placed.toFixed(1)} cm is too close.`
        : `${placed.toFixed(1)} cm. A second clamp further along, then cut between them.`
  return (
    <>
      <Plate
        src={PLATE('clamp')}
        alt="Teaching plate of the umbilical cord, with a centimetre ruler from the umbilicus."
        viewBox={`0 0 ${p.w} ${p.h}`}
        testId="nurse-clamp-picture"
        svgRef={svg}
        onPointerDown={(e) => {
          const pt = toLocal(svg.current, e)
          if (!pt) return
          const cm = cmAt(pt.x, pt.y)
          if (cm === null) return
          onPick(cm)
        }}
      >
        {placed !== null && <IvoryClamp x={xAt(placed)} y={p.cordY} bad={close} />}
        {placed !== null && !close && secondCm !== null && <IvoryClamp x={xAt(secondCm)} y={p.cordY} />}
      </Plate>
      <Findings items={[]} note={note} bad={close} />
    </>
  )
}

function IvoryClamp({ x, y, bad = false }: { x: number; y: number; bad?: boolean }) {
  const fill = bad ? '#9a1020' : '#f3efe4'
  const edge = bad ? '#6a0c16' : '#c4b89a'
  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x - 7} y={y - 16} width={14} height={32} rx={3} fill={fill} stroke={edge} strokeWidth={1.5} />
      <rect x={x - 5} y={y - 6} width={10} height={3} fill={edge} />
      <rect x={x - 5} y={y + 3} width={10} height={3} fill={edge} />
    </g>
  )
}

/* ---------------------------------------------------------------- drug */

const DRUG_HINT_PLATE: Record<string, string> = {
  palpated: 'palpate',
  syntometrine: 'thigh',
  drugTime: 'clock',
  edta: 'tubes',
  clotted: 'tubes',
}

export function DrugScene({
  run,
  onPalpate,
  onInject,
  onFlag,
}: {
  run: NurseRun
  onPalpate: () => void
  onInject: () => void
  onFlag: (key: 'drugTime' | 'edta' | 'clotted') => void
}) {
  const [hint, setHint] = useChipHint(DRUG_HINT_PLATE)
  const early = run.drugEarly
  const note = early
    ? 'Too soon. Feel for one baby before the injection.'
    : run.syntometrine
      ? 'Syntometrine 1 ml is in the muscle. Label both bottles Lai.'
      : run.palpated
        ? 'One baby. Give 1 ml into the thigh.'
        : 'Both hands on the abdomen before any injection.'
  return (
    <>
      <Plate plateId="palpate" src={PLATE('drug-palpate')} alt="Gloved hands palpating the abdomen, excluding a second twin.">
        <Hit id="nurse-palpate" title="Palpate: no second twin" on={run.palpated} onPress={onPalpate} hinted={hint === 'palpated'} x={180} y={140} w={680} h={460} />
      </Plate>
      <Plate plateId="thigh" src={PLATE('drug-thigh')} alt="Intramuscular injection into a realistic adult lateral thigh.">
        <Hit id="nurse-syntometrine" title="Syntometrine 1 ml IM" on={run.syntometrine} onPress={onInject} hinted={hint === 'syntometrine'} x={420} y={180} w={500} h={320} />
      </Plate>
      <div className="nurse-split">
        <Plate plateId="tubes" src={PLATE('tubes')} alt="EDTA purple-cap and plain red-cap blood tubes, and a clear 1 ml ampoule.">
          <Hit id="nurse-label-edta" title="Label the EDTA bottle" on={run.edta} onPress={() => onFlag('edta')} hinted={hint === 'edta'} x={240} y={120} w={210} h={530} />
          <Hit id="nurse-label-clotted" title="Label the clotted bottle" on={run.clotted} onPress={() => onFlag('clotted')} hinted={hint === 'clotted'} x={460} y={120} w={220} h={530} />
        </Plate>
        <Plate plateId="clock" src={PLATE('ask')} alt="The resuscitation-room clock, to record the injection time.">
          <Hit id="nurse-drug-time" title="Record the injection time" on={run.drugTime} onPress={() => onFlag('drugTime')} hinted={hint === 'drugTime'} x={280} y={20} w={220} h={200} />
        </Plate>
      </div>
      <Findings
        items={[
          { label: 'Palpated', on: run.palpated, hintId: 'palpated' },
          { label: 'Syntometrine 1 ml IM', on: run.syntometrine && !run.drugEarly, hintId: 'syntometrine' },
          { label: 'Time written', on: run.drugTime, hintId: 'drugTime' },
          { label: 'EDTA labelled', on: run.edta, hintId: 'edta' },
          { label: 'Clotted labelled', on: run.clotted, hintId: 'clotted' },
        ]}
        onHint={setHint}
        note={note}
        bad={early}
      />
    </>
  )
}

/* ---------------------------------------------------------------- mother */

const MOTHER_HINT_PLATE: Record<string, string> = {
  gush: 'separation',
  lengthen: 'separation',
  fundus: 'fundus',
  vessels: 'vessels',
  bag: 'placenta',
  padOn: 'care',
  warm: 'care',
  loss: 'care',
  pulse: 'care',
}

export function MotherScene({
  run,
  onFlag,
}: {
  run: NurseRun
  onFlag: (key: 'gush' | 'lengthen' | 'fundus' | 'vessels' | 'bag' | 'padOn' | 'warm' | 'loss' | 'pulse') => void
}) {
  const [hint, setHint] = useChipHint(MOTHER_HINT_PLATE)
  return (
    <>
      <Plate plateId="separation" src={PLATE('separation')} alt="After the birth: the cord lengthens on its own, and there is a modest gush. You do not pull.">
        <Hit id="nurse-sign-gush" title="A gush" on={run.gush} onPress={() => onFlag('gush')} hinted={hint === 'gush'} x={430} y={560} w={320} h={160} />
        <Hit id="nurse-sign-length" title="The cord lengthens" on={run.lengthen} onPress={() => onFlag('lengthen')} hinted={hint === 'lengthen'} x={420} y={280} w={200} h={320} />
      </Plate>
      <Plate plateId="fundus" src={PLATE('drug-palpate')} alt="The fundus, felt with both hands: firm, globular, and risen.">
        <Hit id="nurse-sign-fundus" title="Fundus firm and risen" on={run.fundus} onPress={() => onFlag('fundus')} hinted={hint === 'fundus'} x={180} y={140} w={680} h={460} />
      </Plate>
      <Plate plateId="vessels" src={PLATE('vessels')} alt="The cut end of the cord: two arteries and one vein in Wharton’s jelly.">
        <Hit id="nurse-vessels" title="Two arteries and one vein" on={run.vessels} onPress={() => onFlag('vessels')} hinted={hint === 'vessels'} x={300} y={180} w={400} h={400} />
      </Plate>
      <Plate plateId="placenta" src={PLATE('placenta')} alt="The placenta sealed in a labelled specimen bag.">
        <Hit id="nurse-bag" title="Placenta in a labelled bag" on={run.bag} onPress={() => onFlag('bag')} hinted={hint === 'bag'} x={280} y={160} w={440} h={480} />
      </Plate>
      <Plate plateId="care" src={PLATE('mother-care')} alt="Aftercare at the bedside: pulse, a maternity pad, a warm blanket, and a dish to estimate loss.">
        <Hit id="nurse-pulse" title="Pulse rechecked" on={run.pulse} onPress={() => onFlag('pulse')} hinted={hint === 'pulse'} x={430} y={320} w={280} h={210} />
        <Hit id="nurse-warm" title="Warm and dry" on={run.warm} onPress={() => onFlag('warm')} hinted={hint === 'warm'} x={180} y={450} w={300} h={180} />
        <Hit id="nurse-pad-on" title="Maternity pad on" on={run.padOn} onPress={() => onFlag('padOn')} hinted={hint === 'padOn'} x={500} y={560} w={290} h={160} />
        <Hit id="nurse-loss" title="Blood loss estimated" on={run.loss} onPress={() => onFlag('loss')} hinted={hint === 'loss'} x={340} y={600} w={200} h={130} />
      </Plate>
      <Findings
        items={[
          { label: 'Gush', on: run.gush, hintId: 'gush' },
          { label: 'Cord lengthens', on: run.lengthen, hintId: 'lengthen' },
          { label: 'Fundus risen', on: run.fundus, hintId: 'fundus' },
          { label: 'Two arteries, one vein', on: run.vessels, hintId: 'vessels' },
          { label: 'Placenta bagged', on: run.bag, hintId: 'bag' },
          { label: 'Maternity pad', on: run.padOn, hintId: 'padOn' },
          { label: 'Warm and dry', on: run.warm, hintId: 'warm' },
          { label: 'Loss estimated', on: run.loss, hintId: 'loss' },
          { label: 'Pulse rechecked', on: run.pulse, hintId: 'pulse' },
        ]}
        onHint={setHint}
        note="Watch. It separates on its own. Do not pull."
      />
    </>
  )
}

/* ---------------------------------------------------------------- handover */

export function HandoverScene({
  run,
  onFlag,
}: {
  run: NurseRun
  onFlag: (key: 'stable' | 'ward' | 'specimens' | 'papers' | 'escort') => void
}) {
  const [hint, setHint] = useChipHint()
  return (
    <>
      <Plate plateId="handover" src={PLATE('handover')} alt="Handover: a stable mother, the labour-ward telephone, labelled bottles and papers on a tray, and a nurse ready with the transfer bag.">
        <Hit id="nurse-stable" title="Mother and baby stable" on={run.stable} onPress={() => onFlag('stable')} hinted={hint === 'stable'} x={80} y={80} w={420} h={440} />
        <Hit id="nurse-ward" title="Labour ward called" on={run.ward} onPress={() => onFlag('ward')} hinted={hint === 'ward'} x={500} y={80} w={130} h={180} />
        <Hit id="nurse-escort" title="Escort with the transfer bag and a phone" on={run.escort} onPress={() => onFlag('escort')} hinted={hint === 'escort'} x={630} y={40} w={350} h={700} />
        <Hit id="nurse-specimens" title="Bottles and placenta go with her" on={run.specimens} onPress={() => onFlag('specimens')} hinted={hint === 'specimens'} x={70} y={560} w={340} h={180} />
        <Hit id="nurse-papers" title="A&E charts and BBA/BOA" on={run.papers} onPress={() => onFlag('papers')} hinted={hint === 'papers'} x={410} y={560} w={270} h={180} />
      </Plate>
      <Findings
        items={[
          { label: 'Both stable', on: run.stable, hintId: 'stable' },
          { label: 'Labour ward called', on: run.ward, hintId: 'ward' },
          { label: 'Specimens with her', on: run.specimens, hintId: 'specimens' },
          { label: 'Charts and BBA/BOA', on: run.papers, hintId: 'papers' },
          { label: 'Escort, bag, phone', on: run.escort, hintId: 'escort' },
        ]}
        onHint={setHint}
        note="Phone the ward, pack the tray, and walk with them."
      />
    </>
  )
}
