import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createScene } from '../../seasonal/scene.js'
import { createShakeDetector, gravityInverted, screenTilt } from '../../seasonal/motion.js'

const MAX_DT = 0.05
const FLASH_KEY = 'cam-season-flash'

function fit(canvas, ctx) {
  const dpr = window.devicePixelRatio || 1
  const view = { w: window.innerWidth, h: window.innerHeight }
  Object.assign(canvas, { width: view.w * dpr, height: view.h * dpr })
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return view
}

// The Halloween flashlight plays once per browser session (every load on the dev server, to preview it).
function isFirstHalloweenVisit() {
  if (import.meta.env.DEV) return true
  try {
    if (window.sessionStorage.getItem(FLASH_KEY)) return false
    window.sessionStorage.setItem(FLASH_KEY, '1')
    return true
  } catch {
    return false
  }
}

const SHAKE_COOLDOWN = 1000
const TILT_SMOOTHING = 0.25

// Snow globe: leaning the phone slides the settled snow and the falling flakes toward the lower side, and a
// hard shake knocks it all off. iOS only reports motion after the visitor allows it, and only from a real
// tap: a touch that ends a scroll doesn't count, so keep asking on every tap until the visitor answers.
function listenMotion(scene) {
  const needsPermission = typeof window.DeviceMotionEvent?.requestPermission === 'function'
  const shaken = createShakeDetector(SHAKE_COOLDOWN)
  let inverted = needsPermission
  let tilt = 0
  const onMotion = (e) => {
    const grav = e.accelerationIncludingGravity
    inverted = gravityInverted(grav, inverted)
    const target = screenTilt(grav, { inverted, angle: window.screen?.orientation?.angle ?? 0 })
    tilt += (target - tilt) * TILT_SMOOTHING
    scene.tilt(tilt)
    if (shaken(e.acceleration, e.timeStamp)) scene.shake(0)
  }
  const asking = new AbortController()
  const ask = () => window.DeviceMotionEvent.requestPermission().then(() => asking.abort(), () => {})
  window.addEventListener('devicemotion', onMotion)
  if (needsPermission) {
    window.addEventListener('click', ask, { signal: asking.signal })
    window.addEventListener('touchend', ask, { signal: asking.signal })
  }
  return () => {
    window.removeEventListener('devicemotion', onMotion)
    asking.abort()
  }
}

const isTyping = el => el?.closest?.('input, textarea, select, [contenteditable="true"]')

// iOS reports the old size during the rotation itself, so the canvas is measured on the next frame.
function listen(scene, canvas, ctx) {
  let pending = 0
  const refit = () => {
    cancelAnimationFrame(pending)
    pending = requestAnimationFrame(() => scene.resize(fit(canvas, ctx)))
  }
  const on = {
    resize: refit,
    orientationchange: refit,
    pointermove: e => scene.pointer(e.clientX, e.clientY),
    keydown: (e) => { if (e.key.length === 1 && !isTyping(e.target)) scene.key(e.key) },
    scroll: () => scene.activity(),
  }
  Object.entries(on).forEach(([type, fn]) => window.addEventListener(type, fn, { passive: true }))
  return () => {
    cancelAnimationFrame(pending)
    Object.entries(on).forEach(([type, fn]) => window.removeEventListener(type, fn))
  }
}

function run(canvas, ctx, season) {
  const view = fit(canvas, ctx)
  const halloween = season === 'halloween'
  const scene = createScene(season, view, {
    flashlight: halloween && isFirstHalloweenVisit(),
    // Only with a mouse: on a touch screen nothing moves a cursor, so the page would always go dark.
    idleDark: halloween && Boolean(window.matchMedia?.('(hover: hover)').matches),
  })
  let last = performance.now()
  let frame = 0
  const tick = (t) => {
    const dt = Math.min(MAX_DT, (t - last) / 1000)
    last = t
    scene.step(dt)
    ctx.clearRect(0, 0, view.w, view.h)
    scene.draw(ctx, document.documentElement.dataset.theme === 'light')
    frame = requestAnimationFrame(tick)
  }
  const unlisten = listen(scene, canvas, ctx)
  const unlistenMotion = season === 'christmas' ? listenMotion(scene) : () => {}
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    unlisten()
    unlistenMotion()
  }
}

// One fixed canvas over the page that never takes a click: the season is decoration only.
export default function SeasonCanvas({ season }) {
  const ref = useRef(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    return ctx ? run(canvas, ctx, season) : undefined
  }, [season, mounted])

  if (!mounted) return null
  return createPortal(
    <canvas
      ref={ref}
      aria-hidden="true"
      data-season={season}
      className="fixed inset-0 w-full h-full pointer-events-none z-40"
    />,
    document.body,
  )
}
