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
const BABY_EDGE = '#a66b52'
const GLOVE_EDGE = '#9b8b68'
const BLOOD = '#9a1020'

function CalloutPill({
  x,
  y,
  w,
  text,
  tone = 'amber',
}: {
  x: number
  y: number
  w: number
  text: string
  tone?: 'amber' | 'slate' | 'green'
}) {
  const fill = tone === 'green' ? '#145c3a' : tone === 'amber' ? '#92400e' : '#334155'
  const stroke = tone === 'green' ? '#86efac' : tone === 'amber' ? '#fcd34d' : '#cbd5e1'
  const pillW = Math.min(228, Math.max(w, text.length * 5.9 + 18))
  const cx = Math.min(234 - pillW / 2, Math.max(6 + pillW / 2, x))
  return (
    <g pointerEvents="none">
      <rect x={cx - pillW / 2} y={y - 7.5} width={pillW} height="15" rx="7.5" fill={fill} fillOpacity="0.94" stroke={stroke} strokeWidth="0.9" />
      <text x={cx} y={y + 1.9} textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#fffcf8" letterSpacing="0.02em">
        {text}
      </text>
    </g>
  )
}

/** Anatomically contoured surgical gloved hand, fingers pointing up (angle=0). */
function GloveHand({
  p,
  x,
  y,
  angle = 0,
  scale = 1,
  pad = false,
  press = false,
  mirror = false,
}: {
  p: string
  x: number
  y: number
  angle?: number
  scale?: number
  pad?: boolean
  press?: boolean
  mirror?: boolean
}) {
  const fill = press ? '#e5d4b0' : `url(#${p}-glove)`
  const sx = mirror ? -scale : scale
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${sx} ${scale})`} pointerEvents="none" filter={`url(#${p}-shadow)`}>
      {pad && (
        <g>
          <rect x="-19" y="-33" width="38" height="16" rx="4.5" fill="#fcfbf7" stroke="#b5b2a4" strokeWidth="1" />
          <path d="M-13 -28 h26 M-13 -24.5 h26 M-13 -21 h26" stroke="#dad6c9" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      )}
      {/* Wrist cuff */}
      <path d="M-8.5 11 L-9.5 22 Q0 24 9.5 22 L8.5 11 Z" fill={fill} stroke={GLOVE_EDGE} strokeWidth="0.85" />
      <path d="M-8.5 14 Q0 15.8 8.5 14" stroke={GLOVE_EDGE} strokeWidth="0.65" fill="none" opacity="0.6" />
      {/* Contoured palm + thumb + tapered fingers */}
      <path
        d="M-10.5 2
           C-11.5 -3 -11 -7.5 -9.5 -9.5
           L-9.5 -20.5 C-9.5 -23 -6.2 -23 -5.8 -20.5 L-5.2 -10.5
           L-4.6 -24.5 C-4.4 -27.2 -0.9 -27.2 -0.6 -24.5 L-0.2 -10.5
           L0.6 -23.8 C0.9 -26.4 4.3 -26.4 4.5 -23.8 L4.6 -10.2
           L5.6 -19.2 C5.9 -21.5 9.1 -21.5 9.2 -19.2 L9.5 -8.5
           C10.8 -5.5 11 0.5 9.6 6
           C8.4 10.6 4.5 13 0 13
           C-4.8 13 -8.6 10.8 -10.2 6.5
           C-12.6 4.5 -16 1.5 -17.2 -3.2
           C-17.8 -5.6 -15 -7.2 -13.4 -5.2
           L-10.5 -0.8 Z"
        fill={fill}
        stroke={GLOVE_EDGE}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Subtle knuckle & palm creases */}
      <path d="M-5.2 -10.5 L-4.8 -8 M-0.2 -10.5 L0 -7.8 M4.6 -10.2 L4.4 -8" stroke={GLOVE_EDGE} strokeWidth="0.65" opacity="0.65" />
      <path d="M-6 0 Q0 -2 6 0.5" stroke={GLOVE_EDGE} strokeWidth="0.6" fill="none" opacity="0.45" />
    </g>
  )
}

/** Two contoured gloved fingers (index + middle) sweeping gently along the baby's neck. */
function SweepFingers({ p, x, y, angle }: { p: string; x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} pointerEvents="none" filter={`url(#${p}-shadow)`}>
      <path
        d="M-6.5 6 C-7 1 -6.2 -4 -5.4 -13.5 C-5.1 -16.2 -1.2 -16.2 -0.8 -13.5 L-0.2 -3
           L0.7 -11.5 C1.1 -14.2 4.8 -14.2 5 -11.5 L5.6 1.5
           C6.4 5.5 5 11.5 0 12.2 C-4.8 12.5 -6.5 9.2 -6.5 6 Z"
        fill={`url(#${p}-glove)`}
        stroke={GLOVE_EDGE}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path d="M-4 -6.5 h2.4 M1.4 -5 h2.4" stroke={GLOVE_EDGE} strokeWidth="0.6" opacity="0.55" />
    </g>
  )
}

/**
 * Clean lithotomy perineal backdrop (240 x 180) with draped flexed thighs hugging the inguinal creases
 * (no stray skin triangles), soft anatomical labia contours, deep birth canal cavity, and stretched perineum.
 */
