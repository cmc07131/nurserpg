/**
 * Stations 5–12 interactive bedside scenes for the A&E nurse bench:
 * Station 5 hands-on sterile field setup (drag PPE onto Nurse Wong, drag & scrub chlorhexidine
 * on perineum, place sterile drape under buttocks, maternity pad over anus, kidney dish on field),
 * live CTG push coaching, newborn timing/drying/Apgar/60s clamping, palpate-then-IM syntometrine,
 * medical-atlas placental separation signs, placenta inspection + vessels cross-section + scale,
 * cord blood draw + tube fill, and postpartum maternal check + handover.
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { sfx } from '../sfx'
import { plateSrc } from './art'
import { DeliveryFieldAtlas, PlacentaAtlas, SeparationAtlas, VesselsAtlas } from './clinicalArt'
import { BIRTH_CLOCK_RATE, fhrAt, toco, wavePhase, type WavePhase } from './ctg'

type Done = Record<string, true>
type Act = (id: string) => void
type Miss = (text: string) => void

const PHASE_WORD: Record<WavePhase, string> = { rise: 'RISING', fade: 'FADING', rest: 'BETWEEN' }
const PHASE_GUIDE: Record<WavePhase, string> = {
  rise: '↗ WAVE RISING — Coach PUSH now!',
  fade: '↘ WAVE FADING — Coach PANT & REST!',
  rest: '— Rest between contractions',
}

function Frame({ src, alt, children }: { src: string; alt: string; children?: ReactNode }) {
  return (
    <figure className="nurse-shot">
      <div className="nurse-plate-frame">
        <img src={src} alt={alt} draggable={false} />
        {children}
      </div>
    </figure>
  )
}

function useRub(onDone: () => void, need = 72) {
  const dist = useRef(0)
  const last = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)
  const [pct, setPct] = useState(0)
  return {
    pct,
    handlers: {
      onPointerDown(e: ReactPointerEvent) {
        if (fired.current) return
        dist.current = 0
        setPct(0)
        last.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      },
      onPointerMove(e: ReactPointerEvent) {
        if (!last.current || fired.current) return
        const step = Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y)
        dist.current += step
        last.current = { x: e.clientX, y: e.clientY }
        const nextPct = Math.min(100, Math.round((dist.current / need) * 100))
        setPct(nextPct)
        if (step > 4 && nextPct % 25 < 6) sfx.swab()
        if (dist.current >= need) {
          fired.current = true
          last.current = null
          setPct(100)
          onDone()
        }
      },
      onPointerUp() {
        last.current = null
        if (!fired.current) setPct(0)
      },
    },
  }
}

function Hot({
  id,
  label,
  tag,
  on,
  active = false,
  style,
  onPress,
  rub,
}: {
  id: string
  label: string
  tag?: string
  on: boolean
  active?: boolean
  style: CSSProperties
  onPress?: () => void
  rub?: () => void
}) {
  const { pct, handlers } = useRub(() => rub?.())
  return (
    <button
      type="button"
      className="nurse-hit"
      data-testid={id}
      data-on={on || undefined}
      data-active={active && !on ? 'true' : undefined}
      aria-label={label}
      aria-pressed={on}
      style={style}
      onClick={rub ? undefined : onPress}
      onPointerDown={rub && !on ? handlers.onPointerDown : undefined}
      onPointerMove={rub && !on ? handlers.onPointerMove : undefined}
      onPointerUp={rub && !on ? handlers.onPointerUp : undefined}
    >
      {rub && !on && pct > 0 && (
        <span className="sim-rub-bar" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </span>
      )}
      {tag && <span className="nurse-hit-tag">{on ? `✓ ${tag}` : tag}</span>}
    </button>
  )
}

function Draggable({
  testId,
  className,
  style,
  on,
  label,
  children,
  onDrop,
  onClick,
}: {
  testId: string
  className?: string
  style?: CSSProperties
  on?: boolean
  label: string
  children: ReactNode
  onDrop: (target: HTMLElement | null) => void
  onClick?: () => void
}) {
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const moved = useRef(false)
  function down(e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    origin.current = { x: e.clientX, y: e.clientY }
    moved.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!origin.current) return
    if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 4) moved.current = true
    if (moved.current) setGhost({ x: e.clientX, y: e.clientY })
  }
  function up(e: ReactPointerEvent<HTMLButtonElement>) {
    const went = moved.current
    origin.current = null
    moved.current = false
    setGhost(null)
    if (!went) {
      onClick?.()
      return
    }
    const el = document.elementFromPoint(e.clientX, e.clientY)
    onDrop(el?.closest<HTMLElement>('[data-drop]') ?? null)
  }
  return (
    <>
      <button type="button" className={className} style={style} data-testid={testId} data-on={on || undefined} aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        {children}
      </button>
      {ghost && (
        <span className="nurse-drag-ghost nurse-object" style={{ left: ghost.x + 8, top: ghost.y + 8, pointerEvents: 'none' }}>
          {label}
        </span>
      )}
    </>
  )
}

/* ================================================================ Station 5: Hands-On Sterile Field Setup */

type FieldToolId = 'field-ppe' | 'field-cleanse' | 'field-drape' | 'field-pad' | 'field-dish'

const FIELD_ORDER: FieldToolId[] = ['field-ppe', 'field-cleanse', 'field-drape', 'field-pad', 'field-dish']

const FIELD_TOOLS: { id: FieldToolId; name: string; cue: string; ghost: string }[] = [
  { id: 'field-ppe', name: 'PPE & Gloves', cue: 'Drag onto Nurse Wong', ghost: 'PPE Gown + Visor + Gloves' },
  { id: 'field-cleanse', name: 'Antiseptic Swab', cue: 'Drag & wipe perineum', ghost: '0.05% Chlorhexidine Swab' },
  { id: 'field-drape', name: 'Sterile Drape', cue: 'Drag under buttocks', ghost: 'Sterile Teal Drape' },
  { id: 'field-pad', name: 'Maternity Pad', cue: 'Drag over anus', ghost: 'Sterile Maternity Pad' },
  { id: 'field-dish', name: 'Kidney Dish Kit', cue: 'Drag to sterile field', ghost: 'Kidney Dish (Clamps, Scissors, Forceps)' },
]

