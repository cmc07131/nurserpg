/**
 * One run for the nurse bench and the midwife bench.
 * A choice station's goal is the correct item. The other items are the wrong picks, not extra tasks.
 */

export type Kind = 'tap' | 'choice' | 'order'

export type StationItem = {
  id: string
  label: string
  /** Shown when this item is done the valid way. */
  finding: string
  /** Choice stations only. Exactly one item per choice station has correct: true. */
  correct?: boolean
  /** Shown when a choice item is picked, right or wrong. */
  feedback?: string
}

export type Station = {
  key: string
  title: string
  lede: string
  kind: Kind
  items: StationItem[]
  /** Checklist line. Same string as the matching mark in content/stations/og/og-delivery.json. */
  mark: string
  label: string
  range: string
  why: string
  /** Order stations only. This item is completed by placeClamp, not by advance. */
  clampItemId?: string
}

export type StationRun = {
  /** Item ids completed the valid way. */
  done: Record<string, true>
  /** Station keys with a sticking failure. Redo restores an earlier snapshot, so this dies with the step. */
  bad: Record<string, true>
  /** Choice station key -> picked item id, including a wrong pick. */
  picked: Record<string, string>
  /** Centimetres of the midwife's first clamp. Null until she taps the cord. */
  clampCm: number | null
}

/** The cord picture. 20 user units are 1 cm. The 2.5 cm line is where a clamp may start. */
export const CLAMP_PICTURE = { w: 240, h: 120, umbilicusX: 48, cordY: 62, pxPerCm: 20, hit: 22 }

export const MIN_CLAMP_CM = 2.5

/** Tenths, rounded down, so a tap short of 2.5 cm cannot display as 2.5. Off the cord: null. */
export function cmAt(x: number, y: number): number | null {
  const p = CLAMP_PICTURE
  if (Math.abs(y - p.cordY) > p.hit || x < p.umbilicusX || x > p.w - 6) return null
  const raw = (x - p.umbilicusX) / p.pxPerCm
  return Math.floor(raw * 10 + 1e-6) / 10
}

export function freshRun(): StationRun {
  return { done: {}, bad: {}, picked: {}, clampCm: null }
}

function itemOf(station: Station, itemId: string) {
  return station.items.find((item) => item.id === itemId)
}

function nextId(station: Station, run: StationRun) {
  return station.items.find((item) => !run.done[item.id])?.id
}

export function tap(run: StationRun, station: Station, itemId: string): Partial<StationRun> | null {
  if (station.kind !== 'tap' || run.bad[station.key]) return null
  if (!itemOf(station, itemId) || run.done[itemId]) return null
  return { done: { ...run.done, [itemId]: true } }
}

export function choose(run: StationRun, station: Station, itemId: string): Partial<StationRun> | null {
  if (station.kind !== 'choice' || run.picked[station.key] || run.bad[station.key]) return null
  const item = itemOf(station, itemId)
  if (!item) return null
  const picked = { ...run.picked, [station.key]: itemId }
  if (item.correct) return { picked, done: { ...run.done, [itemId]: true } }
  return { picked, bad: { ...run.bad, [station.key]: true } }
}

export function advance(run: StationRun, station: Station, itemId: string): Partial<StationRun> | null {
  if (station.kind !== 'order' || run.bad[station.key]) return null
  if (!itemOf(station, itemId) || run.done[itemId]) return null
  const next = nextId(station, run)
  if (!next) return null
  if (itemId !== next || itemId === station.clampItemId) return { bad: { ...run.bad, [station.key]: true } }
  return { done: { ...run.done, [itemId]: true } }
}

export function placeClamp(run: StationRun, station: Station, cm: number): Partial<StationRun> | null {
  const id = station.clampItemId
  if (!id || station.kind !== 'order' || run.bad[station.key]) return null
  if (nextId(station, run) !== id) return null
  if (!(cm >= MIN_CLAMP_CM)) return { clampCm: cm, bad: { ...run.bad, [station.key]: true } }
  return { clampCm: cm, done: { ...run.done, [id]: true } }
}

function howFor(station: Station, item: StationItem) {
  if (item.id === station.clampItemId) return `Tap the cord at least 2.5 cm from the umbilicus. ${item.finding}`
  return `Tap ${item.label}. ${item.feedback ?? item.finding}`
}

export function goalsFor(station: Station, run: StationRun): { label: string; ok: boolean; failed: boolean; how: string; now?: string }[] {
  const items = station.kind === 'choice' ? station.items.filter((item) => item.correct) : station.items
  const picked = station.items.find((item) => item.id === run.picked[station.key])
  return items.map((item) => {
    const ok = Boolean(run.done[item.id])
    const failed = Boolean(run.bad[station.key]) && !ok
    let now: string | undefined
    if (ok) now = item.finding
    else if (station.kind === 'choice' && failed) now = picked?.feedback
    else if (item.id === station.clampItemId && run.clampCm !== null && !ok) now = `${run.clampCm.toFixed(1)} cm`
    return { label: item.label, ok, failed, how: howFor(station, item), now }
  })
}

export function rowFor(station: Station, run: StationRun): { key: string; label: string; value: string; range: string; ok: boolean; why: string } {
  const goals = goalsFor(station, run)
  const ok = goals.every((goal) => goal.ok)
  const bad = Boolean(run.bad[station.key])
  const picked = station.items.find((item) => item.id === run.picked[station.key])
  const clampShort = Boolean(station.clampItemId && run.clampCm !== null && !run.done[station.clampItemId])
  let value = 'Not done'
  if (bad && station.kind === 'choice' && picked) value = picked.label
  else if (bad && clampShort && run.clampCm !== null) value = `${run.clampCm.toFixed(1)} cm`
  else if (bad) value = 'out of order'
  else {
    const done = station.items.filter((item) => run.done[item.id]).map((item) => item.label)
    if (done.length) value = done.join('; ')
  }
  return { key: station.key, label: station.label, value, range: station.range, ok, why: station.why }
}