function PerineumBackdrop({ p, open = 1, tear = false }: { p: string; open?: number; tear?: boolean }) {
  const rx = 21 + open * 12
  const ry = 19 + open * 13
  return (
    <g filter={`url(#${p}-grain)`}>
      <rect width="240" height="180" fill={`url(#${p}-drape)`} />
      <path d="M0 0 Q42 48 34 180 L0 180 Z" fill={`url(#${p}-drape-fold)`} />
      <path d="M240 0 Q198 48 206 180 L240 180 Z" fill={`url(#${p}-drape-fold)`} />

      {/* Central maternal pelvic & perineal field */}
      <path
        d="M50 18 C78 10 162 10 190 18 C200 54 198 112 182 148 C160 164 80 164 58 148 C42 112 40 54 50 18 Z"
        fill={`url(#${p}-skin)`}
        stroke="#a87051"
        strokeWidth="0.9"
      />
      {/* Soft medial inguinal & gluteal contour shading */}
      <path d="M67 28 C61 62 63 106 76 142" stroke="#b97f5e" strokeWidth="4.5" strokeOpacity="0.22" strokeLinecap="round" fill="none" />
      <path d="M173 28 C179 62 177 106 164 142" stroke="#b97f5e" strokeWidth="4.5" strokeOpacity="0.22" strokeLinecap="round" fill="none" />

      {/* Sterile leg drapes smoothly covering flexed thighs along the groin fold (zero stray triangles) */}
      <path d="M-4 -2 L72 -2 C61 42 58 92 67 152 L56 182 L-4 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M244 -2 L168 -2 C179 42 182 92 173 152 L184 182 L244 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M22 4 Q34 70 28 176" stroke="#9ec9d4" strokeWidth="2" strokeOpacity="0.24" fill="none" />
      <path d="M218 4 Q206 70 212 176" stroke="#9ec9d4" strokeWidth="2" strokeOpacity="0.24" fill="none" />

      {/* Upper abdominal & lower under-buttock sterile drapes */}
      <path d="M40 -2 L200 -2 L192 24 Q120 32 48 24 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M54 20 Q120 28 186 20" stroke="#95c5d1" strokeWidth="1" strokeOpacity="0.4" fill="none" />
      <path d="M48 150 Q120 160 192 150 L202 182 L38 182 Z" fill={`url(#${p}-drape)`} stroke="#365d68" strokeWidth="1.2" />
      <path d="M68 158 Q120 166 172 158 L178 180 L62 180 Z" fill="#edf2f0" stroke="#bcc7c2" strokeWidth="0.9" />

      {/* Anatomical labia majora contours */}
      <path d={`M120 ${84 - ry - 11} C${120 - rx - 15} ${84 - ry} ${120 - rx - 12} 84 ${120 - rx - 5} ${84 + ry + 5}`} fill="none" stroke="#a86f50" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
      <path d={`M120 ${84 - ry - 11} C${120 + rx + 15} ${84 - ry} ${120 + rx + 12} 84 ${120 + rx + 5} ${84 + ry + 5}`} fill="none" stroke="#a86f50" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />

      {/* Stretched, pale glistening perineal body */}
      <path
        d={`M${120 - rx * 0.78} ${84 + ry * 0.72} Q120 ${84 + ry + 17} ${120 + rx * 0.78} ${84 + ry * 0.72} Q120 ${84 + ry + 3} ${120 - rx * 0.78} ${84 + ry * 0.72} Z`}
        fill={`url(#${p}-perineum-bulge)`}
        opacity="0.9"
      />
      <path d={`M${120 - rx * 0.42} ${84 + ry + 6} Q120 ${84 + ry + 10} ${120 + rx * 0.42} ${84 + ry + 6}`} stroke="#fff8f2" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.72" />

      {/* Distended vulvar introitus with real birth canal depth */}
      <ellipse cx="120" cy="84" rx={rx} ry={ry} fill={`url(#${p}-canal)`} stroke="#8c303e" strokeWidth="1.4" />
      <ellipse cx="120" cy="84" rx={rx - 1.5} ry={ry - 1.5} fill="none" stroke="#c86572" strokeWidth="1.2" opacity="0.55" />

      {tear && <path d={`M118.5 ${84 + ry + 1} l1.5 5.5 l1.8 -3.8`} stroke={BLOOD} strokeWidth="1.3" strokeLinecap="round" fill="none" />}
      {/* Anal verge */}
      <ellipse cx="120" cy="142" rx="5.2" ry="3.8" fill="#82423d" stroke="#a66454" strokeWidth="0.75" />
      <ellipse cx="120" cy="142" rx="2.4" ry="1.8" fill="#522121" />
    </g>
  )
}

/**
 * Anatomically proportioned newborn head (occiput/crown superiorly, gentle newborn face inferiorly).
 * Soft feathered wet dark hair with realistic wisps — no harsh helmet cut or painted Y-crosshair.
 */
