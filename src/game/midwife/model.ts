import { freshRun, rowFor, type StationRun } from '../station/play'
import { MIDWIFE_STATIONS } from './stations'

export type MidwifeRun = StationRun

export const freshMidwife = freshRun

export const MIDWIFE_MARKS = MIDWIFE_STATIONS.map((station) => station.key)

export const MIDWIFE_LINES = MIDWIFE_STATIONS.map((station) => station.mark)

export function checkMidwife(run: MidwifeRun) {
  return MIDWIFE_STATIONS.map((station) => rowFor(station, run))
}