function FieldToolIcon({ id }: { id: FieldToolId }) {
  if (id === 'field-ppe') {
    return (
      <svg viewBox="0 0 46 30" aria-hidden="true">
        <path d="M12 6 L18 4 L28 4 L34 6 L39 14 L33 17 L30 12 L30 27 L16 27 L16 12 L13 17 L7 14 Z" fill="#4f8b99" stroke="#2c5560" strokeWidth="1.2" />
        <rect x="19" y="8" width="8" height="5" rx="2" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="0.9" />
      </svg>
    )
  }
  if (id === 'field-cleanse') {
    return (
      <svg viewBox="0 0 46 30" aria-hidden="true">
        <line x1="8" y1="24" x2="28" y2="10" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="32" cy="9" rx="8" ry="6" fill="#d1fae5" stroke="#0f766e" strokeWidth="1.2" transform="rotate(-24 32 9)" />
        <circle cx="38" cy="18" r="2.2" fill="#34d399" opacity="0.7" />
      </svg>
    )
  }
  if (id === 'field-drape') {
    return (
      <svg viewBox="0 0 46 30" aria-hidden="true">
        <path d="M7 9 L36 6 L39 22 L10 25 Z" fill="#568795" stroke="#2d525d" strokeWidth="1.2" />
        <path d="M10 14 L37 11" stroke="#99cbd7" strokeWidth="1.2" />
      </svg>
    )
  }
  if (id === 'field-pad') {
    return (
      <svg viewBox="0 0 46 30" aria-hidden="true">
        <rect x="8" y="8" width="30" height="14" rx="6" fill="#fcfbf8" stroke="#a8a29e" strokeWidth="1.2" />
        <path d="M13 13 h20 M13 17 h20" stroke="#d6d3d1" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 46 30" aria-hidden="true">
      <path d="M6 14 C6 6 16 5 23 8 C30 5 40 6 40 14 C40 23 31 26 23 26 C15 26 6 23 6 14 Z" fill="#d6dde3" stroke="#64748b" strokeWidth="1.2" />
      <rect x="13" y="11" width="5" height="10" rx="1.5" fill="#f3efe4" stroke="#b5a584" strokeWidth="0.9" />
      <line x1="23" y1="10" x2="29" y2="21" stroke="#475569" strokeWidth="1.4" />
      <line x1="29" y1="10" x2="23" y2="21" stroke="#475569" strokeWidth="1.4" />
    </svg>
  )
}

export function FieldScene({
  done,
  onPerform,
  onMiss,
}: {
  done: Done
  onPerform: (id: FieldToolId) => void
  onMiss: Miss
}) {
  const ppeOn = Boolean(done['field-ppe'])
  const cleansed = Boolean(done['field-cleanse'])
  const draped = Boolean(done['field-drape'])
  const padded = Boolean(done['field-pad'])
  const dished = Boolean(done['field-dish'])

  const [selected, setSelected] = useState<FieldToolId | null>(null)
  const [swabArmed, setSwabArmed] = useState(false)
  const [cleansePct, setCleansePct] = useState(cleansed ? 100 : 0)
  const [ghost, setGhost] = useState<{ id: FieldToolId; label: string; x: number; y: number } | null>(null)

  const scrubDist = useRef(0)
  const lastDragPt = useRef<{ x: number; y: number } | null>(null)
  const scrubFired = useRef(cleansed)
  scrubFired.current = cleansed

  const nextTool: FieldToolId | null = FIELD_ORDER.find((id) => !done[id]) ?? null

  function checkPrereq(id: FieldToolId): string | null {
    if (id === 'field-cleanse' && !ppeOn) return 'Don full PPE & sterile gloves onto Nurse Wong first to protect from blood and amniotic fluid splashes!'
    if (id === 'field-drape' && !cleansed) return 'Cleanse the perineum with antiseptic before placing the sterile drape under the buttocks.'
    if (id === 'field-pad' && !draped) return 'Place the sterile drape under the buttocks before placing the maternity pad over the anus.'
    if (id === 'field-dish' && !padded) return 'Place the maternity pad over the anus first, then set up the sterile kidney dish.'
    return null
  }

  function completeAction(id: FieldToolId) {
    const err = checkPrereq(id)
    if (err) {
      onMiss(err)
      return
    }
    setSelected(null)
    if (id === 'field-cleanse') {
      setCleansePct(100)
      setSwabArmed(false)
    }
    onPerform(id)
  }

  function beginDrag(tool: (typeof FIELD_TOOLS)[number], e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || done[tool.id]) return
    const pid = e.pointerId
    const ox = e.clientX
    const oy = e.clientY
    let moved = false
    lastDragPt.current = { x: e.clientX, y: e.clientY }
    setGhost({ id: tool.id, label: tool.ghost, x: e.clientX, y: e.clientY })

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      if (Math.hypot(ev.clientX - ox, ev.clientY - oy) > 4) moved = true
      setGhost({ id: tool.id, label: tool.ghost, x: ev.clientX, y: ev.clientY })

      // Live wiping while dragging the antiseptic swab over the perineum!
      if (tool.id === 'field-cleanse' && ppeOn && !scrubFired.current) {
        const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-drop]')
        if (hit?.dataset.drop === 'field-cleanse' && lastDragPt.current) {
          const step = Math.hypot(ev.clientX - lastDragPt.current.x, ev.clientY - lastDragPt.current.y)
          scrubDist.current += step
          const pct = Math.min(100, Math.round((scrubDist.current / 65) * 100))
          setCleansePct(pct)
          if (step > 4 && pct % 25 < 8) sfx.swab()
          if (scrubDist.current >= 65) {
            scrubFired.current = true
            completeAction('field-cleanse')
          }
        }
      }
      lastDragPt.current = { x: ev.clientX, y: ev.clientY }
    }

    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setGhost(null)
      lastDragPt.current = null
      if (!moved) {
        setSelected((cur) => (cur === tool.id ? null : tool.id))
        return
      }
      const drop = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-drop]')?.dataset.drop
      if (!drop) return
      if (drop !== tool.id) {
        onMiss(`Wrong target for ${tool.name}. ${tool.cue}.`)
        return
      }
      if (tool.id === 'field-cleanse') {
        const err = checkPrereq('field-cleanse')
        if (err) {
          onMiss(err)
          return
        }
        if (!scrubFired.current) {
          // Dropped swab onto perineum: arm it so user can wipe across perineum right there
          setSwabArmed(true)
          setSelected('field-cleanse')
          sfx.swab()
          onMiss('Swab ready on perineum — rub across the perineum to cleanse thoroughly!')
        }
        return
      }
      completeAction(tool.id)
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // Direct rub handler on perineum when Antiseptic Swab is selected or armed
  const perineumRub = useRub(() => {
    if (!cleansed) completeAction('field-cleanse')
  }, 65)

  function tapTarget(targetId: FieldToolId) {
    if (done[targetId]) return
    if (selected && selected !== targetId) {
      onMiss('That item belongs on another spot. Check the highlighted target.')
      return
    }
    if (targetId === 'field-cleanse') {
      const err = checkPrereq('field-cleanse')
      if (err) {
        onMiss(err)
        return
      }
      setSwabArmed(true)
      setSelected('field-cleanse')
      sfx.swab()
      onMiss('Rub back and forth over the perineum with the antiseptic swab to cleanse!')
      return
    }
    if (selected === targetId) completeAction(targetId)
    else onMiss(`Drag ${FIELD_TOOLS.find((t) => t.id === targetId)?.name ?? 'the item'} onto this area.`)
  }

  const shownCleansePct = cleansed ? 100 : Math.max(cleansePct, perineumRub.pct)
  const canRubPerineum = ppeOn && !cleansed && (swabArmed || selected === 'field-cleanse')

  return (
    <div className="nurse-sim" data-testid="nurse-field-board">
      <div className="sim-field-grid">
        {/* Step 1 Target: Nurse Wong (Plain Uniform -> Full Teal PPE & Sterile Gloves) */}
        <div
          className="sim-nurse-card"
          data-testid="nurse-field-target-nurse"
          data-drop="field-ppe"
          data-on={ppeOn || undefined}
          data-active={nextTool === 'field-ppe' ? 'true' : undefined}
          role="button"
          tabIndex={0}
          aria-label="Nurse Wong: drop PPE and sterile gloves here"
          onClick={() => tapTarget('field-ppe')}
        >
          <div className="sim-nurse-portrait" aria-hidden="true" />
          <div className="sim-nurse-caption">{ppeOn ? '✓ Full PPE + Gloves' : '1. Nurse Wong · Drop PPE'}</div>
        </div>

        {/* Steps 2–5 Target: Live Interactive Delivery Bed */}
        <div className="sim-field-bed">
          <DeliveryFieldAtlas cleansePct={shownCleansePct} cleansed={cleansed} draped={draped} padded={padded} dished={dished} />

          {/* Step 2: Cleanse Perineum with Antiseptic (drag-wipe or rub) */}
          <button
            type="button"
            className="nurse-hit"
            data-testid="nurse-field-target-perineum"
            data-drop="field-cleanse"
            data-on={cleansed || undefined}
            data-active={nextTool === 'field-cleanse' ? 'true' : undefined}
            aria-label="Cleanse perineum with antiseptic"
            style={{ left: '28%', top: '26%', width: '44%', height: '30%' }}
            onClick={() => !canRubPerineum && tapTarget('field-cleanse')}
            onPointerDown={canRubPerineum ? perineumRub.handlers.onPointerDown : undefined}
            onPointerMove={canRubPerineum ? perineumRub.handlers.onPointerMove : undefined}
            onPointerUp={canRubPerineum ? perineumRub.handlers.onPointerUp : undefined}
          >
            {!cleansed && shownCleansePct > 0 && (
              <span className="sim-rub-bar" aria-hidden="true">
                <i style={{ width: `${shownCleansePct}%` }} />
              </span>
            )}
            <span className="nurse-hit-tag">
              {cleansed ? '✓ Cleansed' : canRubPerineum ? `Rub to cleanse (${shownCleansePct}%)` : '2. Perineum'}
            </span>
          </button>

          {/* Step 3: Place Sterile Drape Under Buttocks */}
          <button
            type="button"
            className="nurse-hit"
            data-testid="nurse-field-target-buttocks"
            data-drop="field-drape"
            data-on={draped || undefined}
            data-active={nextTool === 'field-drape' ? 'true' : undefined}
            aria-label="Place sterile drape under buttocks"
            style={{ left: '7%', top: '57%', width: '24%', height: '20%' }}
            onClick={() => tapTarget('field-drape')}
          >
            <span className="nurse-hit-tag">{draped ? '✓ Draped' : '3. Buttocks'}</span>
          </button>

          {/* Step 4: Place Maternity Pad Over Anus */}
          <button
            type="button"
            className="nurse-hit"
            data-testid="nurse-field-target-anus"
            data-drop="field-pad"
            data-on={padded || undefined}
            data-active={nextTool === 'field-pad' ? 'true' : undefined}
            aria-label="Place maternity pad over anus"
            style={{ left: '39%', top: '57%', width: '22%', height: '14%' }}
            onClick={() => tapTarget('field-pad')}
          >
            <span className="nurse-hit-tag">{padded ? '✓ Pad on anus' : '4. Anus'}</span>
          </button>

          {/* Step 5: Set Up Kidney Dish on Sterile Field */}
          <button
            type="button"
            className="nurse-hit"
            data-testid="nurse-field-target-field"
            data-drop="field-dish"
            data-on={dished || undefined}
            data-active={nextTool === 'field-dish' ? 'true' : undefined}
            aria-label="Set up kidney dish on sterile field"
            style={{ left: '28%', top: '73%', width: '44%', height: '24%' }}
            onClick={() => tapTarget('field-dish')}
          >
            <span className="nurse-hit-tag">{dished ? '✓ Kidney dish ready' : '5. Sterile field'}</span>
          </button>
        </div>
      </div>

      {/* Sterile Supply Trolley Tray */}
      <p className="nurse-kicker">Sterile Trolley · Drag each item to perform the action</p>
      <div className="sim-field-tray">
        {FIELD_TOOLS.map((tool) => {
          const isDone = Boolean(done[tool.id])
          return (
            <button
              key={tool.id}
              type="button"
              className="sim-field-tool"
              data-testid={`nurse-${tool.id}`}
              data-on={isDone || undefined}
              data-next={nextTool === tool.id || undefined}
              data-selected={selected === tool.id || undefined}
              onPointerDown={(e) => beginDrag(tool, e)}
            >
              <FieldToolIcon id={tool.id} />
              <b>
                {isDone ? '✓ ' : ''}
                {tool.name}
              </b>
              <small>{isDone ? 'Done' : tool.cue}</small>
            </button>
          )
        })}
      </div>

      {ghost && (
        <span className="nurse-drag-ghost nurse-object" style={{ left: ghost.x + 10, top: ghost.y + 10, pointerEvents: 'none' }}>
          {ghost.label}
        </span>
      )}
    </div>
  )
}

