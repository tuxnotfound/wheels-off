import { h } from '../world/streetGen'
import type { Obstacle } from '../world/streetGen'

// The arcade's ramp: a run starts on quieter streets and fills up to the town's full set of
// obstacles over its first minute. Most runs used to end inside half a minute, against the full
// set from the first block. A block takes the run's level when it is laid out, over the horizon,
// and keeps it while in view, so nothing appears in front of the rider, not even after a
// wipeout, when the next run starts. Past its level a block leaves obstacles out, each by a draw
// of its own, so a higher level only adds to a lower one. The time trial's course keeps every
// obstacle (its ghosts raced them all), and free roam has none (mode.ts).

const START = 0.4 // the share of a block's obstacles a run starts with
const FULL_AT = 1000 // metres into a run where every obstacle stands: about a minute at top speed

let runFrom = 0 // sim.distance where the run started
const levels = new Map<string, number>() // `seed:k` -> the share of its obstacles that block keeps

/** A new run starts here: on taking over in arcade, and at each wipeout. */
export function newRun(distance: number) {
  runFrom = distance
}

/** The share a block keeps: the run's level when the block is first asked for, kept after. */
function levelFor(key: string, distance: number): number {
  let level = levels.get(key)
  if (level === undefined) {
    level = Math.min(1, START + ((1 - START) * Math.max(0, distance - runFrom)) / FULL_AT)
    levels.set(key, level)
    // forget the oldest blocks, long behind the rider (a Map keeps the order they came in)
    if (levels.size > 600) for (const old of levels.keys()) if (levels.delete(old) && levels.size <= 300) break
  }
  return level
}

/** The arcade's share of a block's obstacles, at the level the block was laid out with. */
export function rampObstacles(obstacles: Obstacle[], seed: number, k: number, distance: number): Obstacle[] {
  const level = levelFor(`${seed}:${k}`, distance)
  return level >= 1 ? obstacles : obstacles.filter((_, i) => h(seed, k, 440 + i) < level)
}

if (import.meta.env.DEV) Object.assign(window, { __ramp: { levels, runFrom: () => runFrom } })
