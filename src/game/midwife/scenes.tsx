/**
 * Interactive anatomical simulations for all 6 Midwife stations:
 * 1. Perineal & Crown Control (hand on crowning head + pad guarding perineum)
 * 2. Nuchal Cord Check (finger sweep along the back & sides of the neck)
 * 3. Shoulder Delivery (hands-off external rotation + parietal grip + gentle down/up traction)
 * 4. Trunk & Lower Part Delivery (neck/shoulder support + trunk/legs cradle -> wrapped newborn)
 * 5. Clamp & Cut Cord (drag-and-drop clamps + scissors on centimetre ruler)
 * 6. Controlled Cord Traction (suprapubic counter-pressure + cord hold + gentle pull + twist dial)
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Dial, TractionStrip, useSpin } from '../bench/controls'
import { toLocal } from '../bench/kit'
import { plateSrc } from '../nurse/art'
import { buzz, sfx } from '../sfx'
import { CLAMP_PICTURE, MIN_CLAMP_CM, cmAt } from '../station/play'

type Done = Record<string, true>
type Act = (id: string) => void
type Warn = (text: string) => void

const SKIN = '#e8b494'
const SKIN_DARK = '#d89c7c'
const SKIN_EDGE = '#8a5238'
const MUCOSA = '#c4626a'
const MUCOSA_DEEP = '#8a2e3a'
const SCALP = '#c99a88'
const HAIR = '#2d2019'
const DRAPE = '#7ea6b5'
const DRAPE_DARK = '#618998'
const GLOVE = '#f2e8d2'
const GLOVE_EDGE = '#9b8b68'
const CORD = '#dce2ec'
const CORD_STRIPE = '#adb7cc'
const BLOOD = '#9a1020'

function GloveHand({
  x,
  y,
  angle = 0,
  scale = 1,
  pad = false,
  press = false,
}: {
  x: number
  y: number
  angle?: number
  scale?: number
  pad?: boolean
  press?: boolean
}) {
  const fill = press ? '#e5d4b0' : GLOVE
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} pointerEvents="none">
      {pad && (
        <g>
          <rect x="-17" y="-34" width="34" height="16" rx="3" fill="#fcfbf7" stroke="#b5b2a4" strokeWidth="1" />
          <path d="M-13 -29 h26 M-13 -25 h26 M-13 -21 h26" stroke="#d9d6ca" strokeWidth="0.8" />
        </g>
      )}
      <path d="M-11 4 Q-12 -6 -9 -10 L9 -10 Q12 -6 11 4 Q10 12 0 13 Q-10 12 -11 4 Z" fill={fill} stroke={GLOVE_EDGE} strokeWidth="0.9" />
      {[-7.2, -2.4, 2.4, 7.2].map((fx, i) => (
        <rect key={fx} x={fx - 2.3} y={-10 - [13, 16, 15, 11][i]} width="4.6" height={[14, 17, 16, 12][i]} rx="2.3" fill={fill} stroke={GLOVE_EDGE} strokeWidth="0.8" />
      ))}
      <path d="M-11 2 Q-17 -2 -18 -9 Q-17 -12 -14 -10 L-10 -4" fill={fill} stroke={GLOVE_EDGE} strokeWidth="0.8" />
    </g>
  )
}

function BabyHeadArt({ face = 0, r = 28 }: { face?: number; r?: number }) {
  return (
    <g>
      <circle r={r} fill={SCALP} stroke={SKIN_EDGE} strokeWidth="1.2" />
      <path
        d={`M${-r * 0.96} ${r * 0.12} Q${-r} ${-r * 1.05} 0 ${-r} Q${r} ${-r * 1.05} ${r * 0.96} ${r * 0.12} Q${r * 0.5} ${r * 0.42} 0 ${r * 0.38} Q${-r * 0.5} ${r * 0.42} ${-r * 0.96} ${r * 0.12} Z`}
        fill={HAIR}
        opacity="0.92"
      />
      {[-14, -7, 0, 7, 14].map((x) => (
        <path key={x} d={`M${x * 0.9} ${-r * 0.84} q${x * 0.12} 10 ${x * 0.05} 22`} stroke="#4f3d32" strokeWidth="0.8" fill="none" />
      ))}
      {/* Sagittal suture & posterior fontanelle */}
      <path d={`M0 ${r * 0.28} L0 ${-r * 0.45} M0 ${-r * 0.45} L${-r * 0.42} ${-r * 0.8} M0 ${-r * 0.45} L${r * 0.42} ${-r * 0.8}`} stroke="#d8b8a0" strokeWidth="1.1" fill="none" opacity="0.7" />
      <circle cy={-r * 0.45} r="1.8" fill="#d8b8a0" opacity="0.75" />
      {face > 0 && (
        <g opacity={face}>
          <path d={`M-12 ${r * 0.5} Q-7 ${r * 0.44} -3 ${r * 0.52} M12 ${r * 0.5} Q7 ${r * 0.44} 3 ${r * 0.52}`} stroke={SKIN_EDGE} strokeWidth="1" fill="none" />
          <path d={`M-11 ${r * 0.62} q4 2 7 0 M11 ${r * 0.62} q-4 2 -7 0`} stroke="#5a3428" strokeWidth="1" fill="none" />
          <ellipse cy={r * 0.74} rx="3.4" ry="2.6" fill="#d89a88" stroke={SKIN_EDGE} strokeWidth="0.7" />
          <path d={`M-5 ${r * 0.88} q5 2.5 10 0`} stroke="#8a3a3a" strokeWidth="1.1" fill="none" />
          <ellipse cx={-r * 0.98} cy="2" rx="3" ry="6" fill="#d8a890" stroke={SKIN_EDGE} strokeWidth="0.8" />
          <ellipse cx={r * 0.98} cy="2" rx="3" ry="6" fill="#d8a890" stroke={SKIN_EDGE} strokeWidth="0.8" />
        </g>
      )}
    </g>
  )
}

