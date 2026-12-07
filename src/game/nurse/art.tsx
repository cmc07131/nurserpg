/**
 * Painted plates and interactive scenes for Stations 1–5 of the A&E nurse bench:
 * History (with Mrs Lai dialogue + live obstetric triage chart), Signs (spot the clues + imminent alert),
 * Plan (clinical decision cards), Position (illustrated posture cards), and Field progress strip.
 */
import { useEffect, useState, type PointerEvent, type ReactNode, type Ref } from 'react'
import type { Station, StationRun } from '../station/play'
import { CrowningAtlas } from './clinicalArt'

const PLATE = (name: string) => `/nurse/plates/${name}.jpg`

type Chip = { label: string; on: boolean; hintId?: string }

export function Findings({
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

export function Plate({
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

function HitEllipse({
  id,
  title,
  shortTag,
  on,
  onPress,
  cx,
  cy,
  rx,
  ry,
  tagY,
}: {
  id: string
  title: string
  shortTag: string
  on: boolean
  onPress: () => void
  cx: number
  cy: number
  rx: number
  ry: number
  tagY?: number
}) {
  const ty = tagY ?? cy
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
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill={on ? 'rgba(29,107,69,0.22)' : 'rgba(180,83,9,0.08)'}
        stroke={on ? '#1d6b45' : 'rgba(255,252,248,0.85)'}
        strokeWidth={on ? 5 : 3}
        strokeDasharray={on ? undefined : '14 10'}
      />
      {on && (
        <g pointerEvents="none">
          <rect x={cx - 125} y={ty - 17} width="250" height="34" rx="17" fill="rgba(29,107,69,0.92)" />
          <text x={cx} y={ty + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#ffffff">
            ✓ {shortTag}
          </text>
        </g>
      )}
    </g>
  )
}

export function LookPicture({
  on,
  onSign,
}: {
  on: { crowning: boolean; perineum: boolean; anus: boolean; push: boolean }
  onSign: (sign: 'crowning' | 'perineum' | 'anus' | 'push') => void
}) {
  const allFound = on.crowning && on.perineum && on.anus && on.push
  return (
    <>
      <figure className="nurse-shot">
        <div className="nurse-plate-frame" data-testid="nurse-picture">
          <CrowningAtlas prefix="signs">
            <HitEllipse id="nurse-sign-crowning" title="Crowning" shortTag="Crowning" on={on.crowning} onPress={() => onSign('crowning')} cx={500} cy={305} rx={120} ry={145} />
            <HitEllipse id="nurse-sign-perineum" title="Bulging perineum" shortTag="Bulging" on={on.perineum} onPress={() => onSign('perineum')} cx={500} cy={472} rx={56} ry={30} tagY={468} />
            <HitEllipse id="nurse-sign-anus" title="Anus pouting" shortTag="Anus pouting" on={on.anus} onPress={() => onSign('anus')} cx={500} cy={527} rx={28} ry={22} tagY={556} />
          </CrowningAtlas>
        </div>
      </figure>
      <button type="button" className="nurse-quote" data-testid="nurse-sign-push" data-on={on.push || undefined} onClick={() => onSign('push')}>
        Mrs Lai: “I want to push now!”
      </button>
      <Findings
        items={[
          { label: 'Head stays (Crowning)', on: on.crowning },
          { label: 'Perineum bulging', on: on.perineum },
          { label: 'Anus pouting', on: on.anus },
          { label: 'Urge to push', on: on.push },
        ]}
      />
      {allFound && (
        <div className="sim-banner" data-tone="alert">
          🚨 ALERT! IMMINENT DELIVERY — Baby is arriving right now!
        </div>
      )}
    </>
  )
}

export type AskKey = 'contractions' | 'membraneRupture' | 'gravidaParity' | 'maturity' | 'anFollowup' | 'medicalHistory' | 'allergy'

const MRS_LAI_QUOTES: Record<AskKey, string> = {
  contractions: '“They’re really strong — lasting a full minute, coming every 2 minutes!”',
  membraneRupture: '“My waters broke just a few minutes ago — the fluid looked clear.”',
  gravidaParity: '“This is my second pregnancy; I had one normal delivery before (G2P1).”',
  maturity: '“I’m right at 39 weeks gestation.”',
  anFollowup: '“Yes, I went to all my antenatal follow-ups — everything was regular and normal.”',
  medicalHistory: '“Good past health — no medical conditions.”',
  allergy: '“No known drug allergies at all.”',
}

const CHART_VALUES: Record<AskKey, { short: string; value: string }> = {
  contractions: { short: 'Contractions', value: '1 min strong q2min' },
  membraneRupture: { short: 'Membranes', value: 'ROM mins ago · clear' },
  gravidaParity: { short: 'Gravida / Parity', value: 'G2P1' },
  maturity: { short: 'Maturity', value: '39 weeks' },
  anFollowup: { short: 'AN Follow-up', value: 'Regular & normal' },
  medicalHistory: { short: 'Medical Hx', value: 'GPH' },
  allergy: { short: 'Allergy', value: 'NKDA' },
}

export function AskScene({ on, onAsk, lastAsked }: { on: Record<AskKey, boolean>; onAsk: (key: AskKey) => void; lastAsked?: AskKey | null }) {
  const questions: { id: string; key: AskKey; label: string }[] = [
    { id: 'nurse-ask-contractions', key: 'contractions', label: 'Contractions' },
    { id: 'nurse-ask-membrane', key: 'membraneRupture', label: 'Membrane Rupture' },
    { id: 'nurse-ask-gravida', key: 'gravidaParity', label: 'Gravida and parity' },
    { id: 'nurse-ask-maturity', key: 'maturity', label: 'Maturity' },
    { id: 'nurse-ask-antenatal', key: 'anFollowup', label: 'AN follow-up' },
    { id: 'nurse-ask-medical', key: 'medicalHistory', label: 'Medical History' },
    { id: 'nurse-ask-allergy', key: 'allergy', label: 'Allergy' },
  ]
  const askedCount = questions.filter((q) => on[q.key]).length
  return (
    <>
      <Plate src={PLATE('ask')} alt="Mrs Lai in the A&E resuscitation room, late pregnancy, a nurse at the bedside taking a rapid history." />
      {lastAsked && (
        <div className="sim-speech" key={lastAsked}>
          <b>Mrs Lai</b>
          {MRS_LAI_QUOTES[lastAsked]}
        </div>
      )}
      <ul className="nurse-ask-qs">
        {questions.map((q) => (
          <li key={q.id}>
            <button type="button" className="nurse-ask-q" data-testid={q.id} data-on={on[q.key] || undefined} aria-pressed={on[q.key]} onClick={() => onAsk(q.key)}>
              {on[q.key] ? '✓ ' : ''}
              {q.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="sim-chart">
        <p className="sim-chart-head">
          <span>Obstetric Triage Notes · Mrs Lai (29F)</span>
          <span>
            {askedCount}/{questions.length} recorded
          </span>
        </p>
        <div className="sim-chart-grid">
          {questions.map((q) => (
            <div key={q.key} className="sim-chart-cell" data-on={on[q.key] || undefined}>
              <small>{CHART_VALUES[q.key].short}</small>
              <b>{on[q.key] ? CHART_VALUES[q.key].value : '—'}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Station 3: Immediate Action Plan */

const LETTERS = ['A', 'B', 'C', 'D']

export function PlanScene({ station, run, onChoose }: { station: Station; run: StationRun; onChoose: (id: string) => void }) {
  const picked = run.picked[station.key]
  const rightDone = Boolean(run.done['plan-b'])
  return (
    <>
      <Plate src={PLATE('room')} alt="The A&E resuscitation room, with Mrs Lai on the bed." />
      <div className="sim-decisions">
        {station.items.map((item, i) => {
          const isPicked = picked === item.id
          const isRight = Boolean(run.done[item.id])
          const isWrong = isPicked && !isRight
          return (
            <button
              key={item.id}
              type="button"
              className="sim-decision"
              data-testid={`nurse-${item.id}`}
              data-on={isRight || undefined}
              data-wrong={isWrong || undefined}
              aria-pressed={isPicked}
              onClick={() => onChoose(item.id)}
            >
              <span className="sim-decision-letter">{LETTERS[i]}</span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
      {rightDone && (
        <div className="sim-banner">
          ✓ Nice call! Now let’s team up with Midwife Ms Chiu and get ready to assist her for the delivery.
        </div>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- Station 4: Positioning for Delivery */

function PostureArt({ id }: { id: string }) {
  const bed = '#cbd5e1'
  const body = '#3b82f6'
  const skin = '#e8b494'
  const line = '#334155'
  if (id === 'position-a') {
    // Dorsal recumbent: supine, knees flexed & abducted
    return (
      <svg viewBox="0 0 140 62" aria-hidden="true">
        <rect x="8" y="46" width="124" height="8" rx="3" fill={bed} stroke={line} strokeWidth="1" />
        <rect x="12" y="38" width="22" height="8" rx="3" fill="#fff" stroke={line} strokeWidth="0.9" />
        <circle cx="24" cy="34" r="7" fill={skin} stroke={line} strokeWidth="1" />
        <path d="M31 38 L78 38 L78 46 L31 46 Z" fill={body} stroke={line} strokeWidth="1" />
        <path d="M50 38 Q62 24 74 38" fill={body} stroke={line} strokeWidth="1" />
        {/* Flexed knees */}
        <path d="M78 42 L96 22 L114 44" fill="none" stroke={skin} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M78 42 L96 22 L114 44" fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (id === 'position-b') {
    // Prone: face down flat
    return (
      <svg viewBox="0 0 140 62" aria-hidden="true">
        <rect x="8" y="46" width="124" height="8" rx="3" fill={bed} stroke={line} strokeWidth="1" />
        <circle cx="24" cy="40" r="7" fill={skin} stroke={line} strokeWidth="1" />
        <path d="M31 38 L82 38 L82 46 L31 46 Z" fill={body} stroke={line} strokeWidth="1" />
        <path d="M82 42 L122 42" fill="none" stroke={skin} strokeWidth="6" strokeLinecap="round" />
        <path d="M82 42 L122 42" fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }
  if (id === 'position-c') {
    // Fowler's: head elevated 60 degrees upright
    return (
      <svg viewBox="0 0 140 62" aria-hidden="true">
        <path d="M12 18 L52 46 L130 46 L130 54 L48 54 L8 24 Z" fill={bed} stroke={line} strokeWidth="1" />
        <circle cx="32" cy="18" r="7" fill={skin} stroke={line} strokeWidth="1" />
        <path d="M35 24 L56 44 L48 48 L28 29 Z" fill={body} stroke={line} strokeWidth="1" />
        <path d="M54 43 L116 43" fill="none" stroke={skin} strokeWidth="6" strokeLinecap="round" />
        <path d="M54 43 L116 43" fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }
  // Sims': lateral semi-prone with top knee drawn up
  return (
    <svg viewBox="0 0 140 62" aria-hidden="true">
      <rect x="8" y="46" width="124" height="8" rx="3" fill={bed} stroke={line} strokeWidth="1" />
      <circle cx="26" cy="36" r="7" fill={skin} stroke={line} strokeWidth="1" />
      <path d="M33 35 L80 39 L78 46 L33 45 Z" fill={body} stroke={line} strokeWidth="1" />
      <path d="M80 42 L120 44" fill="none" stroke={skin} strokeWidth="5" strokeLinecap="round" />
      <path d="M78 40 L94 28 L108 38" fill="none" stroke={skin} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M78 40 L94 28 L108 38" fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const POSTURE_SUB: Record<string, string> = {
  'position-a': 'Supine, knees flexed & apart',
  'position-b': 'Lying flat face down',
  'position-c': 'Upright seated 45–60°',
  'position-d': 'Left lateral semi-prone',
}

export function PositionScene({ station, run, onChoose }: { station: Station; run: StationRun; onChoose: (id: string) => void }) {
  const picked = run.picked[station.key]
  return (
    <>
      <Plate src={PLATE('lithotomy-frame')} alt="The bed frame used for a dorsal recumbent position." />
      <div className="sim-postures">
        {station.items.map((item, i) => {
          const isPicked = picked === item.id
          const isRight = Boolean(run.done[item.id])
          const isWrong = isPicked && !isRight
          return (
            <button
              key={item.id}
              type="button"
              className="sim-posture"
              data-testid={`nurse-${item.id}`}
              data-on={isRight || undefined}
              data-wrong={isWrong || undefined}
              aria-pressed={isPicked}
              onClick={() => onChoose(item.id)}
            >
              <PostureArt id={item.id} />
              <b>
                {LETTERS[i]}. {item.label}
              </b>
              <small>{POSTURE_SUB[item.id] ?? ''}</small>
            </button>
          )
        })}
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- Station 5: Sterile Field Visual Strip */

const FIELD_TAGS = [
  { id: 'field-ppe', label: '1. Full PPE & Gloves' },
  { id: 'field-cleanse', label: '2. Antiseptic Cleanse' },
  { id: 'field-drape', label: '3. Sterile Drape' },
  { id: 'field-pad', label: '4. Anus Pad' },
  { id: 'field-dish', label: '5. Kidney Dish Kit' },
]

export function FieldProgress({ done }: { done: Record<string, true> }) {
  const nextIdx = FIELD_TAGS.findIndex((t) => !done[t.id])
  return (
    <div className="sim-strip" aria-label="Sterile field preparation progress">
      {FIELD_TAGS.map((t, i) => (
        <span key={t.id} className="sim-pill" data-on={done[t.id] || undefined} data-next={i === nextIdx || undefined}>
          {done[t.id] ? '✓ ' : ''}
          {t.label}
        </span>
      ))}
    </div>
  )
}

export function plateSrc(name: string) {
  return PLATE(name)
}
