/**
 * Interactive medical-atlas painterly simulations for all 6 Midwife stations:
 * 1. Perineal & Crown Control (hand on crowning head + pad guarding perineum)
 * 2. Nuchal Cord Check (finger sweep along the back & sides of the neck)
 * 3. Shoulder Delivery (hands-off external rotation + parietal grip + gentle down/up traction)
 * 4. Trunk & Lower Part Delivery (neck/shoulder support + trunk/legs cradle -> wrapped newborn)
 * 5. Clamp & Cut Cord (drag-and-drop clamps + scissors on medical-atlas centimetre ruler)
 * 6. Controlled Cord Traction (suprapubic counter-pressure + cord hold + gentle pull + twist dial)
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Dial, TractionStrip, useSpin } from '../bench/controls'
import { toLocal } from '../bench/kit'
import { plateSrc } from '../nurse/art'
import { AtlasDefs, ClampAtlas } from '../nurse/clinicalArt'
import { buzz, sfx } from '../sfx'
import { CLAMP_PICTURE, MIN_CLAMP_CM, cmAt } from '../station/play'

type Done = Record<string, true>
type Act = (id: string) => void
type Warn = (text: string) => void

const SKIN_EDGE = '#9c6648'
const GLOVE_EDGE = '#9b8b68'
const BLOOD = '#9a1020'

function GloveHand({
  p,
  x,
  y,
  angle = 0,
  scale = 1,
  pad = false,
  press = false,
}: {
  p: string
  x: number
  y: number
  angle?: number
  scale?: number
  pad?: boolean
  press?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} pointerEvents="none" filter={`url(#${p}-shadow)`}>
      {pad && (
        <g>
          <rect x="-18" y="-35" width="36" height="17" rx="4" fill="#fcfbf7" stroke="#b5b2a4" strokeWidth="1" />
          <path d="M-13 -29 h26 M-13 -25 h26 M-13 -21 h26" stroke="#d9d6ca" strokeWidth="0.9" />
        </g>
      )}
      <path
        d="M-11 4 Q-12 -6 -9 -10 L9 -10 Q12 -6 11 4 Q10 12 0 13 Q-10 12 -11 4 Z"
        fill={press ? '#e4d3ae' : `url(#${p}-glove)`}
        stroke={GLOVE_EDGE}
        strokeWidth="0.9"
      />
      {[-7.2, -2.4, 2.4, 7.2].map((fx, i) => (
        <rect
          key={fx}
          x={fx - 2.3}
          y={-10 - [13, 16, 15, 11][i]}
          width="4.6"
          height={[14, 17, 16, 12][i]}
          rx="2.3"
          fill={press ? '#e4d3ae' : `url(#${p}-glove)`}
          stroke={GLOVE_EDGE}
          strokeWidth="0.8"
        />
      ))}
      <path d="M-11 2 Q-17 -2 -18 -9 Q-17 -12 -14 -10 L-10 -4" fill={press ? '#e4d3ae' : `url(#${p}-glove)`} stroke={GLOVE_EDGE} strokeWidth="0.8" />
    </g>
  )
}

function BabyHeadArt({ p, face = 0, r = 28 }: { p: string; face?: number; r?: number }) {
  return (
    <g>
      <circle r={r} fill={`url(#${p}-skin)`} stroke={SKIN_EDGE} strokeWidth="1.1" />
      <path
        d={`M${-r * 0.96} ${r * 0.14} Q${-r} ${-r * 1.06} 0 ${-r} Q${r} ${-r * 1.06} ${r * 0.96} ${r * 0.14} Q${r * 0.5} ${r * 0.42} 0 ${r * 0.38} Q${-r * 0.5} ${r * 0.42} ${-r * 0.96} ${r * 0.14} Z`}
        fill={`url(#${p}-crown)`}
      />
      {[-15, -9, -3, 3, 9, 15].map((x) => (
        <path key={x} d={`M${x * 0.85} ${-r * 0.86} q${x * 0.16} 11 ${x * 0.06} 23`} stroke="#5a4538" strokeWidth="0.85" fill="none" opacity="0.62" />
      ))}
      {/* Subtle sagittal suture & posterior fontanelle */}
      <path d={`M0 ${r * 0.25} L0 ${-r * 0.45} M0 ${-r * 0.45} L${-r * 0.38} ${-r * 0.78} M0 ${-r * 0.45} L${r * 0.38} ${-r * 0.78}`} stroke="#c7a590" strokeWidth="0.9" fill="none" opacity="0.45" />
      <ellipse cx={-r * 0.25} cy={-r * 0.4} rx={r * 0.26} ry={r * 0.16} fill="#ffffff" opacity="0.16" transform="rotate(-18)" />
      {face > 0 && (
        <g opacity={face}>
          <path d={`M-11 ${r * 0.5} Q-7 ${r * 0.44} -3 ${r * 0.52} M11 ${r * 0.5} Q7 ${r * 0.44} 3 ${r * 0.52}`} stroke={SKIN_EDGE} strokeWidth="0.9" fill="none" />
          <path d={`M-10 ${r * 0.62} q3.5 2 6.5 0 M10 ${r * 0.62} q-3.5 2 -6.5 0`} stroke="#5a3428" strokeWidth="1" fill="none" />
          <ellipse cy={r * 0.74} rx="3.2" ry="2.4" fill="#d89a88" stroke={SKIN_EDGE} strokeWidth="0.6" />
          <path d={`M-4.5 ${r * 0.88} q4.5 2.4 9 0`} stroke="#8a3a3a" strokeWidth="1" fill="none" />
          <ellipse cx={-r * 0.98} cy="2" rx="2.8" ry="5.6" fill="#dfb094" stroke={SKIN_EDGE} strokeWidth="0.7" />
          <ellipse cx={r * 0.98} cy="2" rx="2.8" ry="5.6" fill="#dfb094" stroke={SKIN_EDGE} strokeWidth="0.7" />
        </g>
      )}
    </g>
  )
}