/* ================================================================ Station 6: Active Pushing Coach */

function drawCtg(cv: HTMLCanvasElement, ms: number) {
  const c = cv.getContext('2d')
  if (!c) return
  const ratio = window.devicePixelRatio || 1
  const w = cv.clientWidth
  const h = cv.clientHeight
  if (w < 2 || h < 2) return
  cv.width = Math.round(w * ratio)
  cv.height = Math.round(h * ratio)
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  c.fillStyle = '#102018'
  c.fillRect(0, 0, w, h)
  const fhrTop = 10
  const fhrH = h * 0.56
  const split = fhrTop + fhrH + 8
  const tocoTop = split + 6
  const tocoH = h - tocoTop - 8
  const yBpm = (bpm: number) => fhrTop + fhrH - ((bpm - 80) / 120) * fhrH
  c.fillStyle = 'rgba(80, 190, 120, 0.16)'
  c.fillRect(0, yBpm(160), w, yBpm(110) - yBpm(160))
  c.strokeStyle = 'rgba(180, 220, 190, 0.18)'
  c.lineWidth = 1
  for (let bpm = 100; bpm <= 180; bpm += 20) {
    c.beginPath()
    c.moveTo(0, yBpm(bpm))
    c.lineTo(w, yBpm(bpm))
    c.stroke()
  }
  c.fillStyle = 'rgba(180, 225, 195, 0.65)'
  c.font = '10px ui-monospace, monospace'
  c.fillText('160', 4, yBpm(160) + 10)
  c.fillText('110', 4, yBpm(110) - 3)
  c.strokeStyle = 'rgba(140, 190, 230, 0.2)'
  for (let i = 1; i <= 3; i++) {
    const y = tocoTop + (tocoH * i) / 4
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(w, y)
    c.stroke()
  }
  const span = 24000
  const step = 40
  c.strokeStyle = '#7dffb2'
  c.lineWidth = 1.8
  c.beginPath()
  for (let i = 0, t = ms - span; t <= ms; i++, t += step) {
    const x = ((t - (ms - span)) / span) * w
    const y = yBpm(fhrAt(t))
    if (i === 0) c.moveTo(x, y)
    else c.lineTo(x, y)
  }
  c.stroke()
  c.beginPath()
  c.moveTo(0, tocoTop + tocoH)
  for (let t = ms - span; t <= ms; t += step) {
    const x = ((t - (ms - span)) / span) * w
    c.lineTo(x, tocoTop + tocoH - toco(t) * (tocoH - 2))
  }
  c.lineTo(w, tocoTop + tocoH)
  c.closePath()
  c.fillStyle = 'rgba(90, 170, 255, 0.28)'
  c.fill()
  c.strokeStyle = '#8ec8ff'
  c.lineWidth = 1.8
  c.stroke()
  const curTocoY = tocoTop + tocoH - toco(ms) * (tocoH - 2)
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(w - 3, curTocoY, 3.2, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.55)'
  c.beginPath()
  c.moveTo(w - 1, fhrTop)
  c.lineTo(w - 1, h - 6)
  c.stroke()
}

