import { freshRun, rowFor, type StationRun } from '../station/play'
import { NURSE_STATIONS } from './stations'

export type NurseRun = StationRun

export const freshNurse = freshRun

/** Row keys, in station order. benchMarks pairs row i with grantMarks[i]. */
export const NURSE_MARKS = NURSE_STATIONS.map((station) => station.key)

/** Checklist lines, in station order. Same strings as the nurse option in og-delivery.json. */
export const NURSE_LINES = NURSE_STATIONS.map((station) => station.mark)

export function checkNurse(run: NurseRun) {
  return NURSE_STATIONS.map((station) => rowFor(station, run))
}
