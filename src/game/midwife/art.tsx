import { useRef } from 'react'
import { toLocal } from '../bench/kit'
import { Plate } from '../nurse/art'
import { CLAMP_PICTURE, MIN_CLAMP_CM, cmAt } from '../station/play'

function IvoryClamp({ x, y, bad = false }: { x: number; y: number; bad?: boolean }) {
  const fill = bad ? '#9a1020' : '#f3efe4'
  const edge = bad ? '#6a0c16' : '#c4b89a'
  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x - 7} y={y - 16} width={14} height={32} rx={3} fill={fill} stroke={edge} strokeWidth={1.5} />
      <rect x={x - 5} y={y - 6} width={10} height={3} fill={edge} />
      <rect x={x - 5} y={y + 3} width={10} height={3} fill={edge} />
    </g>
  )
}

/** The cord picture. A tap is centimetres from the umbilicus. The second clamp is a button, not a second mark on this picture. */
export function ClampPicture({ cm, onPick }: { cm: number | null; onPick: (cm: number) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const p = CLAMP_PICTURE
  const close = cm !== null && cm < MIN_CLAMP_CM
  return (
    <Plate
      src="/nurse/plates/clamp.jpg"
      alt="The umbilical cord, with a centimetre ruler from the umbilicus."
      viewBox={`0 0 ${p.w} ${p.h}`}
      testId="midwife-clamp-picture"
      svgRef={svg}
      onPointerDown={(e) => {
        const pt = toLocal(svg.current, e)
        if (!pt) return
        const at = cmAt(pt.x, pt.y)
        if (at === null) return
        onPick(at)
      }}
    >
      {cm !== null && <IvoryClamp x={p.umbilicusX + cm * p.pxPerCm} y={p.cordY} bad={close} />}
    </Plate>
  )
}
