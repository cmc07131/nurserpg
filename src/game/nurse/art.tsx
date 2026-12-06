/**
 * Painted plates for the nurse bench, and the ask and look controls the journey already taps.
 */
import { useEffect, useState, type PointerEvent, type ReactNode, type Ref } from 'react'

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

export function LookPicture({
  on,
  onSign,
}: {
  on: { crowning: boolean; perineum: boolean; anus: boolean; push: boolean }
  onSign: (sign: 'crowning' | 'perineum' | 'anus' | 'push') => void
}) {
  return (
    <>
      <Plate src={PLATE('look')} alt="Lithotomy view in the A&E resuscitation room: a wet occiput is crowning, the perineum is bulging, and the anus is pouting." testId="nurse-picture">
        <HitEllipse id="nurse-sign-crowning" title="Crowning" on={on.crowning} onPress={() => onSign('crowning')} cx={500} cy={305} rx={120} ry={145} />
        <HitEllipse id="nurse-sign-perineum" title="Bulging perineum" on={on.perineum} onPress={() => onSign('perineum')} cx={500} cy={472} rx={48} ry={28} />
        <HitEllipse id="nurse-sign-anus" title="Pouting anus" on={on.anus} onPress={() => onSign('anus')} cx={500} cy={527} rx={22} ry={20} />
      </Plate>
      <button type="button" className="nurse-quote" data-testid="nurse-sign-push" data-on={on.push || undefined} onClick={() => onSign('push')}>
        “I want to push now!”
      </button>
      <Findings
        items={[
          { label: 'Head stays', on: on.crowning },
          { label: 'Perineum bulging', on: on.perineum },
          { label: 'Anus pouting', on: on.anus },
          { label: 'She wants to push', on: on.push },
        ]}
      />
    </>
  )
}

export type AskKey = 'contractions' | 'membraneRupture' | 'gravidaParity' | 'maturity' | 'anFollowup' | 'medicalHistory' | 'allergy'

export function AskScene({ on, onAsk }: { on: Record<AskKey, boolean>; onAsk: (key: AskKey) => void }) {
  const questions: { id: string; key: AskKey; label: string }[] = [
    { id: 'nurse-ask-contractions', key: 'contractions', label: 'Contractions' },
    { id: 'nurse-ask-membrane', key: 'membraneRupture', label: 'Membrane Rupture' },
    { id: 'nurse-ask-gravida', key: 'gravidaParity', label: 'Gravida and parity' },
    { id: 'nurse-ask-maturity', key: 'maturity', label: 'Maturity' },
    { id: 'nurse-ask-antenatal', key: 'anFollowup', label: 'AN follow-up' },
    { id: 'nurse-ask-medical', key: 'medicalHistory', label: 'Medical History' },
    { id: 'nurse-ask-allergy', key: 'allergy', label: 'Allergy' },
  ]
  return (
    <>
      <Plate src={PLATE('ask')} alt="Mrs Lai in the A&E resuscitation room, late pregnancy, a nurse at the bedside taking a rapid history." />
      <ul className="nurse-ask-qs">
        {questions.map((q) => (
          <li key={q.id}>
            <button type="button" className="nurse-ask-q" data-testid={q.id} data-on={on[q.key] || undefined} aria-pressed={on[q.key]} onClick={() => onAsk(q.key)}>
              {q.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function plateSrc(name: string) {
  return PLATE(name)
}
