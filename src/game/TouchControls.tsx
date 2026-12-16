import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { askTurn, jumpPress, touchSteer } from '../player/input'
import { touchDevice } from '../player/touch'
import { useArcade } from './arcadeStore'
import { useHud } from './hudStore'
import { laneNow, sim } from './sim'

// The ride on a touch screen: a slider along the bottom, where a thumb stays, as wide as the street.
// The chase camera follows only part of the kid's line there (GameCanvas.tsx), so the kid rides
// across the screen, and each frame it says where the lane lies across the screen at the kid's
// depth (sliderView): the slider's ends are the curbs, as far as the kid rides toward each (under
// the curb itself while the kid rides beside it), and its knob sits under the kid's line. Where the knob is, the kid rides: the thumb puts the knob there,
// and the knob stays when the thumb lifts, so the kid holds that line until the thumb moves it
// again (a corner or a wipeout can push them off it; they ride back). Until the first touch the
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
const PAD = 32 // px the slider's box reaches past each end, for a thumb
export const SLIDER_SAMPLES = 9 // points across the lane in sliderView

/** The slider's state, outside React: read every frame by sliderTick. */
const slide = {
  want: null as number | null, // the knob, meters right of the street's middle; null before the first touch
  thumb: null as { id: number; at: number; x: number; y: number; settled: boolean } | null,
  liftedAt: -Infinity,
  resets: sim.resets,
  el: null as HTMLDivElement | null,
  shown: { left: NaN, len: NaN, x: NaN },
}

/** The lane across the screen, from the camera: x (CSS px) of SLIDER_SAMPLES lines evenly from -lim to lim meters. */
const view = { lim: 1, xs: new Float32Array(SLIDER_SAMPLES), ok: false }

/** Each frame, from the camera (GameCanvas.tsx): where the lane lies across the screen at the kid's depth. */
export function sliderView(lim: number, xs: Float32Array) {
  view.lim = lim
  view.xs.set(xs)
  view.ok = true
}

const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v))
const N = SLIDER_SAMPLES

/** Where a line (meters right of the street's middle) shows across the screen. */
function toScreen(m: number) {
  const { lim, xs } = view
  const f = ((m + lim) / (2 * lim)) * (N - 1)
  const i = Math.max(0, Math.min(N - 2, Math.floor(f)))
  return xs[i] + (xs[i + 1] - xs[i]) * (f - i)
}

/** The line under a spot on the screen, past the slider's ends too. */
function toLine(x: number) {
  const { lim, xs } = view
  let i = 0
  while (i < N - 2 && x > xs[i + 1]) i++
  const f = i + (x - xs[i]) / (xs[i + 1] - xs[i] || 1)
  return -lim + (2 * lim * f) / (N - 1)
}

function read(x: number) {
  if (view.ok) slide.want = toLine(x)
}

const half = (v: number) => Math.round(v * 2) / 2

/** Writes the slider's place and length and the knob's place, in CSS px, when they change. */
function show(at: number) {
  const el = slide.el
  if (!el || !view.ok) return
  const left = half(view.xs[0] - PAD)
  const len = half(view.xs[N - 1] - view.xs[0])
  const x = half(toScreen(clamp(at, view.lim)) - left)
  const shown = slide.shown
  if (left !== shown.left) el.style.setProperty('--left', `${left}px`)
  if (len !== shown.len) el.style.setProperty('--len', `${len}px`)
  if (x !== shown.x) el.style.setProperty('--x', `${x}px`)
  slide.shown = { left, len, x }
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
  show(slide.want ?? sim.lat)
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
    slide.shown = { left: NaN, len: NaN, x: NaN }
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