function PerineumBackdrop({ open = 1, tear = false }: { open?: number; tear?: boolean }) {
  const rx = 20 + open * 14
  const ry = 18 + open * 14
  return (
    <g>
      <rect width="240" height="180" fill={DRAPE} />
      <ellipse cx="120" cy="108" rx="74" ry="74" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1" />
      <path d="M0 10 Q56 32 54 102 Q52 152 28 180 L0 180 Z" fill={DRAPE_DARK} stroke="#4e7482" />
      <path d="M240 10 Q184 32 186 102 Q188 152 212 180 L240 180 Z" fill={DRAPE_DARK} stroke="#4e7482" />
      <ellipse cx="120" cy="36" rx="46" ry="20" fill={SKIN_DARK} />
      <rect width="240" height="14" fill={DRAPE_DARK} />
      <path d={`M120 ${86 - ry - 10} Q${120 - rx - 16} ${86 - ry} ${120 - rx - 12} 86 Q${120 - rx - 10} ${86 + ry} 120 ${86 + ry + 10}`} fill="none" stroke={SKIN_EDGE} strokeWidth="2" />
      <path d={`M120 ${86 - ry - 10} Q${120 + rx + 16} ${86 - ry} ${120 + rx + 12} 86 Q${120 + rx + 10} ${86 + ry} 120 ${86 + ry + 10}`} fill="none" stroke={SKIN_EDGE} strokeWidth="2" />
      <ellipse cx="120" cy="86" rx={rx} ry={ry} fill={MUCOSA} stroke={MUCOSA_DEEP} strokeWidth="1.2" />
      <path d={`M${120 - rx * 0.75} ${86 + ry * 0.72} Q120 ${86 + ry + 16} ${120 + rx * 0.75} ${86 + ry * 0.72} Q120 ${86 + ry + 3} ${120 - rx * 0.75} ${86 + ry * 0.72} Z`} fill="#f5e7dc" opacity="0.68" />
      {tear && <path d={`M118 ${86 + ry + 1} l2 6 l2 -4`} stroke={BLOOD} strokeWidth="1.4" fill="none" />}
      <circle cx="120" cy="158" r="4.2" fill="#ad7560" stroke={SKIN_EDGE} />
    </g>
  )
}

/* ================================================================ Station 1: Perineal & Crown Control */

