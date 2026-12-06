import type { Station, StationRun } from './play'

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