function PerineumBackdrop({ p, open = 1, tear = false }: { p: string; open?: number; tear?: boolean }) {
  const rx = 20 + open * 14
  const ry = 18 + open * 14
  return (
    <g filter={`url(#${p}-grain)`}>
      <rect width="240" height="180" fill={`url(#${p}-drape)`} />
      <path d="M0 0 Q42 48 34 180 L0 180 Z" fill={`url(#${p}-drape-fold)`} />
      <path d="M240 0 Q198 48 206 180 L240 180 Z" fill={`url(#${p}-drape-fold)`} />
      {/* Draped flexed thighs & central pelvic region */}
      <path d="M-4 12 C42 8 68 38 70 90 C72 132 54 164 30 182 L-4 182 Z" fill={`url(#${p}-thigh-l)`} stroke="#9c684a" strokeWidth="0.8" />
      <path d="M244 12 C198 8 172 38 170 90 C168 132 186 164 210 182 L244 182 Z" fill={`url(#${p}-thigh-r)`} stroke="#9c684a" strokeWidth="0.8" />
      <path d="M-4 -2 L76 -2 C64 42 58 92 54 182 L-4 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M244 -2 L164 -2 C176 42 182 92 186 182 L244 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M22 4 Q34 70 28 176" stroke="#9ec9d4" strokeWidth="2" strokeOpacity="0.24" fill="none" />
      <path d="M218 4 Q206 70 212 176" stroke="#9ec9d4" strokeWidth="2" strokeOpacity="0.24" fill="none" />
      <path
        d="M66 24 C88 12 152 12 174 24 C186 56 188 112 170 146 C152 164 88 164 70 146 C52 112 54 56 66 24 Z"
        fill={`url(#${p}-skin)`}
        stroke="#a87051"
        strokeWidth="1"
      />
      {/* Upper & lower sterile drape hems */}
      <path d="M44 -2 L196 -2 L188 26 Q120 34 52 26 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M52 152 Q120 162 188 152 L198 182 L42 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />

      {/* Anatomical labia contour & introitus */}
      <path d={`M120 ${86 - ry - 12} C${120 - rx - 18} ${86 - ry} ${120 - rx - 14} 86 ${120 - rx - 6} ${86 + ry + 6}`} fill="none" stroke="#a86f50" strokeWidth="1.3" opacity="0.7" />
      <path d={`M120 ${86 - ry - 12} C${120 + rx + 18} ${86 - ry} ${120 + rx + 14} 86 ${120 + rx + 6} ${86 + ry + 6}`} fill="none" stroke="#a86f50" strokeWidth="1.3" opacity="0.7" />
      <ellipse cx="120" cy="86" rx={rx} ry={ry} fill={`url(#${p}-mucosa)`} stroke="#8c303e" strokeWidth="1.2" />
      {/* Stretched perineum */}
      <path
        d={`M${120 - rx * 0.78} ${86 + ry * 0.72} Q120 ${86 + ry + 18} ${120 + rx * 0.78} ${86 + ry * 0.72} Q120 ${86 + ry + 3} ${120 - rx * 0.78} ${86 + ry * 0.72} Z`}
        fill={`url(#${p}-perineum-bulge)`}
        opacity="0.88"
      />
      {tear && <path d={`M118 ${86 + ry + 1} l2 6 l2 -4`} stroke={BLOOD} strokeWidth="1.4" fill="none" />}
      <ellipse cx="120" cy="144" rx="5.5" ry="4.2" fill="#82423d" stroke="#a66454" strokeWidth="0.8" />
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
          <AtlasDefs p="mwc" />
          <PerineumBackdrop p="mwc" open={0.85 + ease * 0.15} tear={ease > 0.85} />
          <g transform={`translate(120 ${86 + ease * 10}) scale(${0.92 + ease * 0.14})`}>
            <BabyHeadArt p="mwc" face={ease * 0.85} r={27} />
          </g>

          <g onClick={() => onAct('crown-head')} style={{ cursor: headOn ? 'default' : 'pointer' }} role="button" aria-label="Place one hand on the baby's head">
            <circle cx="120" cy="82" r="30" fill={headOn ? 'rgba(29,107,69,0.08)' : 'rgba(180,83,9,0.16)'} stroke={headOn ? '#1d6b45' : '#b45309'} strokeWidth={headOn ? 1.5 : 2} strokeDasharray={headOn ? undefined : '4 3'} />
            {!headOn && (
              <text x="120" y="45" textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#fffcf8">
                1. TAP HEAD (FLEXION)
              </text>
            )}
          </g>

          <g onClick={() => onAct('crown-perineum')} style={{ cursor: perineumOn ? 'default' : 'pointer' }} role="button" aria-label="Place the other hand on mother's perineum">
            <ellipse cx="120" cy="132" rx="34" ry="15" fill={perineumOn ? 'rgba(29,107,69,0.1)' : headOn ? 'rgba(180,83,9,0.2)' : 'rgba(255,255,255,0.14)'} stroke={perineumOn ? '#1d6b45' : headOn ? '#b45309' : '#78716c'} strokeWidth={headOn && !perineumOn ? 2 : 1.4} strokeDasharray={perineumOn ? undefined : '4 3'} />
            {!perineumOn && (
              <text x="120" y="135" textAnchor="middle" fontSize="5.8" fontWeight="700" fill={headOn ? '#7c2d12' : '#44403c'}>
                2. GUARD PERINEUM
              </text>
            )}
          </g>

          {headOn && <GloveHand p="mwc" x={120} y={44 + ease * 4} angle={180} scale={0.9} press={ease > 0.1} />}
          {perineumOn && <GloveHand p="mwc" x={120} y={160 + ease * 4} angle={0} scale={0.95} pad press={ease > 0.1} />}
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
    if (!checked || sweep >= 1) return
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
          <AtlasDefs p="mwn" />
          <PerineumBackdrop p="mwn" open={0.7} />
          <circle cx="120" cy="92" r="40" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="8" strokeDasharray="5 4" />
          <circle cx="120" cy="92" r="40" fill="none" stroke={checked ? '#1d6b45' : '#b45309'} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${sweep * 251} 260`} transform="rotate(-140 120 92)" />
          <g transform="translate(120 92)">
            <BabyHeadArt p="mwn" face={1} r={30} />
          </g>
          <g transform={`translate(${fx} ${fy}) rotate(${angleDeg + 90})`} pointerEvents="none" filter="url(#mwn-shadow)">
            <rect x="-5" y="-12" width="4.5" height="18" rx="2.2" fill="url(#mwn-glove)" stroke={GLOVE_EDGE} strokeWidth="0.9" />
            <rect x="0.5" y="-10" width="4.5" height="16" rx="2.2" fill="url(#mwn-glove)" stroke={GLOVE_EDGE} strokeWidth="0.9" />
            <circle cx="0" cy="8" r="6" fill="url(#mwn-glove)" stroke={GLOVE_EDGE} strokeWidth="0.9" />
          </g>
          {!checked && (
            <text x="120" y="24" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fffcf8">
              SWEEP FINGERS AROUND NECK ({Math.round(sweep * 100)}%)
            </text>
          )}
          {checked && (
            <g>
              <rect x="14" y="11" width="212" height="20" rx="10" fill="#1d6b45" />
              <text x="120" y="24" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff">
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
    if (!postDone && f < -0.15) {
      const next = Math.min(1, postRef.current + dt / 1.1)
      postRef.current = next
      setPostProg(next)
      if (next >= 1) onAct('shoulders-up')
    }
  }

  return (
    <div className="mw-stage">
      <div className="mw-flex-row">
        <div className="mw-canvas-wrap">
          <svg viewBox="0 0 240 180" role="img" aria-label="Shoulder delivery simulation: external rotation, parietal grip, downward then upward gentle traction.">
            <AtlasDefs p="mws" />
            <PerineumBackdrop p="mws" open={0.8} />
            {antProg > 0.25 && <ellipse cx="120" cy={72 + yShift * 0.5} rx="22" ry="12" fill="url(#mws-skin)" stroke={SKIN_EDGE} strokeWidth="1" opacity={antProg} />}
            {postProg > 0.25 && <ellipse cx="120" cy={112 + yShift * 0.5} rx="22" ry="12" fill="url(#mws-skin)" stroke={SKIN_EDGE} strokeWidth="1" opacity={postProg} />}
            <g
              transform={`translate(120 ${90 + yShift}) rotate(${angle})`}
              onClick={() => {
                if (!turned) onAct('shoulders-off')
                else if (!handsOn) onAct('shoulders-sides')
              }}
              style={{ cursor: !handsOn ? 'pointer' : 'default' }}
            >
              <BabyHeadArt p="mws" face={1} r={28} />
              {turned && !handsOn && (
                <>
                  <circle cx="0" cy="-34" r="9" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="0" cy="34" r="9" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                </>
              )}
            </g>
            {handsOn && (
              <>
                <GloveHand p="mws" x={120} y={48 + yShift} angle={180} scale={0.88} press={Math.abs(force) > 0.15} />
                <GloveHand p="mws" x={120} y={132 + yShift} angle={0} scale={0.88} press={Math.abs(force) > 0.15} />
              </>
            )}
            {handsOn && !antDone && (
              <g pointerEvents="none">
                <path d="M192 74 L192 106 M186 99 L192 107 L198 99" stroke="#1d6b45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text x="192" y="68" textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#fffcf8">
                  DOWN
                </text>
              </g>
            )}
            {antDone && !postDone && (
              <g pointerEvents="none">
                <path d="M192 106 L192 74 M186 81 L192 73 L198 81" stroke="#1d6b45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text x="192" y="118" textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#fffcf8">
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
        <TractionStrip up testId="midwife-shoulders-traction" disabled={!handsOn || postDone} labelDown="DOWN" labelUp="UP" onEnd={() => setForce(0)} onTick={handleTraction} />
      </div>
    </div>
  )
}

/* ================================================================ Station 4: Trunk & Lower Part Delivery (Anatomical Lateral Obstetric View) */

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
        <svg viewBox="0 0 240 180" role="img" aria-label="Lateral clinical delivery view: head and shoulders delivered first toward the right, trunk and flexed legs emerging from the draped birth canal on the left.">
          <AtlasDefs p="mwt" />
          <g filter="url(#mwt-grain)">
            {/* Warm delivery room & sterile sheet background */}
            <rect width="240" height="180" fill="url(#mwt-linen)" />
            {/* Delivery bed mattress & sterile under-sheet */}
            <path d="M0 132 L240 132 L240 180 L0 180 Z" fill="#dce5ea" />
            <path d="M0 132 L240 132 L240 144 L0 144 Z" fill="url(#mwt-drape)" opacity="0.88" />
            <line x1="0" y1="132" x2="240" y2="132" stroke="#365d68" strokeWidth="1.2" />

            {/* Maternal draped pelvis & flexed thigh on the LEFT (lateral obstetric view) */}
            {/* Maternal lower back / buttock resting on bed */}
            <path d="M0 78 C24 76 48 84 62 104 C70 118 66 134 52 142 L0 142 Z" fill="url(#mwt-skin)" stroke={SKIN_EDGE} strokeWidth="1" />
            {/* Draped upper flexed thigh & abdomen sloping up to top-left */}
            <path d="M0 0 L86 0 C80 32 72 60 60 80 C46 78 24 76 0 78 Z" fill="url(#mwt-drape)" stroke="#365d68" strokeWidth="1.2" />
            <path d="M18 4 Q48 36 46 76" stroke="#9ec9d4" strokeWidth="2.5" strokeOpacity="0.28" fill="none" />
            {/* Sterile under-buttock drape fold */}
            <path d="M0 128 L72 128 L66 154 L0 154 Z" fill="url(#mwt-drape)" stroke="#365d68" strokeWidth="1" />

            {/* Stretched vaginal introitus on the left-center (facing rightward along the Curve of Carus) */}
            <ellipse cx="62" cy="100" rx="11" ry="24" fill="url(#mwt-mucosa)" stroke="#8c303e" strokeWidth="1.3" />

            {/* NEWBORN EMERGING HEAD-FIRST FROM LEFT INTROITUS TOWARD RIGHT (along Curve of Carus) */}
            <g filter="url(#mwt-shadow)">
              {/* Umbilical cord trailing back into introitus */}
              <path d="M58 106 Q72 118 94 114" stroke="url(#mwt-cord-h)" strokeWidth="4.2" fill="none" strokeLinecap="round" />

              {/* Continuous anatomical newborn silhouette: hips/buttocks emerging from introitus -> curved back & shoulder -> neck */}
              <path
                d="M56 96 C64 86 78 82 96 78 C118 73 140 72 154 75 C160 76 164 78 168 77 L170 96 C164 98 158 100 152 104 C138 114 114 118 92 115 C78 113 64 112 56 106 Z"
                fill="url(#mwt-skin)"
                stroke={SKIN_EDGE}
                strokeWidth="1.1"
              />
              {/* Subtle warm shading along back/spine & soft neck crease */}
              <path d="M84 86 Q116 76 148 79" stroke="#f7dec8" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.55" />
              <path d="M156 80 Q158 88 154 96" stroke="#b87c5a" strokeWidth="0.9" fill="none" opacity="0.45" />

              {/* Flexed thigh & bent knee tucking out of the introitus (natural newborn flexion) */}
              <path
                d="M58 102 C68 98 82 102 86 112 C88 118 82 126 74 126 C66 126 58 118 58 108"
                fill="url(#mwt-skin)"
                stroke={SKIN_EDGE}
                strokeWidth="1"
                strokeLinecap="round"
              />

              {/* Newborn flexed upper arm & tiny fist resting naturally across chest */}
              <path
                d="M140 82 C148 88 148 101 138 106 C130 110 122 105 123 99 C125 94 132 95 136 92"
                fill="url(#mwt-skin)"
                stroke={SKIN_EDGE}
                strokeWidth="1"
                strokeLinecap="round"
              />
              <circle cx="125" cy="100" r="4.2" fill="url(#mwt-skin)" stroke={SKIN_EDGE} strokeWidth="0.9" />

              {/* Newborn DELIVERED HEAD furthest out to the RIGHT (lateral profile, x=162..214) */}
              <g transform="translate(186 82) rotate(-8)">
                {/* Cranium & profile face */}
                <ellipse cx="0" cy="0" rx="24" ry="21" fill="url(#mwt-skin)" stroke={SKIN_EDGE} strokeWidth="1.1" />
                {/* Nose, closed eye, gentle cheeks & chin facing downward-right */}
                <path d="M12 15 Q16 20 12 22 Q7 22 4 19" fill="url(#mwt-skin)" stroke={SKIN_EDGE} strokeWidth="0.9" />
                <path d="M6 12 Q10 14 14 11" stroke="#5a3428" strokeWidth="1.1" fill="none" strokeLinecap="round" />
                <path d="M1 18 Q5 20 8 18" stroke="#8a3a3a" strokeWidth="1" fill="none" strokeLinecap="round" />
                {/* Wet dark newborn hair covering the upper/back occiput */}
                <path
                  d="M-23 3 C-26 -12 -12 -22 6 -21 C18 -20 25 -10 23 2 C15 -4 4 -6 -6 -2 C-14 1 -19 4 -23 3 Z"
                  fill="url(#mwt-crown)"
                />
                {[-12, -4, 4, 12].map((hx) => (
                  <path key={hx} d={`M${hx - 4} -18 Q${hx + 2} -10 ${hx + 4} -4`} stroke="#5a4538" strokeWidth="0.85" fill="none" opacity="0.6" />
                ))}
                <ellipse cx="-5" cy="-12" rx="7" ry="4" fill="#ffffff" opacity="0.16" transform="rotate(-14 -5 -12)" />
                {/* Ear */}
                <ellipse cx="-2" cy="4" rx="3.4" ry="4.8" fill="#dfb094" stroke={SKIN_EDGE} strokeWidth="0.8" />
              </g>
            </g>

            {/* Anterior maternal drape rim overlapping introitus edge naturally */}
            <path d="M58 76 C64 82 64 90 62 96" fill="none" stroke="#8c303e" strokeWidth="1.6" opacity="0.7" />

            {/* TARGET 1: Support Neck & Shoulder (underneath neck/shoulder at right-center) */}
            <g onClick={() => onAct('trunk-neck')} style={{ cursor: neckOn ? 'default' : 'pointer' }}>
              <ellipse
                cx="158"
                cy="94"
                rx="24"
                ry="20"
                fill={neckOn ? 'rgba(29,107,69,0.12)' : 'rgba(180,83,9,0.16)'}
                stroke={neckOn ? '#1d6b45' : '#b45309'}
                strokeWidth="1.8"
                strokeDasharray={neckOn ? undefined : '4 3'}
              />
              {!neckOn && (
                <g pointerEvents="none">
                  <rect x="108" y="18" width="122" height="16" rx="8" fill="rgba(124,45,18,0.9)" />
                  <text x="169" y="28.5" textAnchor="middle" fontSize="5" fontWeight="700" fill="#fffcf8">
                    1. NECK &amp; SHOULDER
                  </text>
                  <line x1="164" y1="34" x2="160" y2="72" stroke="#b45309" strokeWidth="1.2" strokeDasharray="2.5 2" />
                </g>
              )}
            </g>

            {/* TARGET 2: Cradle Trunk & Legs (along emerging trunk/hips at left-center) */}
            <g onClick={() => onAct('trunk-body')} style={{ cursor: bodyOn ? 'default' : 'pointer' }}>
              <ellipse
                cx="102"
                cy="102"
                rx="30"
                ry="22"
                fill={bodyOn ? 'rgba(29,107,69,0.12)' : neckOn ? 'rgba(180,83,9,0.18)' : 'rgba(255,255,255,0.12)'}
                stroke={bodyOn ? '#1d6b45' : neckOn ? '#b45309' : '#78716c'}
                strokeWidth="1.8"
                strokeDasharray={bodyOn ? undefined : '4 3'}
              />
              {!bodyOn && (
                <g pointerEvents="none">
                  <rect x="46" y="148" width="112" height="16" rx="8" fill={neckOn ? 'rgba(124,45,18,0.9)' : 'rgba(68,64,60,0.85)'} />
                  <text x="102" y="158.5" textAnchor="middle" fontSize="5" fontWeight="700" fill="#fffcf8">
                    2. TRUNK &amp; LEGS
                  </text>
                  <line x1="102" y1="148" x2="102" y2="124" stroke={neckOn ? '#b45309' : '#78716c'} strokeWidth="1.2" strokeDasharray="2.5 2" />
                </g>
              )}
            </g>

            {/* Supporting gloved hand sliding smoothly underneath neck & shoulder */}
            {neckOn && <GloveHand p="mwt" x={162} y={118} angle={-18} scale={0.86} />}
          </g>
        </svg>
        <div className="mw-hud-bar">
          <span>TRUNK &amp; LEGS</span>
          <b>{neckOn ? 'NECK SUPPORTED · NOW CRADLE TRUNK & LEGS' : 'TAP NECK & SHOULDER FIRST'}</b>
        </div>
      </div>
    </div>
  )
}

/* ================================================================ Station 5: Clamp & Cut Cord (Medical-Atlas Ruler + Drag & Drop) */

function IvoryClamp({ x, y, bad = false }: { x: number; y: number; bad?: boolean }) {
  const fill = bad ? '#9a1020' : '#f5f0e2'
  const edge = bad ? '#6a0c16' : '#b5a584'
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
          <svg
            ref={svg}
            viewBox={`0 0 ${p.w} ${p.h}`}
            className="block h-full w-full select-none"
            role="img"
            aria-label="Umbilical cord and centimetre ruler from the baby's umbilicus."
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
            <ClampAtlas prefix="clmp" />

            {!nearDone && (
              <rect
                x={p.umbilicusX + MIN_CLAMP_CM * p.pxPerCm}
                y={p.cordY - 12}
                width={p.w - (p.umbilicusX + MIN_CLAMP_CM * p.pxPerCm) - 6}
                height="24"
                rx="5"
                fill="rgba(29,107,69,0.12)"
                stroke="#1d6b45"
                strokeWidth="1"
                strokeDasharray="3 2"
                pointerEvents="none"
              />
            )}

            {nearDone && farDone && !cutDone && clamp1X !== null && clamp2X !== null && (
              <g pointerEvents="none">
                <rect x={clamp1X + 9} y={p.cordY - 13} width={Math.max(10, clamp2X - clamp1X - 18)} height="26" rx="4" fill="rgba(180,83,9,0.22)" stroke="#b45309" strokeWidth="1.2" strokeDasharray="3 2" />
                <text x={(clamp1X + clamp2X) / 2} y={p.cordY - 17} textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#92400e">
                  CUT HERE ✂
                </text>
              </g>
            )}

            {cutDone && cutX !== null && (
              <g pointerEvents="none">
                <rect x={cutX - 4} y={p.cordY - 10} width="8" height="20" fill="#f3ecde" />
                <line x1={cutX - 4} y1={p.cordY - 8} x2={cutX - 4} y2={p.cordY + 8} stroke="#6b7280" strokeWidth="1.2" />
                <line x1={cutX + 4} y1={p.cordY - 8} x2={cutX + 4} y2={p.cordY + 8} stroke="#6b7280" strokeWidth="1.2" />
                <rect x={Math.min(p.w - 86, Math.max(106, cutX - 42))} y={14} width="84" height="14" rx="7" fill="#1d6b45" />
                <text x={Math.min(p.w - 44, Math.max(148, cutX))} y={23.5} textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#ffffff">
                  ✓ CLEAN CUT
                </text>
              </g>
            )}

            {hoverCm !== null && !cutDone && (
              <g pointerEvents="none">
                <line x1={p.umbilicusX + hoverCm * p.pxPerCm} y1={p.cordY - 22} x2={p.umbilicusX + hoverCm * p.pxPerCm} y2={p.cordY + 22} stroke={hoverCm < MIN_CLAMP_CM && !nearDone ? '#9a1020' : '#1d6b45'} strokeWidth="1.2" strokeDasharray="2 2" />
                <rect x={Math.min(p.w - 46, Math.max(4, p.umbilicusX + hoverCm * p.pxPerCm - 23))} y={12} width="46" height="13" rx="4" fill={hoverCm < MIN_CLAMP_CM && !nearDone ? '#9a1020' : '#1d6b45'} />
                <text x={Math.min(p.w - 23, Math.max(27, p.umbilicusX + hoverCm * p.pxPerCm))} y={21} textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff">
                  {hoverCm.toFixed(1)} cm
                </text>
              </g>
            )}

            {clamp1X !== null && <IvoryClamp x={clamp1X} y={p.cordY} bad={close} />}
            {clamp2X !== null && <IvoryClamp x={clamp2X} y={p.cordY} />}
          </svg>
        </div>
      </figure>

      <div className="mw-tray">
        <button type="button" className="mw-tool" data-on={nearDone || undefined} data-active={activeTool === 'near' || undefined} onPointerDown={(e) => !nearDone && startDrag('near', e)}>
          <b>1. Cord Clamp</b>
          <small>{nearDone && clamp1Cm !== null ? `✓ At ${clamp1Cm.toFixed(1)} cm` : 'Drag ≥ 2.5 cm'}</small>
        </button>
        <button type="button" className="mw-tool" data-on={farDone || undefined} data-active={activeTool === 'far' || undefined} onPointerDown={(e) => !farDone && startDrag('far', e)}>
          <b>2. Second Clamp</b>
          <small>{farDone ? '✓ Placed further' : 'Drag further apart'}</small>
        </button>
        <button type="button" className="mw-tool" data-on={cutDone || undefined} data-active={activeTool === 'cut' || undefined} onPointerDown={(e) => !cutDone && startDrag('cut', e)}>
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
            <AtlasDefs p="mwcct" />
            <g filter="url(#mwcct-grain)">
              <rect width="240" height="180" fill="url(#mwcct-drape)" />
              <path d="M0 0 Q42 50 32 180 L0 180 Z" fill="url(#mwcct-drape-fold)" />
              <path d="M240 0 Q198 50 208 180 L240 180 Z" fill="url(#mwcct-drape-fold)" />
              {/* Continuous anatomical lower abdomen -> mons pubis -> vulva framed by sterile leg drapes */}
              <path d="M50 0 C54 40 52 94 64 146 C86 164 154 164 176 146 C188 94 186 40 190 0 Z" fill="url(#mwcct-skin)" stroke={SKIN_EDGE} strokeWidth="1" />
              {/* Sterile leg drapes framing thighs left and right */}
              <path d="M-2 -2 L62 -2 C54 46 50 96 46 182 L-2 182 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.2" />
              <path d="M242 -2 L178 -2 C186 46 190 96 194 182 L242 182 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.2" />
              {/* Umbilicus & suprapubic uterine fundus contour */}
              <ellipse cx="120" cy="14" rx="4" ry="2.5" fill="#ad7556" opacity="0.65" />
              <ellipse cx="120" cy="40" rx="28" ry="18" fill="#c7646d" opacity="0.22" stroke="#99424d" strokeWidth="0.9" strokeDasharray="3 2" />
              {/* Pubic symphysis arch landmark */}
              <path d="M92 68 Q120 62 148 68" stroke="#8a5238" strokeWidth="1.1" strokeDasharray="3 2" fill="none" opacity="0.55" />
              {/* Draped vulva / introitus */}
              <path d="M120 82 C98 90 90 104 94 120 C98 132 108 138 120 140 C132 138 142 132 146 120 C150 104 142 90 120 82 Z" fill="#d99a7e" opacity="0.45" />
              <ellipse cx="120" cy="110" rx="21" ry="19" fill="url(#mwcct-mucosa)" stroke="#8c303e" strokeWidth="1.2" />

              {/* Target 1: Suprapubic counter-pressure */}
              <g onClick={() => onAct('cct-guard')} style={{ cursor: guarded ? 'default' : 'pointer' }}>
                <ellipse cx="120" cy="42" rx="36" ry="16" fill={guarded ? 'rgba(29,107,69,0.12)' : 'rgba(180,83,9,0.18)'} stroke={guarded ? '#1d6b45' : '#b45309'} strokeWidth="1.8" strokeDasharray={guarded ? undefined : '4 3'} />
                {!guarded && (
                  <text x="120" y="45" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#7c2d12">
                    1. COUNTER-PRESSURE
                  </text>
                )}
              </g>
              {guarded && (
                <g>
                  <GloveHand p="mwcct" x={120} y={48} angle={0} scale={0.82} press={force > 0.15} />
                  <path d="M120 22 L120 12 M116 16 L120 11 L124 16" stroke="#1d6b45" strokeWidth="1.8" fill="none" />
                </g>
              )}

              {/* Pearly spiraled umbilical cord */}
              <path d={`M120 108 Q${122 + force * 3} ${130 + descent * 12} 120 ${154 + descent * 14}`} stroke="url(#mwcct-cord)" strokeWidth="6.5" strokeLinecap="round" fill="none" />
              <path d={`M119 110 Q${124 + force * 2} ${132 + descent * 10} 118 ${152 + descent * 12}`} stroke="#854e63" strokeWidth="1.3" strokeOpacity="0.48" fill="none" />

              {/* Emerging lobulated placenta */}
              {descent > 0.15 && (
                <g transform={`translate(120 ${108 + descent * 34}) rotate(${twistDeg})`} filter="url(#mwcct-shadow)">
                  <circle r={12 + descent * 14} fill="url(#mwcct-placenta)" stroke="#521218" strokeWidth="1.4" />
                  <circle cx="-5" cy="-4" r="5.5" fill="url(#mwcct-cotyledon)" opacity="0.72" />
                  <circle cx="6" cy="3" r="6" fill="url(#mwcct-cotyledon)" opacity="0.68" />
                  <circle cx="-3" cy="6" r="4.8" fill="url(#mwcct-cotyledon)" opacity="0.7" />
                </g>
              )}

              {/* Target 2: Hold cord near vaginal opening */}
              <g onClick={() => onAct('cct-cord')} style={{ cursor: cordHeld ? 'default' : 'pointer' }}>
                <rect x="96" y="120" width="48" height="28" rx="10" fill={cordHeld ? 'rgba(29,107,69,0.12)' : guarded ? 'rgba(180,83,9,0.18)' : 'rgba(255,255,255,0.12)'} stroke={cordHeld ? '#1d6b45' : guarded ? '#b45309' : '#78716c'} strokeWidth="1.6" strokeDasharray={cordHeld ? undefined : '4 3'} />
                {!cordHeld && (
                  <text x="120" y="136" textAnchor="middle" fontSize="5.4" fontWeight="700" fill={guarded ? '#7c2d12' : '#44403c'}>
                    2. HOLD CORD
                  </text>
                )}
              </g>
              {cordHeld && !pulled && <GloveHand p="mwcct" x={150} y={138 + descent * 12} angle={-60} scale={0.8} press={force > 0.15} />}
              {pulled && (
                <>
                  <GloveHand p="mwcct" x={86} y={142} angle={55} scale={0.8} />
                  <GloveHand p="mwcct" x={154} y={142} angle={-55} scale={0.8} />
                </>
              )}
            </g>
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
        <TractionStrip testId="midwife-cct-traction" disabled={!cordHeld || pulled} labelDown="PULL" onEnd={() => setForce(0)} onTick={handlePull} />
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