export function PushCoach({ rise, fade, onCoach, onMiss }: { rise: boolean; fade: boolean; onCoach: Act; onMiss: Miss }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<WavePhase>('rise')
  const [bpm, setBpm] = useState(140)
  useEffect(() => {
    const t0 = performance.now()
    let raf = 0
    let lastUi = 0
    const loop = (now: number) => {
      const ms = now - t0
      const cv = canvas.current
      if (cv) drawCtg(cv, ms)
      if (now - lastUi > 160) {
        lastUi = now
        const next = wavePhase(ms)
        setPhase((prev) => (prev === next ? prev : next))
        const rate = Math.round(fhrAt(ms))
        setBpm((prev) => (prev === rate ? prev : rate))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  function coach(id: 'push-rise' | 'push-fade') {
    if (id === 'push-rise') {
      if (rise) return
      if (phase !== 'rise') {
        onMiss('The wave is not rising. Wait until the contraction climbs on the trace.')
        return
      }
      sfx.select()
      onCoach('push-rise')
      return
    }
    if (fade) return
    if (!rise) {
      onMiss('Coach the push while the wave is rising first.')
      return
    }
    if (phase !== 'fade') {
      onMiss('The wave is not fading yet. Wait for the contraction to peak and drop.')
      return
    }
    sfx.complete()
    onCoach('push-fade')
  }
  return (
    <div className="nurse-sim">
      <div className="nurse-ctg" data-testid="nurse-ctg" data-phase={phase}>
        <canvas ref={canvas} />
        <div className="nurse-ctg-bar">
          <span>
            <i>FHR</i> {bpm} bpm
          </span>
          <span>
            <i>TOCO</i> {PHASE_WORD[phase]}
          </span>
        </div>
      </div>
      <div className="sim-push-hud">
        <span className="sim-push-badge" data-phase={phase}>
          {PHASE_GUIDE[phase]}
        </span>
        <span>{rise && fade ? '✓ Synced! O₂ steady' : rise ? '1/2 · Ready for fade' : 'Watch trace'}</span>
      </div>
      <button type="button" className="nurse-coach" data-testid="nurse-push-rise" data-on={rise || undefined} data-live={phase === 'rise' || undefined} onClick={() => coach('push-rise')}>
        {rise ? '✓ ' : ''}Wave rising: deep breath in, hold, and push down toward your bottom
      </button>
      <button type="button" className="nurse-coach" data-testid="nurse-push-fade" data-on={fade || undefined} data-live={phase === 'fade' || undefined} onClick={() => coach('push-fade')}>
        {fade ? '✓ ' : ''}Wave fading: pause, rest, and light pant or blow breaths
      </button>
    </div>
  )
}

/* ================================================================ Station 7: Newborn & Cord Care */

function useSimSeconds(rate: number) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    const id = window.setInterval(() => setSeconds(((performance.now() - t0) / 1000) * rate), 100)
    return () => window.clearInterval(id)
  }, [rate])
  return seconds
}

export function NewbornScene({ done, onAct, onMiss }: { done: Done; onAct: Act; onMiss: Miss }) {
  const seconds = useSimSeconds(BIRTH_CLOCK_RATE)
  const ready = seconds >= 60
  const shown = Math.min(599, Math.floor(seconds))
  const clock = `${String(Math.floor(shown / 60)).padStart(2, '0')}:${String(shown % 60).padStart(2, '0')}`
  const pct60 = Math.min(100, Math.round((seconds / 60) * 100))

  const step1 = !done['newborn-time']
  const step2 = Boolean(done['newborn-time']) && !done['newborn-dry']
  const step3 = Boolean(done['newborn-dry']) && !done['newborn-apgar']
  const step4 = Boolean(done['newborn-apgar']) && !done['newborn-cord']
  const step5 = Boolean(done['newborn-cord']) && !done['newborn-handover']

  return (
    <div className="nurse-sim">
      <Frame src={plateSrc('birth-time')} alt="The newborn just born, with the clock for the time of birth.">
        <p className="nurse-birth-clock" data-testid="nurse-birth-clock" data-seconds={Math.floor(seconds)}>
          <i>BIRTH</i>
          <b>{clock}</b>
        </p>
        <Hot id="nurse-newborn-time" label="Mark the time of birth" tag="1. Clock" active={step1} on={Boolean(done['newborn-time'])} onPress={() => onAct('newborn-time')} style={{ left: '4%', top: '2%', width: '22%', height: '28%' }} />
        <Hot id="nurse-baby" label="Rub the baby dry" tag="2. Rub dry" active={step2} on={Boolean(done['newborn-dry'])} rub={() => onAct('newborn-dry')} style={{ left: '40%', top: '44%', width: '32%', height: '32%' }} />
      </Frame>
      <div className="nurse-objects">
        <button type="button" className="nurse-object" data-testid="nurse-newborn-apgar" data-on={done['newborn-apgar'] || undefined} style={step3 ? { borderColor: '#b45309', background: '#fff4e5' } : undefined} onClick={() => onAct('newborn-apgar')}>
          <b>3. BBA/BOA chart</b>
          <small>{done['newborn-apgar'] ? '✓ Apgar 9/10 scored' : 'Score the Apgar'}</small>
        </button>
        <button
          type="button"
          className="nurse-object"
          data-testid="nurse-newborn-cord"
          data-on={done['newborn-cord'] || undefined}
          data-ready={ready || undefined}
          style={step4 && ready ? { borderColor: '#b45309', background: '#fff4e5' } : undefined}
          onClick={() => {
            if (!ready) {
              onMiss('Wait. Delayed cord clamping: clamp and cut only after 60 seconds.')
              return
            }
            sfx.snip()
            onAct('newborn-cord')
          }}
        >
          <b>4. Kidney dish</b>
          <small>{done['newborn-cord'] ? '✓ Clamped & cut (>60s)' : ready ? '60s reached · Clamp & cut!' : `Wait ${Math.min(60, Math.floor(seconds))} / 60 s`}</small>
          <span className="sim-bar" aria-hidden="true">
            <i style={{ width: `${pct60}%` }} />
          </span>
        </button>
        <button type="button" className="nurse-object" data-testid="nurse-newborn-handover" data-on={done['newborn-handover'] || undefined} style={step5 ? { borderColor: '#b45309', background: '#fff4e5' } : undefined} onClick={() => onAct('newborn-handover')}>
          <b>5. Baby team</b>
          <small>{done['newborn-handover'] ? '✓ Handed over' : 'Resuscitation room'}</small>
        </button>
      </div>
      {done['newborn-apgar'] && (
        <div className="sim-apgar">
          <b>1-Min Apgar Score: 9 / 10 (Vigorous newborn)</b>
          <div className="sim-apgar-row">
            <div className="sim-apgar-cell">
              <small>Appear</small>
              <b>1</b>
            </div>
            <div className="sim-apgar-cell">
              <small>Pulse</small>
              <b>2</b>
            </div>
            <div className="sim-apgar-cell">
              <small>Grimace</small>
              <b>2</b>
            </div>
            <div className="sim-apgar-cell">
              <small>Activity</small>
              <b>2</b>
            </div>
            <div className="sim-apgar-cell">
              <small>Respir</small>
              <b>2</b>
            </div>
          </div>
        </div>
      )}
      {done['newborn-handover'] && (
        <div className="sim-inset">
          <img src={plateSrc('birth-show')} alt="Baby wrapped warm and shown to Mrs Lai before baby team handover." />
          <span>Baby girl handed over safely to the baby team in the resuscitation room.</span>
        </div>
      )}
    </div>
  )
}

/* ================================================================ Station 8: Syntometrine */

export function DrugScene({ done, onAct }: { done: Done; onAct: Act }) {
  const palpated = Boolean(done['drug-palpate'])
  const given = Boolean(done['drug-give'])
  return (
    <div className="nurse-sim">
      <Frame src={plateSrc('drug-palpate')} alt="Gloved hands over the abdomen, ready to palpate.">
        <Hot id="nurse-drug-abdomen" label="Palpate the abdomen" tag="1. Rub to palpate" active={!palpated} on={palpated} rub={() => onAct('drug-palpate')} style={{ left: '18%', top: '18%', width: '64%', height: '64%' }} />
        {palpated && <p className="nurse-readout">✓ Palpation: Only one baby. No twins.</p>}
      </Frame>
      <Frame src={plateSrc('drug-thigh')} alt="A syringe at the thigh for syntometrine.">
        <Hot
          id="nurse-drug-thigh"
          label="Syntometrine IM into the thigh"
          tag={palpated ? '2. Inject IM 90°' : 'Palpate belly first'}
          active={palpated && !given}
          on={given}
          onPress={() => {
            if (palpated) sfx.inject()
            onAct('drug-give')
          }}
          style={{ left: '28%', top: '32%', width: '44%', height: '36%' }}
        />
        {given && <p className="nurse-readout">✓ Syntometrine IM given into anterolateral thigh.</p>}
      </Frame>
    </div>
  )
}

/* ================================================================ Station 9: Placental Separation Signs */

export function SeparationScene({ done, onAct }: { done: Done; onAct: Act }) {
  const signs = [
    { id: 'sep-cord', label: 'Cord lengthening' },
    { id: 'sep-blood', label: 'Gush of blood' },
    { id: 'sep-abdomen', label: 'Firm globular uterus' },
    { id: 'sep-placenta', label: 'Placenta at vulva' },
  ]
  return (
    <div className="nurse-sim">
      <figure className="nurse-shot">
        <div className="nurse-plate-frame">
          <SeparationAtlas prefix="sep" />
          <Hot id="nurse-sep-abdomen" label="Firm, globular uterus, risen" tag="Uterus risen" active={!done['sep-abdomen']} on={Boolean(done['sep-abdomen'])} onPress={() => onAct('sep-abdomen')} style={{ left: '9%', top: '19%', width: '28%', height: '38%' }} />
          <Hot id="nurse-sep-cord" label="Lengthening of the cord" tag="Cord" active={!done['sep-cord']} on={Boolean(done['sep-cord'])} onPress={() => onAct('sep-cord')} style={{ left: '43%', top: '26%', width: '14%', height: '38%' }} />
          <Hot id="nurse-sep-blood" label="Sudden gush of blood" tag="Blood" active={!done['sep-blood']} on={Boolean(done['sep-blood'])} onPress={() => onAct('sep-blood')} style={{ left: '40%', top: '65%', width: '20%', height: '10%' }} />
          <Hot id="nurse-sep-placenta" label="Placenta visible at the vulva" tag="At vulva" active={!done['sep-placenta']} on={Boolean(done['sep-placenta'])} onPress={() => onAct('sep-placenta')} style={{ left: '28%', top: '76%', width: '44%', height: '16%' }} />
        </div>
      </figure>
      <div className="sim-strip">
        {signs.map((s) => (
          <span key={s.id} className="sim-pill" data-on={done[s.id] || undefined}>
            {done[s.id] ? '✓ ' : '○ '}
            {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ================================================================ Station 10: Placental Examination */

export function PlacentaScene({ done, onAct }: { done: Done; onAct: Act }) {
  const weighed = Boolean(done['placenta-weight'])
  const vesselsDone = Boolean(done['placenta-vessels'])
  return (
    <div className="nurse-sim">
      <figure className="nurse-shot">
        <div className="nurse-plate-frame">
          <PlacentaAtlas prefix="plac" />
          <Hot id="nurse-placenta-vessels" label="Vessels in the cord" tag="Vessels" active={!vesselsDone} on={vesselsDone} onPress={() => onAct('placenta-vessels')} style={{ left: '49%', top: '28%', width: '18%', height: '16%' }} />
          <Hot id="nurse-placenta-insertion" label="Cord insertion" tag="Insertion" active={!done['placenta-insertion']} on={Boolean(done['placenta-insertion'])} onPress={() => onAct('placenta-insertion')} style={{ left: '38%', top: '45%', width: '24%', height: '13%' }} />
          <Hot id="nurse-placenta-complete" label="Membranes and cotyledons" tag="Cotyledons" active={!done['placenta-complete']} on={Boolean(done['placenta-complete'])} onPress={() => onAct('placenta-complete')} style={{ left: '30%', top: '59%', width: '40%', height: '13%' }} />
          <Draggable
            testId="nurse-placenta-weight"
            className="nurse-hit nurse-weigh"
            label="Weigh the placenta"
            on={weighed}
            style={{ left: '34%', top: '74%', width: '32%', height: '13%' }}
            onClick={() => {
              if (!weighed) {
                sfx.scale()
                onAct('placenta-weight')
              }
            }}
            onDrop={(target) => {
              if (target?.dataset.drop === 'placenta-weight') {
                sfx.scale()
                onAct('placenta-weight')
              }
            }}
          >
            {weighed ? '✓ Weighed' : 'Drag to Scale'}
          </Draggable>
        </div>
      </figure>
      <div className="nurse-scale" data-testid="nurse-scale" data-drop="placenta-weight" data-placed={weighed ? 'placenta-weight' : undefined} data-grams={weighed ? 550 : 0} data-on={weighed || undefined}>
        <b>{weighed ? '550 g' : '0 g'}</b>
        <span>{weighed ? '✓ Normal term placenta' : 'Digital Scale · Drop placenta here'}</span>
      </div>
      {vesselsDone && (
        <div className="sim-inset sim-inset-vessels">
          <div className="sim-vessels-thumb">
            <VesselsAtlas prefix="ves" />
          </div>
          <span>
            <b>Cord Cross-Section:</b> 2 thick-walled arteries + 1 larger vein — all vessels intact.
          </span>
        </div>
      )}
    </div>
  )
}

/* ================================================================ Station 11: Cord Blood Collection (Drag & Drop Game) */

function SyringeSvg({ fillPct, large = false }: { fillPct: number; large?: boolean }) {
  const bloodW = Math.round((fillPct / 100) * 44)
  const plungerX = 24 - Math.round((fillPct / 100) * 14)
  return (
    <svg viewBox="0 0 112 32" width={large ? 104 : 88} height={large ? 30 : 25} aria-hidden="true">
      {/* Plunger thumb pad & rod */}
      <rect x={plungerX - 10} y="8" width="3.5" height="16" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
      <rect x={plungerX - 6.5} y="13.5" width={42 - plungerX} height="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
      {/* Clear 10 ml graduated barrel */}
      <rect x="28" y="7" width="48" height="18" rx="3" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
      {/* Live crimson cord blood fill */}
      {bloodW > 0 && <rect x={74 - bloodW} y="9" width={bloodW} height="14" rx="1.5" fill="#a61626" />}
      {bloodW > 6 && <line x1={74 - bloodW + 3} y1="12" x2="72" y2="12" stroke="#f497a0" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />}
      {/* Rubber piston head */}
      <rect x={72 - bloodW - 3} y="8.5" width="4.5" height="15" rx="1" fill="#334155" />
      {/* Barrel graduation ticks */}
      {[36, 44, 52, 60, 68].map((x) => (
        <line key={x} x1={x} y1="7" x2={x} y2="11.5" stroke="#475569" strokeWidth="1" />
      ))}
      {/* Flange + Luer hub + needle */}
      <rect x="26" y="4" width="3.5" height="24" rx="1.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
      <path d="M76 11 L83 12.5 L83 19.5 L76 21 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
      <rect x="83" y="13" width="6" height="6" rx="1" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
      <line x1="89" y1="16" x2="108" y2="16" stroke="#64748b" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function SpecimenLabelSvg({ large = false }: { large?: boolean }) {
  return (
    <svg viewBox="0 0 92 40" width={large ? 88 : 74} height={large ? 38 : 32} aria-hidden="true">
      <rect x="2" y="2" width="88" height="36" rx="5" fill="#fffdf8" stroke="#64748b" strokeWidth="1.6" />
      <rect x="2" y="2" width="88" height="10" rx="4" fill="#0f766e" />
      <text x="46" y="9" textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#ffffff">
        MRS LAI · CORD BLOOD
      </text>
      {/* Hospital barcode lines */}
      {[10, 14, 17, 22, 25, 29, 34, 38, 42, 46, 51, 54, 59, 63, 68, 72, 76, 80].map((x, i) => (
        <rect key={x} x={x} y="15" width={i % 3 === 0 ? 2.2 : 1.2} height="13" fill="#1e293b" />
      ))}
      <text x="46" y="34.5" textAnchor="middle" fontSize="4.8" fontWeight="700" fill="#475569">
        29F · G2P1 · DATE &amp; TIME
      </text>
    </svg>
  )
}

function PlacentaVeinTraySvg({ drawn }: { drawn: boolean }) {
  return (
    <svg viewBox="0 0 320 92" className="sim-vein-svg" aria-hidden="true">
      {/* Stainless receiving basin edge */}
      <rect x="4" y="6" width="312" height="80" rx="22" fill="#d8e0e6" stroke="#8b98a4" strokeWidth="2.5" />
      <rect x="14" y="14" width="292" height="64" rx="16" fill="#c7d1d9" stroke="#a0acb6" strokeWidth="1.2" />
      {/* Delivered placenta disc margin on the left */}
      <ellipse cx="76" cy="48" rx="56" ry="30" fill="#7f242d" stroke="#4f1218" strokeWidth="2" />
      <circle cx="56" cy="42" r="14" fill="#9c353e" opacity="0.65" />
      <circle cx="84" cy="54" r="15" fill="#942d36" opacity="0.65" />
      <circle cx="102" cy="40" r="12" fill="#a23b44" opacity="0.58" />
      {/* Translucent pearly umbilical cord running across the basin */}
      <path d="M104 46 C152 34 202 58 286 42" stroke="#dbe5ec" strokeWidth="19" strokeLinecap="round" fill="none" />
      <path d="M104 46 C152 34 202 58 286 42" stroke="#f4f8fa" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.65" />
      {/* Prominent bluish-crimson umbilical vein target */}
      <path d="M106 48 C154 36 202 60 284 44" stroke="#7d2236" strokeWidth="6.5" strokeLinecap="round" fill="none" opacity="0.82" />
      <path d="M106 43 C152 33 200 54 282 39" stroke="#4d7092" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.62" />
      {/* Target puncture spot or drawn gauze dressing */}
      {!drawn ? (
        <g>
          <circle cx="198" cy="49" r="13" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="198" cy="49" r="3.5" fill="#b45309" />
        </g>
      ) : (
        <g>
          <rect x="184" y="38" width="28" height="20" rx="5" fill="#f8fafc" stroke="#1d6b45" strokeWidth="1.6" />
          <circle cx="198" cy="48" r="3" fill="#9a1020" opacity="0.7" />
        </g>
      )}
    </svg>
  )
}

export function BloodScene({ done, onAct, onMiss }: { done: Done; onAct: Act; onMiss: (text: string) => void }) {
  const hasSyringe = Boolean(done['blood-syringe'])
  const drawn = Boolean(done['blood-draw'])
  const redDone = Boolean(done['blood-red'])
  const purpleDone = Boolean(done['blood-purple'])
  const labelled = Boolean(done['blood-label'])

  const [drag, setDrag] = useState<{ kind: 'syringe' | 'label'; x: number; y: number } | null>(null)
  const [hoverDrop, setHoverDrop] = useState<string | null>(null)

  const fillPct = purpleDone ? 10 : redDone ? 55 : drawn ? 100 : 0
  const nextStage = !hasSyringe ? 'syringe' : !drawn ? 'vein' : !redDone ? 'red' : !purpleDone ? 'purple' : !labelled ? 'label' : 'done'

  function startToolDrag(kind: 'syringe' | 'label', e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    e.preventDefault()
    const pid = e.pointerId
    const ox = e.clientX
    const oy = e.clientY
    let moved = false
    setDrag({ kind, x: e.clientX, y: e.clientY })

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      if (Math.hypot(ev.clientX - ox, ev.clientY - oy) > 4) moved = true
      setDrag({ kind, x: ev.clientX, y: ev.clientY })
      const drop = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null
      setHoverDrop(drop)
    }

    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      setDrag(null)
      setHoverDrop(null)

      const drop = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null

      if (kind === 'syringe') {
        if (!moved) {
          if (!hasSyringe) onAct('blood-syringe')
          else if (!drawn) onMiss('Drag the 10 ml syringe onto the placenta vein to draw cord blood.')
          else if (!redDone) onMiss('Drag the filled syringe onto the Red bottle (TSH) first.')
          else if (!purpleDone) onMiss('Now drag the syringe onto the Purple bottle (G6PD).')
          return
        }
        if (drop === 'blood-draw') {
          if (!hasSyringe) onAct('blood-syringe')
          if (!drawn) {
            sfx.inject()
            onAct('blood-draw')
          }
          return
        }
        if (drop === 'blood-red') {
          if (!drawn) {
            onMiss('Draw cord blood from the placenta vein first!')
            return
          }
          if (!redDone) onAct('blood-red')
          return
        }
        if (drop === 'blood-purple') {
          if (!drawn) {
            onMiss('Draw cord blood from the placenta vein first!')
            return
          }
          // Let station order logic record error if purple is attempted before red
          if (!purpleDone) onAct('blood-purple')
          return
        }
        if (drop === 'blood-label') {
          onMiss('Drop the syringe on the placenta vein or blood tubes, not the label rack.')
          return
        }
        // Short lift gesture picks up the syringe (also supports lift() journey check)
        if (!hasSyringe) onAct('blood-syringe')
        else onMiss(!drawn ? 'Drop the syringe onto the placenta vein.' : !redDone ? 'Drop the syringe onto the Red bottle (TSH) first.' : 'Drop the syringe onto the Purple bottle (G6PD).')
        return
      }

      // Dragging the Specimen Label
      if (!moved) {
        onMiss(purpleDone ? 'Drag the Specimen Label onto the blood bottles to label both.' : 'Fill Red (TSH) then Purple (G6PD) before labelling.')
        return
      }
      if (drop === 'blood-label' || (purpleDone && (drop === 'blood-red' || drop === 'blood-purple'))) {
        if (!purpleDone) {
          onMiss('Fill both Red (TSH) and Purple (G6PD) bottles before labelling!')
          return
        }
        if (!labelled) onAct('blood-label')
        return
      }
      onMiss('Drop the Specimen Label onto the filled blood bottles.')
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  return (
    <div className="nurse-sim sim-blood-game" data-testid="nurse-blood-board">
      <div className="sim-strip">
        <span className="sim-pill" data-on={hasSyringe || undefined} data-next={nextStage === 'syringe' || undefined}>
          1. Syringe
        </span>
        <span className="sim-pill" data-on={drawn || undefined} data-next={nextStage === 'vein' || undefined}>
          2. Draw Vein
        </span>
        <span className="sim-pill" data-on={redDone || undefined} data-next={nextStage === 'red' || undefined}>
          3. Red (TSH) 1st
        </span>
        <span className="sim-pill" data-on={purpleDone || undefined} data-next={nextStage === 'purple' || undefined}>
          4. Purple (G6PD) 2nd
        </span>
        <span className="sim-pill" data-on={labelled || undefined} data-next={nextStage === 'label' || undefined}>
          5. Label Both
        </span>
      </div>

      {/* Interactive Placenta Cord Vein Drop Zone */}
      <div
        className="sim-vein-zone"
        data-testid="nurse-blood-vein"
        data-drop="blood-draw"
        data-on={drawn || undefined}
        data-active={(!drawn && (nextStage === 'vein' || drag?.kind === 'syringe')) || undefined}
        data-over={(hoverDrop === 'blood-draw' && drag?.kind === 'syringe') || undefined}
        onClick={() => !drawn && onMiss('Drag the 10 ml syringe from the tray below onto the placenta vein!')}
      >
        <PlacentaVeinTraySvg drawn={drawn} />
        <span className="sim-vein-tag">
          {drawn ? '✓ 10 ml cord blood drawn from placenta vein' : 'Drop 10 ml syringe onto umbilical vein'}
        </span>
      </div>

      {/* Specimen Tray Drop Zones (Red TSH 1st -> Purple G6PD 2nd) */}
      <Frame src={plateSrc('tubes')} alt="Red and purple blood bottles on a tray.">
        <div
          className="nurse-hit nurse-drop"
          data-testid="nurse-blood-purple"
          data-drop="blood-purple"
          data-on={purpleDone || undefined}
          data-active={(redDone && !purpleDone) || undefined}
          data-over={(hoverDrop === 'blood-purple' && (drag?.kind === 'syringe' || (drag?.kind === 'label' && purpleDone))) || undefined}
          style={{ left: '12%', top: '30%', width: '28%', height: '58%' }}
          onClick={() => !purpleDone && onMiss(redDone ? 'Drag the syringe onto the Purple bottle (G6PD)!' : 'Fill the Red bottle (TSH) first by dragging the syringe onto it!')}
        >
          <span className="sim-tube-fill" aria-hidden="true" />
          {labelled && <span className="sim-tube-sticker" aria-hidden="true">MRS LAI · G6PD</span>}
          <span className="nurse-hit-tag">{purpleDone ? '✓ G6PD' : '2nd · G6PD'}</span>
        </div>
        <div
          className="nurse-hit nurse-drop"
          data-testid="nurse-blood-red"
          data-drop="blood-red"
          data-on={redDone || undefined}
          data-active={(drawn && !redDone) || undefined}
          data-over={(hoverDrop === 'blood-red' && (drag?.kind === 'syringe' || (drag?.kind === 'label' && purpleDone))) || undefined}
          style={{ left: '40%', top: '28%', width: '28%', height: '60%' }}
          onClick={() => !redDone && onMiss(drawn ? 'Drag the filled syringe onto the Red bottle (TSH)!' : 'Draw cord blood from the placenta vein first!')}
        >
          <span className="sim-tube-fill" aria-hidden="true" />
          {labelled && <span className="sim-tube-sticker" aria-hidden="true">MRS LAI · TSH</span>}
          <span className="nurse-hit-tag">{redDone ? '✓ TSH' : '1st · TSH'}</span>
        </div>
      </Frame>

      {/* Label Drop Rack */}
      <div
        className="sim-blood-rack"
        data-testid="nurse-blood-bottles"
        data-drop="blood-label"
        data-on={labelled || undefined}
        data-active={(purpleDone && !labelled) || undefined}
        data-over={(hoverDrop === 'blood-label' && drag?.kind === 'label') || undefined}
        onClick={() => !labelled && onMiss(purpleDone ? 'Drag the Specimen Label below onto the bottles!' : 'Fill Red (TSH) then Purple (G6PD) before labelling.')}
      >
        <b>{labelled ? '✓ Labelled: Mrs Lai · 29F · G2P1 · Cord Blood · Date & Time' : purpleDone ? 'Drop Specimen Label Here' : 'Specimen Rack · Both Bottles'}</b>
        <small>{labelled ? 'Ready for mother admission ward via escort team' : purpleDone ? 'Drag the label sticker onto this rack or the tubes' : 'Fill Red (TSH) 1st, then Purple (G6PD) 2nd'}</small>
      </div>

      {/* Draggable Game Tool Dock */}
      <p className="nurse-kicker">Cord Blood Tray · Drag tools onto the vein &amp; bottles</p>
      <div className="sim-blood-dock">
        <button
          type="button"
          className="sim-blood-tool"
          data-testid="nurse-blood-syringe"
          data-on={hasSyringe || undefined}
          data-done={purpleDone || undefined}
          data-active={(!purpleDone && (nextStage === 'syringe' || nextStage === 'vein' || nextStage === 'red' || nextStage === 'purple')) || undefined}
          data-dragging={(drag?.kind === 'syringe') || undefined}
          aria-label="10 ml syringe"
          onPointerDown={(e) => startToolDrag('syringe', e)}
        >
          <SyringeSvg fillPct={fillPct} />
          <b>10 ml Syringe</b>
          <small>
            {purpleDone
              ? '✓ Both tubes filled'
              : redDone
                ? '5 ml · Drag to Purple'
                : drawn
                  ? '10 ml · Drag to Red 1st'
                  : hasSyringe
                    ? 'In hand · Drag to Vein'
                    : 'Drag to Vein to draw'}
          </small>
          <span className="sim-bar" data-tone="blood" aria-hidden="true">
            <i style={{ width: `${fillPct}%` }} />
          </span>
        </button>

        <button
          type="button"
          className="sim-blood-tool"
          data-testid="nurse-blood-label"
          data-on={labelled || undefined}
          data-done={labelled || undefined}
          data-active={(purpleDone && !labelled) || undefined}
          data-dragging={(drag?.kind === 'label') || undefined}
          aria-label="Specimen Label"
          onPointerDown={(e) => startToolDrag('label', e)}
        >
          <SpecimenLabelSvg />
          <b>Specimen Label</b>
          <small>{labelled ? '✓ Both labelled' : purpleDone ? 'Drag onto bottles' : 'Mrs Lai · Date & Time'}</small>
        </button>
      </div>

      {/* Live Visual Drag Ghost */}
      {drag && (
        <div className="sim-blood-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {drag.kind === 'syringe' ? <SyringeSvg fillPct={fillPct} large /> : <SpecimenLabelSvg large />}
        </div>
      )}
    </div>
  )
}

/* ================================================================ Station 12: Postpartum Maternal Check */

export function MotherScene({ done, onAct }: { done: Done; onAct: Act }) {
  const vitals = Boolean(done['mum-vitals'])
  const allDone =
    Boolean(done['mum-abdomen']) &&
    vitals &&
    Boolean(done['mum-tear']) &&
    Boolean(done['mum-loss']) &&
    Boolean(done['mum-list']) &&
    Boolean(done['mum-call']) &&
    Boolean(done['mum-escort'])

  return (
    <div className="nurse-sim">
      <p className="nurse-kicker">On the bed · Postpartum Check</p>
      <Frame src={plateSrc('mother-care')} alt="Mrs Lai after the birth, for the final check.">
        <Hot id="nurse-mum-abdomen" label="Palpate the abdomen" tag="Rub fundus" active={!done['mum-abdomen']} on={Boolean(done['mum-abdomen'])} rub={() => onAct('mum-abdomen')} style={{ left: '14%', top: '48%', width: '30%', height: '16%' }} />
        <Hot id="nurse-mum-vitals" label="Vital signs" tag="Vitals" active={!vitals} on={vitals} onPress={() => onAct('mum-vitals')} style={{ left: '44%', top: '46%', width: '24%', height: '16%' }} />
        <Hot id="nurse-mum-tear" label="Laceration" tag="Tear" active={!done['mum-tear']} on={Boolean(done['mum-tear'])} onPress={() => onAct('mum-tear')} style={{ left: '28%', top: '62%', width: '16%', height: '10%' }} />
        <Hot id="nurse-mum-loss" label="Blood loss" tag="EBL ~300" active={!done['mum-loss']} on={Boolean(done['mum-loss'])} onPress={() => onAct('mum-loss')} style={{ left: '55%', top: '66%', width: '28%', height: '20%' }} />
        {vitals && <p className="nurse-readout">BP 112/76 mmHg · Pulse 73/min</p>}
      </Frame>
      <div className="sim-chart">
        <div className="sim-chart-grid">
          <div className="sim-chart-cell" data-on={done['mum-abdomen'] || undefined}>
            <small>Fundus</small>
            <b>{done['mum-abdomen'] ? 'Firm & central' : '—'}</b>
          </div>
          <div className="sim-chart-cell" data-on={vitals || undefined}>
            <small>Vitals</small>
            <b>{vitals ? '112/76 · P 73' : '—'}</b>
          </div>
          <div className="sim-chart-cell" data-on={done['mum-tear'] || undefined}>
            <small>Laceration</small>
            <b>{done['mum-tear'] ? 'Mild, no bleed' : '—'}</b>
          </div>
          <div className="sim-chart-cell" data-on={done['mum-loss'] || undefined}>
            <small>Blood Loss</small>
            <b>{done['mum-loss'] ? '~300 ml' : '—'}</b>
          </div>
        </div>
      </div>
      <p className="nurse-kicker">Transfer &amp; Handover</p>
      <Frame src={plateSrc('handover')} alt="The phone, the transfer list, and the escort.">
        <Hot id="nurse-mum-call" label="Call O&G" tag="Call O&G" active={!done['mum-call']} on={Boolean(done['mum-call'])} onPress={() => onAct('mum-call')} style={{ left: '46%', top: '12%', width: '18%', height: '22%' }} />
        <Hot id="nurse-mum-list" label="Check the transfer list" tag="List" active={!done['mum-list']} on={Boolean(done['mum-list'])} onPress={() => onAct('mum-list')} style={{ left: '34%', top: '76%', width: '26%', height: '16%' }} />
        <Hot id="nurse-mum-escort" label="Go with the escort" tag="Escort" active={!done['mum-escort']} on={Boolean(done['mum-escort'])} onPress={() => onAct('mum-escort')} style={{ left: '70%', top: '18%', width: '26%', height: '62%' }} />
      </Frame>
      {allDone && (
        <div className="sim-banner">
          🚑 Boom — stabilised and ready to roll! Transfer list checked, O&amp;G called, escort ready.
        </div>
      )}
    </div>
  )
}
