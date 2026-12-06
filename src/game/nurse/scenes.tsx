/**
 * Stations 6–12 are things the nurse does on the picture: coach a live contraction,
 * use the newborn tools, palpate then inject, find the separation signs, weigh the
 * placenta, drag the cord blood, and check the mother.
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { plateSrc } from './art'
import { BIRTH_CLOCK_RATE, fhrAt, toco, wavePhase, type WavePhase } from './ctg'

type Done = Record<string, true>
type Act = (id: string) => void
type Miss = (text: string) => void

const PHASE_WORD: Record<WavePhase, string> = { rise: 'RISING', fade: 'FADING', rest: 'BETWEEN' }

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
  return {
    onPointerDown(e: ReactPointerEvent) {
      if (fired.current) return
      dist.current = 0
      last.current = { x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e: ReactPointerEvent) {
      if (!last.current || fired.current) return
      dist.current += Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y)
      last.current = { x: e.clientX, y: e.clientY }
      if (dist.current >= need) {
        fired.current = true
        last.current = null
        onDone()
      }
    },
    onPointerUp() {
      last.current = null
    },
  }
}

function Hot({
  id,
  label,
  on,
  style,
  onPress,
  rub,
}: {
  id: string
  label: string
  on: boolean
  style: CSSProperties
  onPress?: () => void
  rub?: () => void
}) {
  const bind = useRub(() => rub?.())
  return (
    <button
      type="button"
      className="nurse-hit"
      data-testid={id}
      data-on={on || undefined}
      aria-label={label}
      aria-pressed={on}
      style={style}
      onClick={rub ? undefined : onPress}
      onPointerDown={rub && !on ? bind.onPointerDown : undefined}
      onPointerMove={rub && !on ? bind.onPointerMove : undefined}
      onPointerUp={rub && !on ? bind.onPointerUp : undefined}
    />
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
}: {
  testId: string
  className?: string
  style?: CSSProperties
  on?: boolean
  label: string
  children: ReactNode
  onDrop: (target: HTMLElement | null) => void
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
    if (!went) return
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
  const fhrH = h * 0.58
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
      if (now - lastUi > 200) {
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
        onMiss('The wave is not rising. Watch the trace.')
        return
      }
      onCoach('push-rise')
      return
    }
    if (fade) return
    if (!rise) {
      onMiss('Coach the push while the wave is rising first.')
      return
    }
    if (phase !== 'fade') {
      onMiss('The wave is not fading. Watch the trace.')
      return
    }
    onCoach('push-fade')
  }
  return (
    <div className="nurse-sim">
      <div className="nurse-ctg" data-testid="nurse-ctg" data-phase={phase}>
        <canvas ref={canvas} />
        <div className="nurse-ctg-bar">
          <span>
            <i>FHR</i> {bpm}
          </span>
          <span>
            <i>TOCO</i> {PHASE_WORD[phase]}
          </span>
        </div>
      </div>
      <button type="button" className="nurse-coach" data-testid="nurse-push-rise" data-on={rise || undefined} data-live={phase === 'rise' || undefined} onClick={() => coach('push-rise')}>
        Wave rising: deep breath in, hold, and push down toward your bottom
      </button>
      <button type="button" className="nurse-coach" data-testid="nurse-push-fade" data-on={fade || undefined} data-live={phase === 'fade' || undefined} onClick={() => coach('push-fade')}>
        Wave fading: pause, rest, and light pant or blow breaths
      </button>
    </div>
  )
}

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
  return (
    <div className="nurse-sim">
      <Frame src={plateSrc('birth-time')} alt="The newborn just born, with the clock for the time of birth.">
        <p className="nurse-birth-clock" data-testid="nurse-birth-clock" data-seconds={Math.floor(seconds)}>
          <i>BIRTH</i>
          <b>{clock}</b>
        </p>
        <Hot id="nurse-newborn-time" label="Mark the time of birth" on={Boolean(done['newborn-time'])} onPress={() => onAct('newborn-time')} style={{ left: '4%', top: '2%', width: '22%', height: '28%' }} />
        <Hot id="nurse-baby" label="Rub the baby dry" on={Boolean(done['newborn-dry'])} rub={() => onAct('newborn-dry')} style={{ left: '40%', top: '44%', width: '32%', height: '32%' }} />
      </Frame>
      <div className="nurse-objects">
        <button type="button" className="nurse-object" data-testid="nurse-newborn-apgar" data-on={done['newborn-apgar'] || undefined} onClick={() => onAct('newborn-apgar')}>
          <b>BBA/BOA chart</b>
          <small>Score the Apgar</small>
        </button>
        <button type="button" className="nurse-object" data-testid="nurse-newborn-cord" data-on={done['newborn-cord'] || undefined} data-ready={ready || undefined} onClick={() => (ready ? onAct('newborn-cord') : onMiss('Wait. Clamp and cut the cord only after 60 seconds.'))}>
          <b>Kidney dish</b>
          <small>{ready ? 'Clamps, scissors, forceps' : `${Math.min(60, Math.floor(seconds))} / 60 s`}</small>
        </button>
        <button type="button" className="nurse-object" data-testid="nurse-newborn-handover" data-on={done['newborn-handover'] || undefined} onClick={() => onAct('newborn-handover')}>
          <b>Baby team</b>
          <small>Resuscitation room</small>
        </button>
      </div>
    </div>
  )
}

export function DrugScene({ done, onAct }: { done: Done; onAct: Act }) {
  const palpated = Boolean(done['drug-palpate'])
  return (
    <div className="nurse-sim">
      <Frame src={plateSrc('drug-palpate')} alt="Gloved hands over the abdomen, ready to palpate.">
        <Hot id="nurse-drug-abdomen" label="Palpate the abdomen" on={palpated} rub={() => onAct('drug-palpate')} style={{ left: '18%', top: '18%', width: '64%', height: '64%' }} />
        {palpated && <p className="nurse-readout">Only one baby. No twins.</p>}
      </Frame>
      <Frame src={plateSrc('drug-thigh')} alt="A syringe at the thigh for syntometrine.">
        <Hot id="nurse-drug-thigh" label="Syntometrine IM into the thigh" on={Boolean(done['drug-give'])} onPress={() => onAct('drug-give')} style={{ left: '28%', top: '32%', width: '44%', height: '36%' }} />
      </Frame>
    </div>
  )
}

export function SeparationScene({ done, onAct }: { done: Done; onAct: Act }) {
  return (
    <Frame src={plateSrc('separation')} alt="The cord and the vulva after the birth.">
      <Hot id="nurse-sep-abdomen" label="Firm, globular uterus, risen" on={Boolean(done['sep-abdomen'])} onPress={() => onAct('sep-abdomen')} style={{ left: '8%', top: '18%', width: '30%', height: '40%' }} />
      <Hot id="nurse-sep-cord" label="Lengthening of the cord" on={Boolean(done['sep-cord'])} onPress={() => onAct('sep-cord')} style={{ left: '43%', top: '18%', width: '14%', height: '46%' }} />
      <Hot id="nurse-sep-blood" label="Sudden gush of blood" on={Boolean(done['sep-blood'])} onPress={() => onAct('sep-blood')} style={{ left: '40%', top: '66%', width: '20%', height: '10%' }} />
      <Hot id="nurse-sep-placenta" label="Placenta visible at the vulva" on={Boolean(done['sep-placenta'])} onPress={() => onAct('sep-placenta')} style={{ left: '24%', top: '76%', width: '52%', height: '16%' }} />
    </Frame>
  )
}

export function PlacentaScene({ done, onAct }: { done: Done; onAct: Act }) {
  const weighed = Boolean(done['placenta-weight'])
  return (
    <div className="nurse-sim">
      <Frame src={plateSrc('placenta')} alt="The placenta laid out for checking.">
        <Hot id="nurse-placenta-vessels" label="Vessels in the cord" on={Boolean(done['placenta-vessels'])} onPress={() => onAct('placenta-vessels')} style={{ left: '48%', top: '36%', width: '14%', height: '14%' }} />
        <Hot id="nurse-placenta-insertion" label="Cord insertion" on={Boolean(done['placenta-insertion'])} onPress={() => onAct('placenta-insertion')} style={{ left: '44%', top: '48%', width: '14%', height: '10%' }} />
        <Hot id="nurse-placenta-complete" label="Membranes and cotyledons" on={Boolean(done['placenta-complete'])} onPress={() => onAct('placenta-complete')} style={{ left: '34%', top: '56%', width: '32%', height: '14%' }} />
        <Draggable testId="nurse-placenta-weight" className="nurse-hit nurse-weigh" label="Weigh the placenta" on={weighed} style={{ left: '36%', top: '68%', width: '28%', height: '12%' }} onDrop={(target) => target?.dataset.drop === 'placenta-weight' && onAct('placenta-weight')}>
          Weigh
        </Draggable>
      </Frame>
      <div className="nurse-scale" data-testid="nurse-scale" data-drop="placenta-weight" data-placed={weighed ? 'placenta-weight' : undefined} data-grams={weighed ? 550 : 0}>
        <b>{weighed ? '550 g' : '0 g'}</b>
        <span>Scale</span>
      </div>
    </div>
  )
}

export function BloodScene({ done, onAct }: { done: Done; onAct: Act }) {
  function dropSyringe(target: HTMLElement | null) {
    const drop = target?.dataset.drop
    if (drop === 'blood-draw' || drop === 'blood-red' || drop === 'blood-purple') onAct(drop)
    else onAct('blood-syringe')
  }
  return (
    <div className="nurse-sim">
      <div className="nurse-objects">
        <Draggable testId="nurse-blood-syringe" className="nurse-object" label="10 ml syringe" on={Boolean(done['blood-syringe'])} onDrop={dropSyringe}>
          <b>10 ml syringe</b>
          <small>Drag it to the vein, then the bottles</small>
        </Draggable>
        <div className="nurse-object nurse-drop" data-testid="nurse-blood-vein" data-drop="blood-draw" data-on={done['blood-draw'] || undefined}>
          <b>Placenta vein</b>
          <small>Draw here</small>
        </div>
        <Draggable testId="nurse-blood-label" className="nurse-object" label="Label" on={Boolean(done['blood-label'])} onDrop={(target) => target?.dataset.drop === 'blood-label' && onAct('blood-label')}>
          <b>Label</b>
          <small>Mrs Lai, date, time</small>
        </Draggable>
      </div>
      <Frame src={plateSrc('tubes')} alt="Red and purple blood bottles on a tray.">
        <div className="nurse-hit nurse-drop" data-testid="nurse-blood-purple" data-drop="blood-purple" data-on={done['blood-purple'] || undefined} style={{ left: '12%', top: '30%', width: '28%', height: '58%' }}>
          Purple · G6PD
        </div>
        <div className="nurse-hit nurse-drop" data-testid="nurse-blood-red" data-drop="blood-red" data-on={done['blood-red'] || undefined} style={{ left: '40%', top: '28%', width: '28%', height: '60%' }}>
          Red · TSH
        </div>
      </Frame>
      <div className="nurse-object nurse-drop nurse-bottles" data-testid="nurse-blood-bottles" data-drop="blood-label" data-on={done['blood-label'] || undefined}>
        <b>Both bottles</b>
        <small>Drop the label here</small>
      </div>
    </div>
  )
}

export function MotherScene({ done, onAct }: { done: Done; onAct: Act }) {
  const vitals = Boolean(done['mum-vitals'])
  return (
    <div className="nurse-sim">
      <p className="nurse-kicker">On the bed</p>
      <Frame src={plateSrc('mother-care')} alt="Mrs Lai after the birth, for the final check.">
        <Hot id="nurse-mum-abdomen" label="Palpate the abdomen" on={Boolean(done['mum-abdomen'])} rub={() => onAct('mum-abdomen')} style={{ left: '14%', top: '48%', width: '30%', height: '16%' }} />
        <Hot id="nurse-mum-vitals" label="Vital signs" on={vitals} onPress={() => onAct('mum-vitals')} style={{ left: '44%', top: '46%', width: '24%', height: '16%' }} />
        <Hot id="nurse-mum-tear" label="Laceration" on={Boolean(done['mum-tear'])} onPress={() => onAct('mum-tear')} style={{ left: '28%', top: '62%', width: '16%', height: '10%' }} />
        <Hot id="nurse-mum-loss" label="Blood loss" on={Boolean(done['mum-loss'])} onPress={() => onAct('mum-loss')} style={{ left: '55%', top: '70%', width: '28%', height: '20%' }} />
        {vitals && <p className="nurse-readout">BP 112/76 mmHg · Pulse 73/min</p>}
      </Frame>
      <p className="nurse-kicker">Transfer</p>
      <Frame src={plateSrc('handover')} alt="The phone, the transfer list, and the escort.">
        <Hot id="nurse-mum-call" label="Call O&G" on={Boolean(done['mum-call'])} onPress={() => onAct('mum-call')} style={{ left: '46%', top: '12%', width: '18%', height: '22%' }} />
        <Hot id="nurse-mum-list" label="Check the transfer list" on={Boolean(done['mum-list'])} onPress={() => onAct('mum-list')} style={{ left: '34%', top: '76%', width: '26%', height: '16%' }} />
        <Hot id="nurse-mum-escort" label="Go with the escort" on={Boolean(done['mum-escort'])} onPress={() => onAct('mum-escort')} style={{ left: '70%', top: '18%', width: '26%', height: '62%' }} />
      </Frame>
    </div>
  )
}
