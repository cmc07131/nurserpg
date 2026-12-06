import { goal, type Goal } from '../bench/goals'
import { goalsFor, type StationRun } from '../station/play'
import { NURSE_STATIONS } from './stations'

export const NURSE_TITLES = NURSE_STATIONS.map((station) => station.title)

export function nurseGoals(step: number, run: StationRun): Goal[] {
  const station = NURSE_STATIONS[step]
  if (!station) return []
  return goalsFor(station, run).map((item) => goal(item.label, item.ok, item.how, item.failed, item.now))
}