function NewbornHeadArt({ p, face = 0, r = 27 }: { p: string; face?: number; r?: number }) {
  const rx = r * 0.94
  const ry = r * 1.03
  return (
    <g>
      {/* Small anatomical newborn ears at cheek/temple level */}
      {face > 0.25 && (
        <g opacity={Math.min(1, (face - 0.2) * 1.4)}>
          <ellipse cx={-rx * 0.99} cy={ry * 0.22} rx="2.7" ry="5.4" fill="#e4b092" stroke={BABY_EDGE} strokeWidth="0.75" />
          <path d={`M${-rx * 0.99} ${ry * 0.14} q-1.2 2.2 0 4.4`} stroke={BABY_EDGE} strokeWidth="0.6" fill="none" opacity="0.7" />
          <ellipse cx={rx * 0.99} cy={ry * 0.22} rx="2.7" ry="5.4" fill="#e4b092" stroke={BABY_EDGE} strokeWidth="0.75" />
          <path d={`M${rx * 0.99} ${ry * 0.14} q1.2 2.2 0 4.4`} stroke={BABY_EDGE} strokeWidth="0.6" fill="none" opacity="0.7" />
        </g>
      )}

      {/* Rounded oval newborn cranium & soft cheeks */}
      <path
        d={`M0 ${-ry}
           C${rx * 0.72} ${-ry} ${rx * 1.02} ${-ry * 0.45} ${rx} ${ry * 0.12}
           C${rx * 0.98} ${ry * 0.64} ${rx * 0.58} ${ry * 0.98} 0 ${ry}
           C${-rx * 0.58} ${ry * 0.98} ${-rx * 0.98} ${ry * 0.64} ${-rx} ${ry * 0.12}
           C${-rx * 1.02} ${-ry * 0.45} ${-rx * 0.72} ${-ry} 0 ${-ry} Z`}
        fill={`url(#${p}-baby-skin)`}
        stroke={BABY_EDGE}
        strokeWidth="1.05"
      />

      {/* Natural wet dark newborn scalp hair with soft feathered hairline */}
      <path
        d={`M${-rx * 0.96} ${ry * 0.12}
           C${-rx * 1.02} ${-ry * 0.48} ${-rx * 0.72} ${-ry * 1.01} 0 ${-ry * 1.01}
           C${rx * 0.72} ${-ry * 1.01} ${rx * 1.02} ${-ry * 0.48} ${rx * 0.96} ${ry * 0.12}
           C${rx * 0.78} ${-ry * 0.02} ${rx * 0.58} ${-ry * 0.14} ${rx * 0.28} ${-ry * 0.1}
           Q0 ${-ry * 0.02} ${-rx * 0.28} ${-ry * 0.1}
           C${-rx * 0.58} ${-ry * 0.14} ${-rx * 0.78} ${-ry * 0.02} ${-rx * 0.96} ${ry * 0.12} Z`}
        fill={`url(#${p}-crown)`}
      />
      {/* Delicate wet hair wisps & soft sheen */}
      {[-15, -9, -3, 3, 9, 15].map((dx, i) => (
        <path
          key={dx}
          d={`M${dx * 0.7} ${-ry * 0.88} Q${dx * 1.05} ${-ry * 0.42} ${dx * 0.82} ${-ry * 0.06}`}
          stroke={i % 2 === 0 ? '#5c4639' : '#3a2920'}
          strokeWidth="0.9"
          strokeLinecap="round"
          fill="none"
          opacity="0.58"
        />
      ))}
      <ellipse cx={-rx * 0.24} cy={-ry * 0.5} rx={rx * 0.26} ry={ry * 0.14} fill="#ffffff" opacity="0.14" transform="rotate(-18)" />

      {/* Newborn facial features in natural proportions (visible once head extends) */}
      {face > 0 && (
        <g opacity={face}>
          {/* Rosy plump newborn cheeks */}
          <circle cx={-rx * 0.46} cy={ry * 0.48} r={rx * 0.24} fill={`url(#${p}-baby-cheek)`} />
          <circle cx={rx * 0.46} cy={ry * 0.48} r={rx * 0.24} fill={`url(#${p}-baby-cheek)`} />
          {/* Gentle brows */}
          <path d={`M${-rx * 0.52} ${ry * 0.18} Q${-rx * 0.34} ${ry * 0.11} ${-rx * 0.16} ${ry * 0.18}`} stroke="#6e4a38" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.72" />
          <path d={`M${rx * 0.52} ${ry * 0.18} Q${rx * 0.34} ${ry * 0.11} ${rx * 0.16} ${ry * 0.18}`} stroke="#6e4a38" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.72" />
          {/* Peacefully closed newborn eyelids */}
          <path d={`M${-rx * 0.5} ${ry * 0.32} Q${-rx * 0.33} ${ry * 0.39} ${-rx * 0.17} ${ry * 0.32}`} stroke="#4d2c22" strokeWidth="1.05" strokeLinecap="round" fill="none" />
          <path d={`M${rx * 0.5} ${ry * 0.32} Q${rx * 0.33} ${ry * 0.39} ${rx * 0.17} ${ry * 0.32}`} stroke="#4d2c22" strokeWidth="1.05" strokeLinecap="round" fill="none" />
          {/* Petite rounded newborn button nose */}
          <path d={`M-2.2 ${ry * 0.49} Q0 ${ry * 0.56} 2.2 ${ry * 0.49}`} stroke="#a46950" strokeWidth="0.95" strokeLinecap="round" fill="none" />
          <ellipse cx="0" cy={ry * 0.47} rx="2.6" ry="1.8" fill="#f7d5be" opacity="0.55" />
          {/* Relaxed tiny newborn lips & soft chin dimple */}
          <path d={`M-4.2 ${ry * 0.69} Q0 ${ry * 0.76} 4.2 ${ry * 0.69}`} stroke="#9c4844" strokeWidth="1.05" strokeLinecap="round" fill="none" />
          <path d={`M-2.5 ${ry * 0.74} Q0 ${ry * 0.79} 2.5 ${ry * 0.74}`} stroke="#c4786e" strokeWidth="0.7" strokeLinecap="round" fill="none" opacity="0.7" />
        </g>
      )}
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

  const open = 0.85 + ease * 0.15
  const rx = 21 + open * 12
  const ry = 19 + open * 13

  return (
    <div className="mw-stage">
      <div className="mw-canvas-wrap">
        <svg viewBox="0 0 240 180" role="img" aria-label="Crowning head and perineum: place one hand on the head and the other on the perineum.">
          <AtlasDefs p="mwc" />
          <defs>
            {/* Clip emerging head smoothly inside the introitus until it extends */}
            <clipPath id="mwc-introitus-clip">
              <ellipse cx="120" cy="84" rx={rx - 1 + ease * 26} ry={ry - 1 + ease * 26} />
            </clipPath>
          </defs>
          <PerineumBackdrop p="mwc" open={open} tear={ease > 0.85} />

          <g clipPath="url(#mwc-introitus-clip)">
            {/* At crowning (ease=0), the flexed occiput fills the introitus; as ease->1, the head extends and face emerges */}
            <g transform={`translate(120 ${98 + ease * 2}) scale(${0.96 + ease * 0.08})`}>
              <NewbornHeadArt p="mwc" face={Math.max(0, (ease - 0.15) / 0.85)} r={27} />
              {/* Flexed crowning occiput hair dome visible before extension, fading smoothly as brow & face extend */}
              {ease < 0.85 && (
                <ellipse cx="0" cy="-12" rx="25" ry="26" fill="url(#mwc-crown)" opacity={Math.max(0, 1 - ease * 1.35)} />
              )}
              {ease < 0.85 && (
                <g opacity={Math.max(0, 1 - ease * 1.35)}>
                  {[-14, -7, 0, 7, 14].map((dx, i) => (
                    <path key={dx} d={`M${dx * 0.75} -34 Q${dx * 1.05} -14 ${dx * 0.8} 8`} stroke={i % 2 === 0 ? '#5c4639' : '#3a2920'} strokeWidth="0.9" fill="none" opacity="0.55" />
                  ))}
                  <ellipse cx="-7" cy="-20" rx="7" ry="4" fill="#ffffff" opacity="0.14" transform="rotate(-18 -7 -20)" />
                </g>
              )}
            </g>
          </g>

          {/* Subtle stretched anterior labial edge framing the crowning occiput */}
          <path
            d={`M${120 - rx * 0.92} 84 A${rx} ${ry} 0 0 1 ${120 + rx * 0.92} 84`}
            fill="none"
            stroke="#9a3a48"
            strokeWidth="1.5"
            opacity={1 - ease * 0.5}
          />

          {!(headOn && perineumOn) && (
            <>
              <g onClick={() => onAct('crown-head')} style={{ cursor: headOn ? 'default' : 'pointer' }} role="button" aria-label="Place one hand on the baby's head">
                <circle cx="120" cy="84" r="31" fill={headOn ? 'rgba(29,107,69,0.08)' : 'rgba(180,83,9,0.14)'} stroke={headOn ? '#1d6b45' : '#b45309'} strokeWidth={headOn ? 1.5 : 1.9} strokeDasharray={headOn ? undefined : '4 3'} />
                {!headOn && <CalloutPill x={120} y={22} w={132} text="1. TAP HEAD (FLEXION)" tone="amber" />}
              </g>

              <g onClick={() => onAct('crown-perineum')} style={{ cursor: perineumOn ? 'default' : 'pointer' }} role="button" aria-label="Place the other hand on mother's perineum">
                <ellipse cx="120" cy="130" rx="34" ry="14" fill={perineumOn ? 'rgba(29,107,69,0.1)' : headOn ? 'rgba(180,83,9,0.18)' : 'rgba(255,255,255,0.1)'} stroke={perineumOn ? '#1d6b45' : headOn ? '#b45309' : '#64748b'} strokeWidth={headOn && !perineumOn ? 1.9 : 1.4} strokeDasharray={perineumOn ? undefined : '4 3'} />
                {!perineumOn && <CalloutPill x={120} y={156} w={118} text="2. GUARD PERINEUM" tone={headOn ? 'amber' : 'slate'} />}
              </g>
            </>
          )}

          {headOn && <GloveHand p="mwc" x={120} y={40 + ease * 4} angle={180} scale={0.86} press={ease > 0.1} />}
          {perineumOn && <GloveHand p="mwc" x={120} y={156 + ease * 4} angle={0} scale={0.9} pad press={ease > 0.1} />}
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

  const angleDeg = -150 + sweep * 120
  const rad = (angleDeg * Math.PI) / 180
  const fx = 120 + Math.cos(rad) * 35
  const fy = 86 + Math.sin(rad) * 35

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
          <PerineumBackdrop p="mwn" open={0.72} />

          {/* Subtle neck emerging from introitus behind the delivered head */}
          <ellipse cx="120" cy="84" rx="20" ry="18" fill="url(#mwn-baby-skin)" stroke={BABY_EDGE} strokeWidth="0.9" />

          {/* Clean sweep arc along the back and sides of the neck */}
          <path
            d="M86 102 A36 36 0 1 1 154 102"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
          <path
            d="M86 102 A36 36 0 1 1 154 102"
            fill="none"
            stroke={checked ? '#1d6b45' : '#b45309'}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${sweep * 142} 160`}
          />

          <g transform="translate(120 94)" filter="url(#mwn-shadow)">
            <NewbornHeadArt p="mwn" face={1} r={27} />
          </g>

          <SweepFingers p="mwn" x={fx} y={fy} angle={angleDeg + 90} />

          {!checked && <CalloutPill x={120} y={20} w={164} text={`SWEEP FINGERS AROUND NECK (${Math.round(sweep * 100)}%)`} tone="amber" />}
          {checked && <CalloutPill x={120} y={20} w={164} text="✓ CLEAR · NO NUCHAL CORD FELT" tone="green" />}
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

  // Gentle clinically proportioned vertical shift: downward for anterior shoulder, smoothly back up for posterior shoulder
  const yShift = antProg * 12 - postProg * 18 + force * 3.5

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
            <PerineumBackdrop p="mws" open={0.82} />

            {/* Continuous newborn neck & emerging anterior / posterior shoulders connected cleanly to the neck */}
            <g>
              {/* Newborn neck anchored inside the introitus */}
              <path
                d={`M105 ${76 + yShift * 0.35} C112 ${70 + yShift * 0.35} 128 ${70 + yShift * 0.35} 135 ${76 + yShift * 0.35}
                   L137 ${98 + yShift * 0.35} C128 ${104 + yShift * 0.35} 112 ${104 + yShift * 0.35} 103 ${98 + yShift * 0.35} Z`}
                fill="url(#mws-baby-body)"
                stroke={BABY_EDGE}
                strokeWidth="0.9"
              />
              {/* Anterior shoulder emerging organically from beneath the pubic arch */}
              {antProg > 0.08 && (
                <path
                  d={`M${104 - antProg * 6} ${76 + yShift * 0.45}
                     C${106} ${64 - antProg * 7 + yShift * 0.45} ${134} ${64 - antProg * 7 + yShift * 0.45} ${136 + antProg * 6} ${76 + yShift * 0.45}
                     C${134} ${83 + yShift * 0.45} ${106} ${83 + yShift * 0.45} ${104 - antProg * 6} ${76 + yShift * 0.45} Z`}
                  fill="url(#mws-baby-skin)"
                  stroke={BABY_EDGE}
                  strokeWidth="1"
                  opacity={Math.min(1, antProg * 1.2)}
                />
              )}
              {/* Posterior shoulder sweeping smoothly over the perineum */}
              {postProg > 0.08 && (
                <path
                  d={`M${104 - postProg * 6} ${98 + yShift * 0.45}
                     C${106} ${108 + postProg * 8 + yShift * 0.45} ${134} ${108 + postProg * 8 + yShift * 0.45} ${136 + postProg * 6} ${98 + yShift * 0.45}
                     C${134} ${91 + yShift * 0.45} ${106} ${91 + yShift * 0.45} ${104 - postProg * 6} ${98 + yShift * 0.45} Z`}
                  fill="url(#mws-baby-skin)"
                  stroke={BABY_EDGE}
                  strokeWidth="1"
                  opacity={Math.min(1, postProg * 1.2)}
                />
              )}
            </g>

            {/* Delivered head turning smoothly (external rotation 0 -> 90°, facing mother's right thigh) */}
            <g
              transform={`translate(120 ${88 + yShift}) rotate(${angle})`}
              onClick={() => {
                if (!turned) onAct('shoulders-off')
                else if (!handsOn) onAct('shoulders-sides')
              }}
              style={{ cursor: !handsOn ? 'pointer' : 'default' }}
              filter="url(#mws-shadow)"
            >
              <NewbornHeadArt p="mws" face={1} r={26} />
              {turned && !handsOn && (
                <>
                  <circle cx="0" cy="-31" r="8.5" fill="rgba(180,83,9,0.2)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="0" cy="31" r="8.5" fill="rgba(180,83,9,0.2)" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                </>
              )}
            </g>

            {/* Parietal grip hands gently framing the upper and lower sides of the rotated head */}
            {handsOn && (
              <>
                <GloveHand p="mws" x={122} y={44 + yShift} angle={180} scale={0.82} press={Math.abs(force) > 0.15} />
                <GloveHand p="mws" x={122} y={134 + yShift} angle={0} scale={0.82} press={Math.abs(force) > 0.15} mirror />
              </>
            )}

            {!turned && <CalloutPill x={120} y={18} w={146} text="1. TAP HEAD · HANDS OFF" tone="amber" />}
            {turned && !handsOn && <CalloutPill x={120} y={18} w={156} text="2. TAP SIDES · PARIETAL GRIP" tone="amber" />}

            {handsOn && !antDone && (
              <g pointerEvents="none">
                <path d="M204 72 L204 106 M198 99 L204 107 L210 99" stroke="#7dffb2" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <CalloutPill x={204} y={60} w={42} text="DOWN" tone="green" />
              </g>
            )}
            {antDone && !postDone && (
              <g pointerEvents="none">
                <path d="M204 106 L204 72 M198 79 L204 71 L210 79" stroke="#7dffb2" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <CalloutPill x={204} y={118} w={34} text="UP" tone="green" />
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

/* ================================================================ Station 4: Trunk & Lower Part Delivery */

/**
 * Anatomically accurate 3/4 oblique-lateral medical-atlas illustration of trunk & lower-body delivery
 * along the Curve of Carus (head & shoulders already delivered on the left; curved newborn trunk, hips,
 * and flexed legs gliding smoothly head-first out of the mother's vulvar introitus on the right).
 */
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
        <svg viewBox="0 0 240 180" role="img" aria-label="Trunk and lower body delivery: head and shoulders delivered on the left while the curved trunk and flexed legs glide out of the birth canal on the right.">
          <AtlasDefs p="mwt" />
          <defs>
            {/* Clip emerging feet smoothly at the vulvar opening plane */}
            <clipPath id="mwt-canal-exit">
              <path d="M0 0 L184 0 C188 55 186 125 180 180 L0 180 Z" />
            </clipPath>
          </defs>

          <g filter="url(#mwt-grain)">
            {/* Sterile surgical teal delivery field */}
            <rect width="240" height="180" fill="url(#mwt-drape)" />
            <path d="M0 0 Q55 60 36 180 L0 180 Z" fill="url(#mwt-drape-fold)" />
            {/* Clean warm absorbent sterile receiving pad beneath emerging baby */}
            <path d="M0 128 Q105 122 198 134 L192 180 L0 180 Z" fill="#efeae0" stroke="#c8c0b0" strokeWidth="1" />
            <path d="M8 142 Q96 138 184 146" stroke="#ded6c6" strokeWidth="1.2" fill="none" />

            {/* Mother's draped pelvis & perineum in 3/4 oblique view on the right */}
            <path
              d="M174 34 C198 30 226 36 242 46 L242 152 C222 158 192 156 176 144 C162 126 160 66 174 34 Z"
              fill="url(#mwt-skin)"
              stroke="#a87051"
              strokeWidth="1"
            />
            {/* Upper draped flexed thigh & abdominal surgical drape */}
            <path d="M148 -2 L242 -2 L242 58 C216 58 190 54 166 44 C156 32 152 14 148 -2 Z" fill="url(#mwt-drape)" stroke="#365d68" strokeWidth="1.2" />
            <path d="M168 38 C192 48 216 52 238 51" stroke="#98c9d6" strokeWidth="1.4" strokeOpacity="0.45" fill="none" />
            {/* Lower draped buttock / thigh */}
            <path d="M172 134 C196 142 220 144 242 140 L242 182 L162 182 Z" fill="url(#mwt-drape)" stroke="#365d68" strokeWidth="1.2" />

            {/* Stretched vulvar introitus in 3/4 oblique profile hugging the emerging legs */}
            <path
              d="M179 68 C168 74 164 88 166 102 C168 116 175 126 185 128 C196 124 200 109 198 94 C196 79 189 68 179 68 Z"
              fill="url(#mwt-canal)"
              stroke="#8c303e"
              strokeWidth="1.3"
            />
            {/* Stretched pale perineal curve inferiorly */}
            <path d="M169 121 Q181 135 195 127 Q185 139 169 131 Z" fill="url(#mwt-perineum-bulge)" opacity="0.88" />
          </g>

          {/* EMERGING NEWBORN — HEAD-FIRST (left) to FLEXED LEGS GLIDING OUT OF BIRTH CANAL (right) */}
          <g clipPath="url(#mwt-canal-exit)" filter="url(#mwt-shadow)">
            {/* Pearly spiraled umbilical cord trailing smoothly from umbilicus into birth canal */}
            <path d="M124 114 C136 126 156 126 176 112" stroke="url(#mwt-cord-h)" strokeWidth="5.2" strokeLinecap="round" fill="none" />
            <path d="M126 115 C138 125 154 124 174 112" stroke="#8d465b" strokeWidth="1.2" strokeOpacity="0.45" fill="none" />

            {/* Far/background flexed newborn leg emerging from upper introitus */}
            <path
              d="M142 84 C154 78 168 82 180 90 C186 94 184 103 174 102 C164 100 154 96 144 96 Z"
              fill="#d5997d"
              stroke={BABY_EDGE}
              strokeWidth="0.9"
            />

            {/* Continuous anatomically proportioned curved newborn torso (neck -> arched back -> hips -> rounded chest & belly) */}
            <path
              d="M72 78
                 C84 68 106 66 128 71
                 C144 74 156 80 162 90
                 C166 98 164 110 154 116
                 C144 122 128 122 112 117
                 C96 113 84 110 74 102
                 C68 96 66 84 72 78 Z"
              fill="url(#mwt-baby-body)"
              stroke={BABY_EDGE}
              strokeWidth="1.05"
            />
            {/* Soft anatomical dorsal contour & subtle waist/rib shading */}
            <path d="M88 73 Q116 69 144 79" stroke="#fae4d2" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.55" />
            <path d="M114 96 Q128 102 138 96" stroke="#c08064" strokeWidth="0.8" fill="none" opacity="0.45" />
            {/* Tiny umbilical base */}
            <circle cx="123" cy="113" r="2.6" fill="#c7886d" opacity="0.65" />

            {/* Foreground flexed newborn thigh, knee, calf & foot sliding smoothly out of the introitus */}
            <path
              d="M142 94
                 C154 92 166 98 168 108
                 C170 116 164 123 156 122
                 C146 120 138 112 136 102
                 C135 97 138 94 142 94 Z"
              fill="url(#mwt-baby-skin)"
              stroke={BABY_EDGE}
              strokeWidth="1"
            />
            {/* Lower leg & tiny newborn foot extending smoothly from knee into introitus */}
            <path
              d="M158 118
                 C166 116 176 111 184 104
                 C188 100 186 92 178 94
                 C170 97 162 104 154 109 Z"
              fill="url(#mwt-baby-skin)"
              stroke={BABY_EDGE}
              strokeWidth="0.95"
            />
            {/* Soft newborn thigh/hip crease */}
            <path d="M142 104 Q150 110 156 107" stroke={BABY_EDGE} strokeWidth="0.75" strokeLinecap="round" fill="none" opacity="0.55" />

            {/* Naturally flexed plump newborn arm resting softly against the chest */}
            <path
              d="M84 78
                 C94 76 103 83 103 93
                 C103 102 97 110 89 110
                 C83 110 78 107 76 103
                 C75 99 79 95 85 95
                 L90 95
                 C89 90 86 86 82 84"
              fill="url(#mwt-baby-skin)"
              stroke={BABY_EDGE}
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Subtle inner elbow fold */}
            <path d="M89 95 Q92 98 90 102" stroke={BABY_EDGE} strokeWidth="0.7" strokeLinecap="round" fill="none" opacity="0.6" />
            {/* Tiny curled newborn fist resting against chest */}
            <ellipse cx="78" cy="102" rx="4.6" ry="4" fill="url(#mwt-baby-skin)" stroke={BABY_EDGE} strokeWidth="0.85" />
            <path d="M75.5 101 h3.2 M75.5 103 h3" stroke={BABY_EDGE} strokeWidth="0.6" opacity="0.65" />

            {/* DELIVERED NEWBORN HEAD (3/4 profile facing gently forward/down along the Curve of Carus) */}
            <g transform="translate(52 84) rotate(-14)">
              {/* Soft rounded cranium, cheek & chin */}
              <path
                d="M2 -22
                   C16 -22 25 -12 24 2
                   C23 14 15 21 3 21
                   C-7 21 -15 17 -19 10
                   C-21 6 -23 2 -21 -2
                   C-22 -7 -20 -13 -14 -18
                   C-9 -21 -4 -22 2 -22 Z"
                fill="url(#mwt-baby-skin)"
                stroke={BABY_EDGE}
                strokeWidth="1.05"
              />
              {/* Feathered natural wet dark newborn hair over crown and occiput */}
              <path
                d="M-15 -16
                   C-9 -22 -1 -23 8 -22
                   C19 -20 26 -10 25 3
                   C24 10 21 15 16 18
                   C14 12 14 5 11 -1
                   C8 -7 2 -11 -6 -11
                   C-11 -11 -14 -13 -15 -16 Z"
                fill="url(#mwt-crown)"
              />
              {/* Soft wet hair wisps & subtle sheen */}
              <path d="M-4 -19 Q8 -14 16 -4 M2 -20 Q13 -12 20 1 M10 -16 Q18 -8 21 7" stroke="#5a4437" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.6" />
              <ellipse cx="6" cy="-12" rx="6.5" ry="3.2" fill="#ffffff" opacity="0.15" transform="rotate(24 6 -12)" />

              {/* Rosy plump newborn cheek */}
              <circle cx="-6" cy="5" r="6.5" fill="url(#mwt-baby-cheek)" />
              {/* Gentle brow & peacefully closed curved eyelid */}
              <path d="M-15 -5 Q-11 -7.5 -7 -5.5" stroke="#6e4a38" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.72" />
              <path d="M-15 -1 Q-11 1.6 -7 -0.6" stroke="#4d2c22" strokeWidth="1" strokeLinecap="round" fill="none" />
              {/* Soft newborn profile nose */}
              <path d="M-20.5 0 C-23 2 -22.5 5 -19.5 5.5" stroke={BABY_EDGE} strokeWidth="0.9" strokeLinecap="round" fill="none" />
              {/* Relaxed tiny newborn lips */}
              <path d="M-18 10 Q-14.5 11.8 -11.5 10.2" stroke="#9c4844" strokeWidth="0.95" strokeLinecap="round" fill="none" />
              {/* Delicate newborn ear */}
              <ellipse cx="8" cy="4" rx="3.2" ry="4.8" fill="#e6b295" stroke={BABY_EDGE} strokeWidth="0.75" />
              <path d="M7.8 2 q1.4 2 0 4" stroke={BABY_EDGE} strokeWidth="0.6" fill="none" opacity="0.65" />
            </g>
          </g>

          {/* Anterior/foreground lip of stretched vulvar rim overlapping emerging feet for true 3D depth */}
          <path
            d="M179 68 C191 72 197 84 197 98 C197 114 191 124 184 128"
            fill="none"
            stroke="#9c3846"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M182 66 C196 72 203 86 203 100 C203 114 197 126 187 131"
            fill="none"
            stroke="#a86f50"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.75"
          />

          {/* Interactive Target 1: Support neck & shoulder */}
          <g onClick={() => onAct('trunk-neck')} style={{ cursor: neckOn ? 'default' : 'pointer' }} role="button" aria-label="Support the neck and shoulder with one hand">
            <ellipse
              cx="80"
              cy="92"
              rx="24"
              ry="24"
              fill={neckOn ? 'rgba(29,107,69,0.08)' : 'rgba(180,83,9,0.14)'}
              stroke={neckOn ? '#1d6b45' : '#b45309'}
              strokeWidth={neckOn ? 1.5 : 1.8}
              strokeDasharray={neckOn ? undefined : '4 3'}
            />
            {!neckOn && (
              <>
                <line x1="80" y1="30" x2="80" y2="66" stroke="#fcd34d" strokeWidth="1.1" strokeDasharray="2.5 2" pointerEvents="none" />
                <CalloutPill x={100} y={22} w={156} text="1. SUPPORT NECK & SHOULDER" tone="amber" />
              </>
            )}
          </g>

          {/* Interactive Target 2: Cradle trunk & legs */}
          <g onClick={() => onAct('trunk-body')} style={{ cursor: bodyOn ? 'default' : 'pointer' }} role="button" aria-label="Cradle the trunk and legs with the other hand">
            <ellipse
              cx="140"
              cy="98"
              rx="32"
              ry="26"
              fill={bodyOn ? 'rgba(29,107,69,0.1)' : neckOn ? 'rgba(180,83,9,0.16)' : 'rgba(255,255,255,0.08)'}
              stroke={bodyOn ? '#1d6b45' : neckOn ? '#b45309' : '#64748b'}
              strokeWidth={neckOn && !bodyOn ? 1.8 : 1.4}
              strokeDasharray={bodyOn ? undefined : '4 3'}
            />
            {!bodyOn && (
              <>
                <line x1="140" y1="126" x2="140" y2="148" stroke={neckOn ? '#fcd34d' : '#cbd5e1'} strokeWidth="1.1" strokeDasharray="2.5 2" pointerEvents="none" />
                <CalloutPill x={136} y={156} w={144} text="2. CRADLE TRUNK & LEGS" tone={neckOn ? 'amber' : 'slate'} />
              </>
            )}
          </g>

          {/* Gloved supporting hand cradling underneath the baby's neck and shoulder once Step 1 is done */}
          {neckOn && <GloveHand p="mwt" x={72} y={125} angle={14} scale={0.86} />}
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
            <defs>
              {/* Clip emerging placenta cleanly at the upper vulvar margin */}
              <clipPath id="mwcct-vulva-exit">
                <path d="M70 96 Q120 88 170 96 L180 180 L60 180 Z" />
              </clipPath>
            </defs>
            <g filter="url(#mwcct-grain)">
              <rect width="240" height="180" fill="url(#mwcct-drape)" />
              <path d="M0 0 Q42 50 32 180 L0 180 Z" fill="url(#mwcct-drape-fold)" />
              <path d="M240 0 Q198 50 208 180 L240 180 Z" fill="url(#mwcct-drape-fold)" />

              {/* Continuous maternal lower torso / suprapubic abdomen & perineal field */}
              <path
                d="M50 -2 L190 -2 C196 42 194 108 178 152 C160 166 80 166 62 152 C46 108 44 42 50 -2 Z"
                fill="url(#mwcct-skin)"
                stroke={SKIN_EDGE}
                strokeWidth="0.9"
              />
              {/* Subtle umbilicus dimple & contracted uterine fundus above pubis */}
              <ellipse cx="120" cy="11" rx="3.2" ry="2.2" fill="#a87051" opacity="0.65" />
              <ellipse cx="120" cy="36" rx="28" ry="18" fill="#c7646d" opacity="0.22" stroke="#9e3b46" strokeWidth="0.8" strokeDasharray="3 2.5" strokeOpacity="0.45" />

              {/* Sterile leg drapes smoothly covering flexed thighs on left & right */}
              <path d="M-4 -2 L68 -2 C58 46 56 102 68 156 L54 182 L-4 182 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.2" />
              <path d="M244 -2 L172 -2 C182 46 184 102 172 156 L186 182 L244 182 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.2" />

              {/* Clean folded sterile drape across the pubic margin separating abdomen & perineum */}
              <path d="M52 63 Q120 71 188 63 L188 76 Q120 84 52 76 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.1" />
              <path d="M58 67 Q120 74 182 67" stroke="#98c9d6" strokeWidth="1" strokeOpacity="0.45" fill="none" />

              {/* Under-buttock sterile drape & clean receiving pad at bottom */}
              <path d="M50 150 Q120 158 190 150 L200 182 L40 182 Z" fill="url(#mwcct-drape)" stroke="#365d68" strokeWidth="1.2" />
              <path d="M72 157 Q120 164 168 157 L174 180 L66 180 Z" fill="#edf2f0" stroke="#bcc7c2" strokeWidth="0.9" />

              {/* Anatomical labia contours & vulvar introitus with birth canal depth */}
              <path d="M120 82 C98 88 92 104 96 122 C100 132 108 138 116 140" fill="none" stroke="#a86f50" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
              <path d="M120 82 C142 88 148 104 144 122 C140 132 132 138 124 140" fill="none" stroke="#a86f50" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
              <ellipse cx="120" cy="110" rx="20" ry="20" fill="url(#mwcct-canal)" stroke="#8c303e" strokeWidth="1.3" />

              {/* Target 1: Suprapubic counter-pressure */}
              <g onClick={() => onAct('cct-guard')} style={{ cursor: guarded ? 'default' : 'pointer' }} role="button" aria-label="Apply suprapubic counter-pressure to guard uterus">
                <ellipse cx="120" cy="40" rx="34" ry="15" fill={guarded ? 'rgba(29,107,69,0.1)' : 'rgba(180,83,9,0.16)'} stroke={guarded ? '#1d6b45' : '#b45309'} strokeWidth="1.6" strokeDasharray={guarded ? undefined : '4 3'} />
                {!guarded && <CalloutPill x={120} y={40} w={108} text="1. COUNTER-PRESSURE" tone="amber" />}
              </g>
              {guarded && (
                <g>
                  <GloveHand p="mwcct" x={120} y={46} angle={0} scale={0.78} press={force > 0.15} />
                  <path d="M120 20 L120 10 M116 14 L120 9.5 L124 14" stroke="#145c3a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </g>
              )}

              {/* Pearly spiraled umbilical cord & ivory clamp near the introitus */}
              <g>
                <path d={`M120 104 Q${122 + force * 3} ${128 + descent * 10} 120 ${156 + descent * 10}`} stroke="url(#mwcct-cord)" strokeWidth="6.2" strokeLinecap="round" fill="none" />
                <path d={`M119 106 Q${124 + force * 2} ${130 + descent * 9} 118 ${154 + descent * 9}`} stroke="#854e63" strokeWidth="1.3" strokeOpacity="0.48" fill="none" />
                {!pulled && (
                  <g transform={`translate(120 ${132 + descent * 10})`}>
                    <rect x="-9" y="-3.5" width="18" height="7" rx="2" fill="#f5f0e2" stroke="#b5a584" strokeWidth="1" />
                    <line x1="-5" y1="0" x2="5" y2="0" stroke="#c7b898" strokeWidth="0.9" />
                  </g>
                )}
              </g>

              {/* Emerging lobulated placenta with smooth trailing membranes */}
              {descent > 0.15 && (
                <g clipPath="url(#mwcct-vulva-exit)">
                  {/* Smooth translucent membranous veil trailing organically from inside the canal */}
                  <path
                    d={`M113 100 C115 112 112 122 109 ${110 + descent * 24} L131 ${110 + descent * 24} C128 122 125 112 127 100 Z`}
                    fill="#dfd0d2"
                    fillOpacity="0.62"
                    stroke="#bca3a6"
                    strokeWidth="0.7"
                  />
                  <g transform={`translate(120 ${106 + descent * 34}) rotate(${twistDeg})`} filter="url(#mwcct-shadow)">
                    <ellipse rx={13 + descent * 13} ry={11 + descent * 12} fill="url(#mwcct-placenta)" stroke="#521218" strokeWidth="1.3" />
                    <circle cx="-6" cy="-4" r="5.2" fill="url(#mwcct-cotyledon)" opacity="0.74" />
                    <circle cx="6.5" cy="2.5" r="5.8" fill="url(#mwcct-cotyledon)" opacity="0.7" />
                    <circle cx="-3" cy="6.5" r="4.8" fill="url(#mwcct-cotyledon)" opacity="0.72" />
                    <path d="M-9 -5 Q0 -11 9 -4" stroke="#f7dfe2" strokeWidth="1.2" strokeOpacity="0.35" fill="none" />
                  </g>
                </g>
              )}

              {/* Target 2: Hold cord near vaginal opening */}
              {!pulled && (
                <g onClick={() => onAct('cct-cord')} style={{ cursor: cordHeld ? 'default' : 'pointer' }} role="button" aria-label="Hold clamped cord near the vaginal opening">
                  <rect x="96" y="120" width="48" height="28" rx="10" fill={cordHeld ? 'rgba(29,107,69,0.1)' : guarded ? 'rgba(180,83,9,0.16)' : 'rgba(255,255,255,0.1)'} stroke={cordHeld ? '#1d6b45' : guarded ? '#b45309' : '#64748b'} strokeWidth="1.5" strokeDasharray={cordHeld ? undefined : '4 3'} />
                  {!cordHeld && <CalloutPill x={120} y={134} w={82} text="2. HOLD CORD" tone={guarded ? 'amber' : 'slate'} />}
                </g>
              )}
              {cordHeld && !pulled && <GloveHand p="mwcct" x={152} y={136 + descent * 10} angle={-58} scale={0.78} press={force > 0.15} />}
              {pulled && (
                <>
                  <GloveHand p="mwcct" x={84} y={142} angle={55} scale={0.78} mirror />
                  <GloveHand p="mwcct" x={156} y={142} angle={-55} scale={0.78} />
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
