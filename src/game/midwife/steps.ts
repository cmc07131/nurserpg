import { goal, type Goal } from '../bench/goals'
import { goalsFor, type StationRun } from '../station/play'
import { MIDWIFE_STATIONS } from './stations'

export const MIDWIFE_TITLES = MIDWIFE_STATIONS.map((station) => station.title)

export function midwifeGoals(step: number, run: StationRun): Goal[] {
  const station = MIDWIFE_STATIONS[step]
  if (!station) return []
  return goalsFor(station, run).map((item) => goal(item.label, item.ok, item.how, item.failed, item.now))
}
