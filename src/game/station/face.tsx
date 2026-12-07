import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Station, StationRun } from './play'

function shuffled(ids: string[]) {
  const next = [...ids]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = next[i]
    next[i] = next[j]
    next[j] = swap
  }
  if (next.length > 1 && next.every((id, index) => id === ids[index])) {
    const swap = next[0]
    next[0] = next[1]
    next[1] = swap
  }
  return next
}

function under(x: number, y: number): number | 'bank' | null {
  const el = document.elementFromPoint(x, y)
  const slot = el?.closest<HTMLElement>('[data-slot]')
  if (slot?.dataset.slot) return Number(slot.dataset.slot)
  if (el?.closest('[data-bank]')) return 'bank'
  return null
}

/** Chip buttons for a station. Order stations mark the next item. The clamp item is not a button. */
export function StationButtons({
  station,
  run,
  testId,
  onPress,
}: {
  station: Station
  run: StationRun
  testId: (id: string) => string
  onPress: (id: string) => void
}) {
  const pending = station.items.find((item) => !run.done[item.id])
  const next = station.kind === 'order' && !run.bad[station.key] && pending && pending.id !== station.clampItemId ? pending.id : undefined
  const items = station.items.filter((item) => item.id !== station.clampItemId)
  return (
    <ul className="nurse-ask-qs">
      {items.map((item) => {
        const done = Boolean(run.done[item.id])
        return (
          <li key={item.id}>
            <button
              type="button"
              className="nurse-ask-q"
              data-testid={testId(item.id)}
              data-on={done || undefined}
              data-next={item.id === next ? '' : undefined}
              aria-pressed={done}
              onClick={() => onPress(item.id)}
            >
              {item.label}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Numbered places and a shuffled pile. Supports both pointer drag-and-drop and click-to-place. */
export function DragSteps({
  station,
  run,
  testId,
  onArrange,
}: {
  station: Station
  run: StationRun
  testId: (id: string) => string
  onArrange: (placed: (string | null)[]) => void
}) {
  const placed = run.slots[station.key] ?? station.items.map(() => null)
  const [bankOrder] = useState(() => shuffled(station.items.map((item) => item.id)))
  const [selected, setSelected] = useState<string | null>(null)
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number; dx: number; dy: number; w: number; over: number | 'bank' | null } | null>(null)
  const placedRef = useRef(placed)
  const arrangeRef = useRef(onArrange)
  placedRef.current = placed
  arrangeRef.current = onArrange
  const used = new Set(placed.filter((id): id is string => id !== null))

  function placeInto(id: string, slotIndex: number | 'bank') {
    const current = placedRef.current.slice()
    const from = current.indexOf(id)
    if (from >= 0) current[from] = null
    if (typeof slotIndex === 'number') {
      const occupant = current[slotIndex]
      current[slotIndex] = id
      if (occupant && from >= 0) current[from] = occupant
    }
    setSelected(null)
    arrangeRef.current(current)
  }

  function begin(event: ReactPointerEvent<HTMLDivElement>, id: string) {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    const pointerId = event.pointerId
    const originX = event.clientX
    const originY = event.clientY
    const dx = event.clientX - rect.left
    const dy = event.clientY - rect.top
    setGhost({ id, x: event.clientX, y: event.clientY, dx, dy, w: rect.width, over: null })
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      setGhost((current) => (current && current.id === id ? { ...current, x: ev.clientX, y: ev.clientY, over: under(ev.clientX, ev.clientY) } : current))
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setGhost(null)
      if (Math.hypot(ev.clientX - originX, ev.clientY - originY) <= 4) {
        setSelected((cur) => (cur === id ? null : id))
        return
      }
      const target = under(ev.clientX, ev.clientY)
      const current = placedRef.current.slice()
      const from = current.indexOf(id)
      if (from >= 0) current[from] = null
      if (typeof target === 'number') {
        const index = target - 1
        const occupant = current[index]
        current[index] = id
        if (occupant && from >= 0) current[from] = occupant
      } else if (target !== 'bank' && from >= 0) current[from] = id
      setSelected(null)
      arrangeRef.current(current)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function chip(id: string) {
    const item = station.items.find((row) => row.id === id)
    if (!item) return null
    return (
      <div
        className="nurse-ask-q nurse-drag-card"
        data-testid={testId(id)}
        data-dragging={ghost?.id === id || undefined}
        data-selected={selected === id || undefined}
        role="button"
        aria-roledescription="draggable step"
        onPointerDown={(event) => begin(event, id)}
      >
        {item.label}
      </div>
    )
  }

  const ghostItem = station.items.find((item) => item.id === ghost?.id)
  return (
    <div className="nurse-drag" data-testid={testId(`${station.key}-board`)}>
      <ol className="nurse-drag-slots">
        {station.items.map((item, index) => {
          const id = placed[index]
          const isOk = id === item.id
          return (
            <li
              key={item.id}
              className="nurse-drag-slot"
              data-testid={`${testId(station.key)}-slot-${index + 1}`}
              data-slot={index + 1}
              data-placed={id ?? ''}
              data-ok={isOk || undefined}
              data-over={ghost?.over === index + 1 || undefined}
              onClick={() => {
                if (selected) placeInto(selected, index)
              }}
            >
              <b>{isOk ? `✓ ${index + 1}` : `Step ${index + 1}`}</b>
              {id ? chip(id) : <span className="nurse-drag-empty">{selected ? 'Tap here to place selected step' : 'Drop or tap a step here'}</span>}
            </li>
          )
        })}
      </ol>
      <ul
        className="nurse-drag-bank"
        data-bank=""
        onClick={() => {
          if (selected && used.has(selected)) placeInto(selected, 'bank')
        }}
      >
        {bankOrder.filter((id) => !used.has(id)).map((id) => (
          <li key={id}>{chip(id)}</li>
        ))}
      </ul>
      {ghost && ghostItem && (
        <div className="nurse-ask-q nurse-drag-card nurse-drag-ghost" style={{ left: ghost.x - ghost.dx, top: ghost.y - ghost.dy, width: ghost.w }}>
          {ghostItem.label}
        </div>
      )}
    </div>
  )
}