export function CrownScene({ done, onAct }: { done: Done; onAct: Act }) {
  const headOn = Boolean(done['crown-head'])
  const perineumOn = Boolean(done['crown-perineum'])
  const [ease, setEase] = useState(0)

  useEffect(() => {
    if (!headOn || !perineumOn) {
      setEase(0)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400)
      setEase(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [headOn, perineumOn])

  return (
    <div className="mw-stage">
      <div className="mw-canvas-wrap">
        <svg viewBox="0 0 240 180" role="img" aria-label="Crowning head and perineum: place one hand on the head and the other on the perineum.">
          <PerineumBackdrop open={0.85 + ease * 0.15} tear={ease > 0.85} />
          <g transform={`translate(120 ${86 + ease * 10}) scale(${0.92 + ease * 0.14})`}>
            <BabyHeadArt face={ease * 0.85} r={27} />
          </g>

          {/* Interactive target 1: Crowning Head */}
          <g
            onClick={() => onAct('crown-head')}
            style={{ cursor: headOn ? 'default' : 'pointer' }}
            role="button"
            aria-label="Place one hand on the baby's head"
          >
            <circle
              cx="120"
              cy="82"
              r="30"
              fill={headOn ? 'rgba(29,107,69,0.08)' : 'rgba(180,83,9,0.16)'}
              stroke={headOn ? '#1d6b45' : '#b45309'}
              strokeWidth={headOn ? 1.5 : 2}
              strokeDasharray={headOn ? undefined : '4 3'}
            />
            {!headOn && (
              <text x="120" y="45" textAnchor="middle" fontSize="8" fontWeight="700" fill="#7c2d12">
                1. TAP HEAD (FLEXION)
              </text>
            )}
          </g>

          {/* Interactive target 2: Mother's Perineum */}
          <g
            onClick={() => onAct('crown-perineum')}
            style={{ cursor: perineumOn ? 'default' : 'pointer' }}
            role="button"
            aria-label="Place the other hand on mother's perineum"
          >
            <ellipse
              cx="120"
              cy="132"
              rx="34"
              ry="16"
              fill={perineumOn ? 'rgba(29,107,69,0.1)' : headOn ? 'rgba(180,83,9,0.2)' : 'rgba(255,255,255,0.12)'}
              stroke={perineumOn ? '#1d6b45' : headOn ? '#b45309' : '#78716c'}
              strokeWidth={headOn && !perineumOn ? 2 : 1.4}
              strokeDasharray={perineumOn ? undefined : '4 3'}
            />
            {!perineumOn && (
              <text x="120" y="135" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={headOn ? '#7c2d12' : '#44403c'}>
                2. GUARD PERINEUM
              </text>
            )}
          </g>

          {headOn && <GloveHand x={120} y={44 + ease * 4} angle={180} scale={0.9} press={ease > 0.1} />}
          {perineumOn && <GloveHand x={120} y={162 + ease * 4} angle={0} scale={0.95} pad press={ease > 0.1} />}
        </svg>
        <div className="mw-hud-bar">
          <span>CROWN CONTROL</span>
          <b>{perineumOn ? 'CONTROLLED DELIVERY · MILD TEAR ONLY' : headOn ? 'HEAD FLEXED · NOW GUARD PERINEUM' : 'TAP HEAD FIRST TO MAINTAIN FLEXION'}</b>
        </div>
      </div>
    </div>
  )
}

/* ================================================================ Station 2: Nuchal Cord Check */

export function NuchalScene({ done, onAct }: { done: Done; onAct: Act }) {
  const checked = Boolean(done['nuchal-feel'])
  const [sweep, setSweep] = useState(checked ? 1 : 0)
  const dragging = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const acc = useRef(0)

  useEffect(() => {
    if (!checked) return
    if (sweep >= 1) return
    let raf = 0
    const start = sweep
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, start + ((now - t0) / 700) * (1 - start))
      setSweep(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [checked])

  function onDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (checked) return
    dragging.current = true
    last.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function onMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!dragging.current || checked || !last.current) return
    const d = Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y)
    last.current = { x: e.clientX, y: e.clientY }
    acc.current += d
    const next = Math.min(1, acc.current / 120)
    setSweep(next)
    if (next > 0.25 && Math.floor(acc.current) % 28 === 0) sfx.swab()
    if (next >= 1) {
      dragging.current = false
      last.current = null
      onAct('nuchal-feel')
    }
  }

  function onUp() {
    dragging.current = false
    last.current = null
  }

  const angleDeg = -140 + sweep * 280
  const rad = (angleDeg * Math.PI) / 180
  const fx = 120 + Math.cos(rad) * 40
  const fy = 92 + Math.sin(rad) * 40

  return (
    <div className="mw-stage">
      <div className="mw-canvas-wrap">
        <svg
          viewBox="0 0 240 180"
          role="img"
          aria-label="Delivered baby head. Sweep your fingers along the back and sides of the baby's neck to check for a nuchal cord."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{ cursor: checked ? 'default' : 'grab' }}
        >
          <PerineumBackdrop open={0.7} />
          {/* Neck sweep track around back and sides */}
          <circle cx="120" cy="92" r="40" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="8" strokeDasharray="5 4" />
          <circle
            cx="120"
            cy="92"
            r="40"
            fill="none"
            stroke={checked ? '#1d6b45' : '#b45309'}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${sweep * 251} 260`}
            transform="rotate(-140 120 92)"
          />
          {/* Delivered head facing down */}
          <g transform="translate(120 92)">
            <BabyHeadArt face={1} r={30} />
          </g>
          {/* Gloved examining fingers sweeping the neck */}
          <g transform={`translate(${fx} ${fy}) rotate(${angleDeg + 90})`} pointerEvents="none">
            <rect x="-5" y="-12" width="4.5" height="18" rx="2.2" fill={GLOVE} stroke={GLOVE_EDGE} strokeWidth="0.9" />
            <rect x="0.5" y="-10" width="4.5" height="16" rx="2.2" fill={GLOVE} stroke={GLOVE_EDGE} strokeWidth="0.9" />
            <circle cx="0" cy="8" r="6" fill={GLOVE} stroke={GLOVE_EDGE} strokeWidth="0.9" />
          </g>
          {!checked && (
            <text x="120" y="26" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fffcf8">
              SWEEP FINGERS AROUND NECK ({Math.round(sweep * 100)}%)
            </text>
          )}
          {checked && (
            <g>
              <rect x="14" y="13" width="212" height="20" rx="10" fill="#1d6b45" />
              <text x="120" y="26" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff">
                ✓ CLEAR · NO NUCHAL CORD FELT
              </text>
            </g>
          )}
        </svg>
        <div className="mw-hud-bar">
          <span>NUCHAL CHECK</span>
          <b>{checked ? 'NO LOOP AROUND NECK' : `SLIDE ACROSS NECK · ${Math.round(sweep * 100)}%`}</b>
        </div>
      </div>
    </div>
  )
}

/* ================================================================ Station 3: Shoulder Delivery */

export function ShouldersScene({ done, onAct, onWarn }: { done: Done; onAct: Act; onWarn: Warn }) {
  const turned = Boolean(done['shoulders-off'])
  const handsOn = Boolean(done['shoulders-sides'])
  const antDone = Boolean(done['shoulders-down'])
  const postDone = Boolean(done['shoulders-up'])

  const [angle, setAngle] = useState(turned ? 90 : 0)
  const [antProg, setAntProg] = useState(antDone ? 1 : 0)
  const [postProg, setPostProg] = useState(postDone ? 1 : 0)
  const [force, setForce] = useState(0)
  const antRef = useRef(antProg)
  const postRef = useRef(postProg)
  antRef.current = antProg
  postRef.current = postProg

  useEffect(() => {
    if (!turned) {
      setAngle(0)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 1100)
      setAngle(p * 90)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [turned])

  useEffect(() => {
    if (antDone) setAntProg(1)
  }, [antDone])

  useEffect(() => {
    if (postDone) setPostProg(1)
  }, [postDone])

  const yShift = antProg * 14 - postProg * 26 + force * 4

  function handleTraction(dt: number, f: number) {
    setForce(f)
    if (!turned) {
      onWarn('Wait! Keep hands off first and allow external rotation.')
      return
    }
    if (!handsOn) {
      onWarn('Place both hands on either side of the baby’s head first.')
      return
    }
    if (Math.abs(f) > 0.65) {
      buzz(45)
      onWarn('Too hard! Use gentle traction in the green zone to avoid stretching the brachial plexus.')
      return
    }
    if (!antDone) {
      if (f < -0.18) {
        onWarn('Anterior shoulder first: apply gentle DOWNWARD traction.')
        return
      }
      if (f > 0.15) {
        const next = Math.min(1, antRef.current + dt / 1.1)
        antRef.current = next
        setAntProg(next)
        if (next >= 1) onAct('shoulders-down')
      }
      return
    }
    if (!postDone) {
      if (f < -0.15) {
        const next = Math.min(1, postRef.current + dt / 1.1)
        postRef.current = next
        setPostProg(next)
        if (next >= 1) onAct('shoulders-up')
      }
    }
  }

  return (
    <div className="mw-stage">
      <div className="mw-flex-row">
        <div className="mw-canvas-wrap">
          <svg viewBox="0 0 240 180" role="img" aria-label="Shoulder delivery simulation: external rotation, parietal grip, downward then upward gentle traction.">
            <PerineumBackdrop open={0.8} />
            {/* Emerging shoulders */}
            {antProg > 0.25 && (
              <ellipse cx="120" cy={72 + yShift * 0.5} rx="22" ry="12" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1" opacity={antProg} />
            )}
            {postProg > 0.25 && (
              <ellipse cx="120" cy={112 + yShift * 0.5} rx="22" ry="12" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1" opacity={postProg} />
            )}
            {/* Head rotating 0 -> 90 deg and shifting with traction */}
            <g
              transform={`translate(120 ${90 + yShift}) rotate(${angle})`}
              onClick={() => {
                if (!turned) onAct('shoulders-off')
                else if (!handsOn) onAct('shoulders-sides')
              }}
              style={{ cursor: !handsOn ? 'pointer' : 'default' }}
            >
              <BabyHeadArt face={1} r={28} />
              {turned && !handsOn && (
                <>
                  <circle cx="0" cy="-34" r="9" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="0" cy="34" r="9" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                </>
              )}
            </g>
            {/* Both hands on either side of the head (parietal bones) */}
            {handsOn && (
              <>
                <GloveHand x={120} y={48 + yShift} angle={180} scale={0.88} press={Math.abs(force) > 0.15} />
                <GloveHand x={120} y={132 + yShift} angle={0} scale={0.88} press={Math.abs(force) > 0.15} />
              </>
            )}
            {/* Visual traction direction cue */}
            {handsOn && !antDone && (
              <g pointerEvents="none">
                <path d="M188 74 L188 106 M182 99 L188 107 L194 99" stroke="#1d6b45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text x="188" y="68" textAnchor="middle" fontSize="7" fontWeight="700" fill="#145c3a">
                  DOWN
                </text>
              </g>
            )}
            {antDone && !postDone && (
              <g pointerEvents="none">
                <path d="M188 106 L188 74 M182 81 L188 73 L194 81" stroke="#1d6b45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text x="188" y="118" textAnchor="middle" fontSize="7" fontWeight="700" fill="#145c3a">
                  UP
                </text>
              </g>
            )}
          </svg>
          <div className="mw-hud-bar">
            <span>ROTATION {Math.round(angle)}°</span>
            <b>
              {postDone
                ? 'SMOOTH SHOULDER DELIVERY!'
                : antDone
                  ? 'ANTERIOR OUT · GENTLE UP FOR POSTERIOR'
                  : handsOn
                    ? 'HOLD STRIP GENTLE DOWN (GREEN)'
                    : turned
                      ? 'TAP HEAD SIDES TO PLACE HANDS'
                      : 'STEP 1: HANDS OFF TO ROTATE'}
            </b>
          </div>
        </div>
        <TractionStrip
          up
          testId="midwife-shoulders-traction"
          disabled={!handsOn || postDone}
          labelDown="DOWN"
          labelUp="UP"
          onEnd={() => setForce(0)}
          onTick={handleTraction}
        />
      </div>
    </div>
  )
}

/* ================================================================ Station 4: Trunk & Lower Part Delivery */

export function TrunkScene({ done, onAct }: { done: Done; onAct: Act }) {
  const neckOn = Boolean(done['trunk-neck'])
  const bodyOn = Boolean(done['trunk-body'])

  if (neckOn && bodyOn) {
    return (
      <div className="mw-stage">
        <figure className="nurse-shot">
          <div className="nurse-plate-frame">
            <img src={plateSrc('birth-baby')} alt="Midwife Ms Chiu holding the crying newborn wrapped in a warm towel." draggable={false} />
            <p className="nurse-readout">Baby girl · Crying · Good perfusion · No birthmarks · Shown to mum · Oxytocin given!</p>
          </div>
        </figure>
      </div>
    )
  }

  return (
    <div className="mw-stage">
      <div className="mw-canvas-wrap">
        <svg viewBox="0 0 240 180" role="img" aria-label="Trunk and lower body delivery: support neck and shoulder, then cradle trunk and legs.">
          <PerineumBackdrop open={0.75} />
          {/* Emerging newborn body */}
          <g>
            <ellipse cx="120" cy="116" rx="22" ry="30" fill="#dba99e" stroke={SKIN_EDGE} strokeWidth="1.2" />
            <ellipse cx="96" cy="108" rx="6" ry="14" fill="#dba99e" stroke={SKIN_EDGE} strokeWidth="1" transform="rotate(25 96 108)" />
            <ellipse cx="144" cy="108" rx="6" ry="14" fill="#dba99e" stroke={SKIN_EDGE} strokeWidth="1" transform="rotate(-25 144 108)" />
            <ellipse cx="106" cy="144" rx="7" ry="14" fill="#dba99e" stroke={SKIN_EDGE} strokeWidth="1" transform="rotate(-14 106 144)" />
            <ellipse cx="134" cy="144" rx="7" ry="14" fill="#dba99e" stroke={SKIN_EDGE} strokeWidth="1" transform="rotate(14 134 144)" />
            <g transform="translate(120 72) rotate(90)">
              <BabyHeadArt face={1} r={24} />
            </g>
          </g>

          {/* Target 1: Neck & Shoulder support */}
          <g onClick={() => onAct('trunk-neck')} style={{ cursor: neckOn ? 'default' : 'pointer' }}>
            <ellipse
              cx="120"
              cy="92"
              rx="32"
              ry="14"
              fill={neckOn ? 'rgba(29,107,69,0.12)' : 'rgba(180,83,9,0.18)'}
              stroke={neckOn ? '#1d6b45' : '#b45309'}
              strokeWidth="1.8"
              strokeDasharray={neckOn ? undefined : '4 3'}
            />
            {!neckOn && (
              <text x="120" y="42" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fffcf8">
                1. SUPPORT NECK &amp; SHOULDER
              </text>
            )}
          </g>

          {/* Target 2: Trunk & Legs cradle */}
          <g onClick={() => onAct('trunk-body')} style={{ cursor: bodyOn ? 'default' : 'pointer' }}>
            <ellipse
              cx="120"
              cy="132"
              rx="34"
              ry="22"
              fill={bodyOn ? 'rgba(29,107,69,0.12)' : neckOn ? 'rgba(180,83,9,0.2)' : 'rgba(255,255,255,0.12)'}
              stroke={bodyOn ? '#1d6b45' : neckOn ? '#b45309' : '#78716c'}
              strokeWidth="1.8"
              strokeDasharray={bodyOn ? undefined : '4 3'}
            />
            {!bodyOn && (
              <text x="120" y="136" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={neckOn ? '#7c2d12' : '#44403c'}>
                2. CRADLE TRUNK &amp; LEGS
              </text>
            )}
          </g>

          {neckOn && <GloveHand x={82} y={88} angle={65} scale={0.88} />}
        </svg>
        <div className="mw-hud-bar">
          <span>TRUNK &amp; LEGS</span>
          <b>{neckOn ? 'NECK SUPPORTED · NOW CRADLE TRUNK & LEGS' : 'TAP NECK & SHOULDER FIRST'}</b>
        </div>
      </div>
    </div>
  )
}

/* ================================================================ Station 5: Clamp & Cut Cord (Drag & Drop Game) */

function IvoryClamp({ x, y, bad = false }: { x: number; y: number; bad?: boolean }) {
  const fill = bad ? '#9a1020' : '#f3efe4'
  const edge = bad ? '#6a0c16' : '#c4b89a'
  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x - 7} y={y - 17} width="14" height="34" rx="3" fill={fill} stroke={edge} strokeWidth="1.5" />
      <rect x={x - 5} y={y - 6} width="10" height="3" fill={edge} />
      <rect x={x - 5} y={y + 3} width="10" height="3" fill={edge} />
    </g>
  )
}

export function ClampScene({
  cm,
  done,
  onPick,
  onAct,
  onWarn,
}: {
  cm: number | null
  done: Done
  onPick: (cm: number) => void
  onAct: Act
  onWarn: Warn
}) {
  const svg = useRef<SVGSVGElement>(null)
  const p = CLAMP_PICTURE
  const nearDone = Boolean(done['clamp-near'])
  const farDone = Boolean(done['clamp-far'])
  const cutDone = Boolean(done['clamp-cut'])
  const close = cm !== null && cm < MIN_CLAMP_CM

  const [farCm, setFarCm] = useState<number | null>(null)
  const [hoverCm, setHoverCm] = useState<number | null>(null)
  const [dragTool, setDragTool] = useState<{ kind: 'near' | 'far' | 'cut'; x: number; y: number } | null>(null)

  const clamp1Cm = cm
  const clamp2Cm = farDone ? (farCm ?? Math.min(8.5, (clamp1Cm ?? 4) + 2.6)) : null
  const clamp1X = clamp1Cm !== null ? p.umbilicusX + clamp1Cm * p.pxPerCm : null
  const clamp2X = clamp2Cm !== null ? p.umbilicusX + clamp2Cm * p.pxPerCm : null
  const cutX = clamp1X !== null && clamp2X !== null ? (clamp1X + clamp2X) / 2 : null

  function dropToolAt(kind: 'near' | 'far' | 'cut', clientX: number, clientY: number) {
    const el = svg.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * p.w
    const y = ((clientY - rect.top) / rect.height) * p.h
    const at = cmAt(x, y)
    if (at === null) {
      onWarn('Drop the tool directly onto the umbilical cord.')
      return
    }
    if (kind === 'near') {
      sfx.clamp()
      onPick(at)
      return
    }
    if (kind === 'far') {
      if (!nearDone || clamp1Cm === null) {
        onWarn('Place the first clamp ≥ 2.5 cm from the umbilicus first.')
        return
      }
      if (at < clamp1Cm + 1.2) {
        sfx.bump()
        onWarn('Place the second clamp further apart toward the mother, leaving room to cut between.')
        return
      }
      setFarCm(at)
      sfx.clamp()
      onAct('clamp-far')
      return
    }
    if (!farDone || clamp1Cm === null || clamp2Cm === null) {
      onWarn('Place both cord clamps before cutting!')
      return
    }
    if (at <= clamp1Cm || at >= clamp2Cm) {
      sfx.bump()
      onWarn('Cut strictly BETWEEN the two clamps so neither end bleeds!')
      return
    }
    sfx.snip()
    onAct('clamp-cut')
  }

  function startDrag(kind: 'near' | 'far' | 'cut', e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    const pid = e.pointerId
    const startX = e.clientX
    const startY = e.clientY
    let moved = false
    setDragTool({ kind, x: e.clientX, y: e.clientY })

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 5) moved = true
      setDragTool({ kind, x: ev.clientX, y: ev.clientY })
      const el = svg.current
      if (el) {
        const rect = el.getBoundingClientRect()
        const lx = ((ev.clientX - rect.left) / rect.width) * p.w
        const ly = ((ev.clientY - rect.top) / rect.height) * p.h
        setHoverCm(cmAt(lx, ly))
      }
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setDragTool(null)
      setHoverCm(null)
      if (moved) dropToolAt(kind, ev.clientX, ev.clientY)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const activeTool = !nearDone ? 'near' : !farDone ? 'far' : !cutDone ? 'cut' : null

  return (
    <div className="mw-stage">
      <figure className="nurse-shot">
        <div className="nurse-plate-frame" data-testid="midwife-clamp-picture">
          <img src={plateSrc('clamp')} alt="The umbilical cord, with a centimetre ruler from the umbilicus." draggable={false} />
          <svg
            ref={svg}
            viewBox={`0 0 ${p.w} ${p.h}`}
            className="nurse-hotspots"
            onPointerMove={(e) => {
              const pt = toLocal(svg.current, e)
              setHoverCm(pt ? cmAt(pt.x, pt.y) : null)
            }}
            onPointerLeave={() => setHoverCm(null)}
            onPointerDown={(e) => {
              const pt = toLocal(svg.current, e)
              if (!pt) return
              const at = cmAt(pt.x, pt.y)
              if (at === null) return
              if (!nearDone) {
                onPick(at)
              } else if (!farDone && clamp1Cm !== null && at >= clamp1Cm + 1.2) {
                setFarCm(at)
                sfx.clamp()
                onAct('clamp-far')
              } else if (farDone && !cutDone && clamp1Cm !== null && clamp2Cm !== null && at > clamp1Cm && at < clamp2Cm) {
                sfx.snip()
                onAct('clamp-cut')
              }
            }}
          >
            {/* Safe 2.5cm zone indicator before first clamp */}
            {!nearDone && (
              <rect
                x={p.umbilicusX + MIN_CLAMP_CM * p.pxPerCm}
                y={p.cordY - 12}
                width={p.w - (p.umbilicusX + MIN_CLAMP_CM * p.pxPerCm) - 10}
                height="24"
                rx="6"
                fill="rgba(29,107,69,0.12)"
                stroke="#1d6b45"
                strokeWidth="1"
                strokeDasharray="3 2"
                pointerEvents="none"
              />
            )}

            {/* Highlighted cut zone between clamps */}
            {nearDone && farDone && !cutDone && clamp1X !== null && clamp2X !== null && (
              <g pointerEvents="none">
                <rect x={clamp1X + 9} y={p.cordY - 13} width={Math.max(10, clamp2X - clamp1X - 18)} height="26" rx="4" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.2" strokeDasharray="3 2" />
                <text x={(clamp1X + clamp2X) / 2} y={p.cordY - 17} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#92400e">
                  CUT HERE ✂
                </text>
              </g>
            )}

            {/* Clean cut visual gap */}
            {cutDone && cutX !== null && (
              <g pointerEvents="none">
                <rect x={cutX - 4} y={p.cordY - 10} width="8" height="20" fill="#fbf9f4" />
                <line x1={cutX - 4} y1={p.cordY - 8} x2={cutX - 4} y2={p.cordY + 8} stroke="#6b7280" strokeWidth="1.2" />
                <line x1={cutX + 4} y1={p.cordY - 8} x2={cutX + 4} y2={p.cordY + 8} stroke="#6b7280" strokeWidth="1.2" />
                <text x={cutX} y={p.cordY - 18} textAnchor="middle" fontSize="7" fontWeight="700" fill="#1d6b45">
                  ✓ CLEAN CUT
                </text>
              </g>
            )}

            {/* Live ruler guide on hover/drag */}
            {hoverCm !== null && !cutDone && (
              <g pointerEvents="none">
                <line
                  x1={p.umbilicusX + hoverCm * p.pxPerCm}
                  y1={p.cordY - 22}
                  x2={p.umbilicusX + hoverCm * p.pxPerCm}
                  y2={p.cordY + 22}
                  stroke={hoverCm < MIN_CLAMP_CM && !nearDone ? '#9a1020' : '#1d6b45'}
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
                <rect
                  x={Math.min(p.w - 44, Math.max(4, p.umbilicusX + hoverCm * p.pxPerCm - 20))}
                  y={16}
                  width="40"
                  height="13"
                  rx="4"
                  fill={hoverCm < MIN_CLAMP_CM && !nearDone ? '#9a1020' : '#1d6b45'}
                />
                <text
                  x={Math.min(p.w - 24, Math.max(24, p.umbilicusX + hoverCm * p.pxPerCm))}
                  y={25}
                  textAnchor="middle"
                  fontSize="6.5"
                  fontWeight="700"
                  fill="#fff"
                >
                  {hoverCm.toFixed(1)} cm
                </text>
              </g>
            )}

            {clamp1X !== null && <IvoryClamp x={clamp1X} y={p.cordY} bad={close} />}
            {clamp2X !== null && <IvoryClamp x={clamp2X} y={p.cordY} />}
          </svg>
        </div>
      </figure>

      {/* Drag-and-drop Instrument Tray */}
      <div className="mw-tray">
        <button
          type="button"
          className="mw-tool"
          data-on={nearDone || undefined}
          data-active={activeTool === 'near' || undefined}
          onPointerDown={(e) => !nearDone && startDrag('near', e)}
        >
          <b>1. Cord Clamp</b>
          <small>{nearDone && clamp1Cm !== null ? `✓ At ${clamp1Cm.toFixed(1)} cm` : 'Drag ≥ 2.5 cm'}</small>
        </button>
        <button
          type="button"
          className="mw-tool"
          data-on={farDone || undefined}
          data-active={activeTool === 'far' || undefined}
          onPointerDown={(e) => !farDone && startDrag('far', e)}
        >
          <b>2. Second Clamp</b>
          <small>{farDone ? '✓ Placed further' : 'Drag further apart'}</small>
        </button>
        <button
          type="button"
          className="mw-tool"
          data-on={cutDone || undefined}
          data-active={activeTool === 'cut' || undefined}
          onPointerDown={(e) => !cutDone && startDrag('cut', e)}
        >
          <b>3. Cord Scissors</b>
          <small>{cutDone ? '✓ Clean cut!' : 'Drag between clamps'}</small>
        </button>
      </div>

      {dragTool && (
        <span className="nurse-drag-ghost nurse-object" style={{ left: dragTool.x + 10, top: dragTool.y + 10, pointerEvents: 'none' }}>
          {dragTool.kind === 'near' ? 'Cord Clamp #1' : dragTool.kind === 'far' ? 'Cord Clamp #2' : 'Cord Scissors ✂'}
        </span>
      )}
    </div>
  )
}

/* ================================================================ Station 6: Controlled Cord Traction (CCT) */

export function CctScene({ done, onAct, onWarn }: { done: Done; onAct: Act; onWarn: Warn }) {
  const guarded = Boolean(done['cct-guard'])
  const cordHeld = Boolean(done['cct-cord'])
  const pulled = Boolean(done['cct-pull'])
  const twisted = Boolean(done['cct-twist'])

  const [descent, setDescent] = useState(pulled ? 1 : 0)
  const [force, setForce] = useState(0)
  const descentRef = useRef(descent)
  descentRef.current = descent

  const spin = useSpin('cw')
  const twistFired = useRef(twisted)

  useEffect(() => {
    if (pulled) setDescent(1)
  }, [pulled])

  useEffect(() => {
    if (twisted) {
      twistFired.current = true
      return
    }
    if (pulled && spin.turns >= 1.5 && !twistFired.current) {
      twistFired.current = true
      sfx.complete()
      onAct('cct-twist')
    }
  }, [spin.turns, pulled, twisted, onAct])

  function handlePull(dt: number, f: number) {
    setForce(f)
    if (!guarded) {
      onWarn('Guard the lower abdomen FIRST (counter-pressure) to prevent uterine inversion!')
      return
    }
    if (!cordHeld) {
      onWarn('Hold the clamped cord close to the vaginal opening first.')
      return
    }
    if (f > 0.65) {
      buzz(45)
      onWarn('Too hard! Gentle, steady traction in the green zone prevents cord avulsion.')
      return
    }
    if (!pulled && f > 0.15) {
      const next = Math.min(1, descentRef.current + dt / 1.3)
      descentRef.current = next
      setDescent(next)
      if (next >= 1) onAct('cct-pull')
    }
  }

  const twistDeg = twisted ? 720 : spin.turns * 360

  return (
    <div className="mw-stage">
      <div className="mw-flex-row">
        <div className="mw-canvas-wrap">
          <svg viewBox="0 0 240 180" role="img" aria-label="Controlled cord traction: counter-pressure on lower abdomen, hold cord, gentle pull, twist placenta out.">
            <rect width="240" height="180" fill={DRAPE} />
            {/* Suprapubic lower abdomen */}
            <ellipse cx="120" cy="48" rx="68" ry="38" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1" />
            <ellipse cx="120" cy="40" rx="28" ry="18" fill={SKIN_DARK} opacity="0.65" />
            {/* Vulva / introitus */}
            <ellipse cx="120" cy="112" rx="56" ry="44" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1" />
            <ellipse cx="120" cy="108" rx="22" ry="18" fill={MUCOSA} stroke={MUCOSA_DEEP} strokeWidth="1.2" />

            {/* Target 1: Suprapubic counter-pressure */}
            <g onClick={() => onAct('cct-guard')} style={{ cursor: guarded ? 'default' : 'pointer' }}>
              <ellipse
                cx="120"
                cy="42"
                rx="34"
                ry="16"
                fill={guarded ? 'rgba(29,107,69,0.12)' : 'rgba(180,83,9,0.18)'}
                stroke={guarded ? '#1d6b45' : '#b45309'}
                strokeWidth="1.8"
                strokeDasharray={guarded ? undefined : '4 3'}
              />
              {!guarded && (
                <text x="120" y="45" textAnchor="middle" fontSize="7" fontWeight="700" fill="#7c2d12">
                  1. COUNTER-PRESSURE
                </text>
              )}
            </g>
            {guarded && (
              <g>
                <GloveHand x={120} y={48} angle={0} scale={0.82} press={force > 0.15} />
                <path d="M120 22 L120 12 M116 16 L120 11 L124 16" stroke="#1d6b45" strokeWidth="1.8" fill="none" />
              </g>
            )}

            {/* Umbilical cord lengthening & placenta descending */}
            <path
              d={`M120 106 Q${122 + force * 3} ${128 + descent * 12} 120 ${152 + descent * 14}`}
              stroke={CORD}
              strokeWidth="6"
              fill="none"
            />
            <path
              d={`M120 106 Q${122 + force * 3} ${128 + descent * 12} 120 ${152 + descent * 14}`}
              stroke={CORD_STRIPE}
              strokeWidth="6"
              strokeDasharray="2 4"
              fill="none"
            />
            {/* Emerging placenta */}
            {descent > 0.15 && (
              <g transform={`translate(120 ${106 + descent * 34}) rotate(${twistDeg})`}>
                <circle r={12 + descent * 14} fill="#8f242c" stroke="#5b141a" strokeWidth="1.4" />
                <circle cx="-5" cy="-4" r="5" fill="#a8333c" opacity="0.65" />
                <circle cx="6" cy="3" r="6" fill="#a8333c" opacity="0.6" />
                <circle cx="-3" cy="6" r="4.5" fill="#731a21" opacity="0.7" />
              </g>
            )}

            {/* Target 2: Hold cord near vaginal opening */}
            <g onClick={() => onAct('cct-cord')} style={{ cursor: cordHeld ? 'default' : 'pointer' }}>
              <rect
                x="98"
                y="118"
                width="44"
                height="28"
                rx="10"
                fill={cordHeld ? 'rgba(29,107,69,0.12)' : guarded ? 'rgba(180,83,9,0.18)' : 'rgba(255,255,255,0.1)'}
                stroke={cordHeld ? '#1d6b45' : guarded ? '#b45309' : '#78716c'}
                strokeWidth="1.6"
                strokeDasharray={cordHeld ? undefined : '4 3'}
              />
              {!cordHeld && (
                <text x="120" y="135" textAnchor="middle" fontSize="6.8" fontWeight="700" fill={guarded ? '#7c2d12' : '#44403c'}>
                  2. HOLD CORD
                </text>
              )}
            </g>
            {cordHeld && !pulled && <GloveHand x={150} y={136 + descent * 12} angle={-60} scale={0.8} press={force > 0.15} />}
            {pulled && (
              <>
                <GloveHand x={86} y={142} angle={55} scale={0.8} />
                <GloveHand x={154} y={142} angle={-55} scale={0.8} />
              </>
            )}
          </svg>
          <div className="mw-hud-bar">
            <span>CCT</span>
            <b>
              {twisted
                ? 'PLACENTA DELIVERED COMPLETE!'
                : pulled
                  ? 'AT VULVA · TWIST MEMBRANES OUT'
                  : cordHeld
                    ? 'PULL STRIP GENTLY DOWN (GREEN)'
                    : guarded
                      ? 'NOW HOLD CORD NEAR VULVA'
                      : 'GUARD LOWER ABDOMEN FIRST'}
            </b>
          </div>
        </div>
        <TractionStrip
          testId="midwife-cct-traction"
          disabled={!cordHeld || pulled}
          labelDown="PULL"
          onEnd={() => setForce(0)}
          onTick={handlePull}
        />
      </div>

      {pulled && !twisted && (
        <div className="mw-controls" data-testid="midwife-cct-dial">
          <Dial label="TWIST" spin={spin} />
          <p className="io-small">
            Circle the dial clockwise to gently twist the membranes out ({Math.min(2, Math.floor(spin.turns + 0.5))}/2 turns), or tap the step below.
          </p>
        </div>
      )}

      {twisted && (
        <div className="sim-banner">
          Placenta is out! Check it out! — “Postnatal care is handed over to you, Nurse Wong. Thank you!”
        </div>
      )}
    </div>
  )
}
