import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { askTurn, jumpPress, touchSteer } from '../player/input'
import { touchDevice } from '../player/touch'
import { laneLimit } from '../world/streetGen'
import { useArcade } from './arcadeStore'
import { useHud } from './hudStore'
import { laneNow, sim } from './sim'

// The ride on a touch screen: a slider along the bottom, where a thumb stays. Its two ends are the
// curbs, as far as the kid rides toward each, at one scale on every street (pxPerM), so an alley's
// slider is shorter than a main street's. Where the knob is, the kid rides: the thumb puts the knob
// there, and the knob stays when the thumb lifts, so the kid holds that line until the thumb moves
// it again (a corner or a wipeout can push them off it; they ride back). Until the first touch the
// knob only shows where the kid is. Held in the slider's outer tenth or past its end, the thumb
// asks for the side street that way at the next intersection, as a held key does. Speed takes care
// of itself (the sim's automatic speed), so the thumb only steers. Lifting the thumb and landing it
// again within GRACE is a tap, an ollie; two quick taps are a kickflip (as Space). A tap's landing
// doesn't move the knob until the thumb stays or moves (SETTLE). A second finger's tap while the
// first holds is an ollie too. The slider sits under the HUD, whose buttons stay on top, and lets
// go of the thumb while a card covers the ride.

const GRACE = 600 // ms a landing after a lift counts as a tap
const SETTLE = 150 // ms a tap's landing waits before it moves the knob
const SETTLE_PX = 12 // or how far it moves
const GAIN = 1.6 // steer per meter off the knob's line
const END = 0.9 // a thumb held past this fraction of the half slider asks for the side street
const WIDEST = laneLimit(8) // a main street's (widthForSeed tops out at 8 m): the slider at its longest
const FILL = 0.86 // of the screen's width, the slider at its longest
const MAX_PX = 440 // and no longer than this, on a tablet

/** The slider's state, outside React: read every frame by sliderTick. */
const slide = {
  want: null as number | null, // the knob, meters right of the street's middle; null before the first touch
  thumb: null as { id: number; at: number; x: number; y: number; settled: boolean } | null,
  liftedAt: -Infinity,
  center: 0, // the slider's middle on the screen, CSS px
  resets: sim.resets,
  el: null as HTMLDivElement | null,
  shown: { x: NaN, half: NaN },
}

const pxPerM = () => Math.min(window.innerWidth * FILL, MAX_PX) / (2 * WIDEST)
const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v))

function read(x: number) {
  slide.want = (x - slide.center) / pxPerM()
}

/** Writes the knob's place and the slider's length, in CSS px, when they change. */
function show(at: number, lim: number) {
  const el = slide.el
  if (!el) return
  const s = pxPerM()
  const x = Math.round(clamp(at, lim) * s * 2) / 2
  const half = Math.round(lim * s)
  if (x !== slide.shown.x) el.style.setProperty('--x', `${x}px`)
  if (half !== slide.shown.half) el.style.setProperty('--half', `${half}px`)
  slide.shown = { x, half }
}

/**
 * Each frame before the sim steps (GameCanvas): steers the kid toward the knob's line, held or not,
 * asks for the side street while a thumb holds an end, and moves the knob.
 */
export function sliderTick() {
  if (!touchDevice) return
  if (sim.resets !== slide.resets) {
    // the kid was put back on a line of the game's choosing (a time trial's start or respawn)
    slide.resets = sim.resets
    slide.want = null
  }
  const lim = laneNow()
  if (slide.want !== null) {
    touchSteer((clamp(slide.want, lim) - sim.lat) * GAIN, false)
    if (slide.thumb && Math.abs(slide.want) >= END * lim) askTurn(Math.sign(slide.want))
  }
  show(slide.want ?? sim.lat, lim)
}

export function TouchControls() {
  const started = useHud((s) => s.started)
  const covered = useArcade((s) => s.menu !== null || s.pending !== null || s.result !== null)
  const [held, setHeld] = useState(false)
  const area = useRef<HTMLDivElement>(null)

  // a card over the ride lets go of the thumb; the knob stays where it was
  useEffect(() => {
    if (covered) {
      slide.thumb = null
      setHeld(false)
    }
  }, [covered])

  // the slider's touches are the game's: no magnifier on a resting thumb, no scroll, no zoom.
  // Pointer events still come; only the browser's own handling of the touch is stopped (React's
  // touch handlers are passive, so these listeners are native)
  useEffect(() => {
    const el = area.current
    if (!el) return
    slide.el = el
    slide.shown = { x: NaN, half: NaN }
    const stop = (e: TouchEvent) => e.preventDefault()
    el.addEventListener('touchstart', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => {
      slide.el = null
      el.removeEventListener('touchstart', stop)
      el.removeEventListener('touchmove', stop)
    }
  }, [started])

  // mounted for the whole ride, hidden under a card: a thumb still down when a card opens stays
  // the slider's touch, so iOS doesn't take it for a long press on the card
  if (!touchDevice || !started) return null

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (covered) return
    const now = performance.now()
    if (slide.thumb) {
      jumpPress() // a second finger's tap while the thumb holds
      return
    }
    const r = area.current!.getBoundingClientRect()
    slide.center = r.left + r.width / 2
    e.currentTarget.setPointerCapture(e.pointerId)
    const tap = now - slide.liftedAt < GRACE
    if (tap) jumpPress()
    slide.thumb = { id: e.pointerId, at: now, x: e.clientX, y: e.clientY, settled: !tap }
    if (!tap) read(e.clientX)
    setHeld(true)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const t = slide.thumb
    if (covered || !t || e.pointerId !== t.id) return
    if (!t.settled && (performance.now() - t.at > SETTLE || Math.hypot(e.clientX - t.x, e.clientY - t.y) > SETTLE_PX)) t.settled = true
    if (t.settled) read(e.clientX)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== slide.thumb?.id) return
    slide.thumb = null
    slide.liftedAt = performance.now()
    setHeld(false)
  }

  return (
    <div className={covered ? 'slider slider--covered' : 'slider'} ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
      <span className="slider__track" aria-hidden="true" />
      <span className={held ? 'slider__knob slider__knob--held' : 'slider__knob'} aria-hidden="true" />
      {held ? null : <span className="slider__hint">slide to steer · tap to ollie</span>}
    </div>
  )
}
