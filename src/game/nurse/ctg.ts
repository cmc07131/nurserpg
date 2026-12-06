/**
 * The contraction the nurse coaches against, and the newborn clock.
 * One wave is rise, then fade, then a short rest. t = 0 is the start of a rise.
 */

export const WAVE_MS = 8000

/** Simulated seconds of life for each real second. 60 seconds of delayed cord clamping is a few seconds of play. */
export const BIRTH_CLOCK_RATE = 10

export type WavePhase = 'rise' | 'fade' | 'rest'

/** 0 at the start of the rise, 1 at the next rise. Negative times stay on the same wave. */
export function wavePos(ms: number) {
  return (((ms % WAVE_MS) + WAVE_MS) % WAVE_MS) / WAVE_MS
}

export function wavePhase(ms: number): WavePhase {
  const p = wavePos(ms)
  if (p < 0.4) return 'rise'
  if (p < 0.8) return 'fade'
  return 'rest'
}

/** Contraction strength, 0 to 1. It climbs through the rise, falls through the fade, and is flat at rest. */
export function toco(ms: number) {
  const p = wavePos(ms)
  if (p < 0.4) return Math.sin((p / 0.4) * (Math.PI / 2))
  if (p < 0.8) return Math.cos(((p - 0.4) / 0.4) * (Math.PI / 2))
  return 0
}

/** Category-1 rate, a little swing around 140. */
export function fhrAt(ms: number) {
  return 140 + Math.sin(ms / 800) * 6
}
