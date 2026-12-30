// Everything a season draws on the overlay canvas: the falling particles plus each season's moments
// (snow settling on the hero, the garland, the aurora; the flashlight and the bat swarm; the confetti
// cannons). Browser-only: it reads element positions every frame.
import {
  createParticles, drawParticles, fitParticles, stepParticles,
} from './particles.js'
import {
  COL, MAX_DEPTH, createPile, depthAt, landAt, shakeOff, slidePile, sweepAt,
} from './snowpile.js'
import { KEYWORDS, createKeywordWatcher } from './keywords.js'

const TAU = Math.PI * 2
const rnd = (a, b) => a + (b - a) * Math.random()

// ---- snow settling on the hero ----

const PILE_SELECTORS = '#hero a.rounded-full, #hero summary, .hero-portrait > div, .hero-portrait figcaption'
const SNOWY = new Set(['dot', 'crystal'])
const LAND_CHANCE = 0.85

function readSurfaces(piles) {
  return [...document.querySelectorAll(PILE_SELECTORS)].map((el) => {
    const r = el.getBoundingClientRect()
    const inset = Math.min(r.height / 2, 14)
    const w = Math.max(0, r.width - inset * 2)
    if (!piles.has(el) || piles.get(el).length !== Math.max(1, Math.ceil(w / COL))) piles.set(el, createPile(w))
    return {
      el, left: r.left + inset, top: r.top, w, visible: w > 8 && r.bottom > 0 && r.top < window.innerHeight,
    }
  }).filter(s => s.visible)
}

function landFlakes(particles, dt, surfaces, piles, view) {
  return particles.map((p) => {
    if (!SNOWY.has(p.kind)) return p
    const before = p.y - p.vy * dt
    const s = surfaces.find((surface) => {
      if (p.x <= surface.left || p.x >= surface.left + surface.w) return false
      const rest = surface.top - depthAt(piles.get(surface.el), p.x - surface.left)
      return before < rest && p.y >= rest
    })
    if (!s || Math.random() > LAND_CHANCE) return p
    piles.set(s.el, landAt(piles.get(s.el), p.x - s.left, p.kind === 'crystal' ? 3 : p.r * 1.4))
    return { ...p, y: -10, x: rnd(0, view.w) }
  })
}

function sweepPiles(surfaces, piles, mouse) {
  return surfaces.flatMap((s) => {
    const near = mouse.x > s.left - 10 && mouse.x < s.left + s.w + 10
      && mouse.y > s.top - MAX_DEPTH - 14 && mouse.y < s.top + 10
    if (!near) return []
    const { pile, removed } = sweepAt(piles.get(s.el), mouse.x - s.left, 22)
    piles.set(s.el, pile)
    return Array.from({ length: Math.min(12, Math.ceil(removed / 3)) }, () => ({
      x: mouse.x + rnd(-18, 18), y: s.top - rnd(0, 6), vx: rnd(-50, 50), vy: rnd(-70, 10), r: rnd(1, 2.2),
    }))
  })
}

// The phone leaning: each pile slides toward the lower side and what spills off the edge drops as crumbs.
const WIND = 220
const SPILL_PER_CRUMB = 2.5

function slidePiles(surfaces, piles, spill, tilt, dt) {
  return surfaces.flatMap((s) => {
    const { pile, spilled } = slidePile(piles.get(s.el), tilt, dt)
    piles.set(s.el, pile)
    const owed = (spill.get(s.el) || 0) + spilled
    const count = Math.floor(owed / SPILL_PER_CRUMB)
    spill.set(s.el, owed - count * SPILL_PER_CRUMB)
    const edge = tilt > 0 ? s.left + s.w : s.left
    return Array.from({ length: Math.min(8, count) }, () => ({
      x: edge + rnd(-2, 2), y: s.top - rnd(0, 5), vx: Math.sign(tilt) * rnd(30, 90), vy: rnd(-20, 15), r: rnd(1, 2.2),
    }))
  })
}

function stepCrumbs(crumbs, dt, view, tilt = 0) {
  return crumbs
    .map(c => ({
      ...c, x: c.x + c.vx * dt, y: c.y + c.vy * dt, vx: c.vx + tilt * 380 * dt, vy: c.vy + 380 * dt,
    }))
    .filter(c => c.y < view.h + 10)
}

function drawPile(ctx, s, pile, isLight) {
  if (!pile || !pile.some(h => h > 0.3)) return
  const x = i => s.left + i * COL + COL / 2
  const y = i => s.top + 1 - pile[i]
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(s.left - 4, s.top + 1)
  ctx.lineTo(x(0), y(0))
  for (let i = 1; i < pile.length; i += 1) {
    ctx.quadraticCurveTo(x(i - 1), y(i - 1), (x(i - 1) + x(i)) / 2, (y(i - 1) + y(i)) / 2)
  }
  ctx.lineTo(x(pile.length - 1), y(pile.length - 1))
  ctx.lineTo(s.left + s.w + 4, s.top + 1)
  ctx.closePath()
  ctx.fillStyle = isLight ? '#eef4fb' : '#f1f7ff'
  ctx.shadowColor = isLight ? 'rgba(71,85,105,0.35)' : 'rgba(170,225,255,0.55)'
  ctx.shadowBlur = 5
  ctx.fill()
  if (isLight) {
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(100,116,139,0.45)'
    ctx.lineWidth = 0.8
    ctx.stroke()
  }
  ctx.restore()
}

function drawCrumbs(ctx, crumbs, isLight) {
  ctx.fillStyle = isLight ? 'rgba(100,116,139,0.8)' : 'rgba(255,255,255,0.9)'
  crumbs.forEach((c) => {
    ctx.beginPath()
    ctx.arc(c.x, c.y, c.r, 0, TAU)
    ctx.fill()
  })
}

// ---- the garland under the nav ----

const BULB_COLORS = ['#00E5A8', '#ffd94a', '#ef4444', '#60a5fa']
const BULB_SPACING = 46
const SAG = 9

function drawGarlandWire(ctx, view, top, isLight) {
  ctx.strokeStyle = isLight ? 'rgba(51,65,85,0.7)' : 'rgba(148,163,184,0.55)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x <= view.w; x += 4) {
    const y = top + 1 + SAG * Math.sin(Math.PI * ((x % BULB_SPACING) / BULB_SPACING))
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
}

// A bright pulse runs along the string every CHASE_EVERY seconds, on top of each bulb's own twinkle.
export const CHASE_SPEED = 14
export const BULB_FLOOR = 0.3
const CHASE_EVERY = 9
const LIGHT_REACH = 120

export function bulbIntensity(i, time, isNear) {
  if (isNear) return 1
  const twinkle = 0.5 + 0.5 * Math.sin(time * (1.1 + (i % 5) * 0.37) + i * 1.7)
  const head = (time % CHASE_EVERY) * CHASE_SPEED
  const chase = Math.max(0, 1 - Math.abs(i - head) / 2.5)
  return Math.min(1, BULB_FLOOR + 0.45 * twinkle + 0.75 * chase)
}

const rgba = (hex, a) => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
  return `rgba(${r},${g},${b},${a})`
}

// The pool of coloured light a bulb throws on the page below it.
function drawBulbLight(ctx, { x, y, color, level }, isLight) {
  const reach = LIGHT_REACH * (0.55 + 0.45 * level)
  const peak = (isLight ? 0.16 : 0.32) * level
  const glow = ctx.createRadialGradient(x, y, 2, x, y + reach * 0.35, reach)
  glow.addColorStop(0, rgba(color, peak))
  glow.addColorStop(0.45, rgba(color, peak * 0.35))
  glow.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = glow
  ctx.fillRect(x - reach, y - reach * 0.4, reach * 2, reach * 1.8)
}

function drawBulbGlass(ctx, { x, y, color, level }, isLight) {
  ctx.fillStyle = isLight ? '#475569' : '#64748b'
  ctx.fillRect(x - 1.5, y - 7, 3, 3)
  ctx.globalAlpha = 0.35 + 0.65 * level
  ctx.shadowColor = color
  ctx.shadowBlur = 6 + 20 * level
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, 3.2, 4.6, 0, 0, TAU)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = `rgba(255,255,255,${0.7 * level})`
  ctx.beginPath()
  ctx.arc(x - 1, y - 1.6, 1.1, 0, TAU)
  ctx.fill()
  ctx.globalAlpha = 1
}

function bulbsOf(view, top, time, mouse) {
  return Array.from({ length: Math.ceil(view.w / BULB_SPACING) }, (_, i) => {
    const x = BULB_SPACING * (i + 0.5)
    const y = top + 7 + SAG
    const isNear = Math.hypot(mouse.x - x, mouse.y - y) < 70
    return {
      x, y, color: BULB_COLORS[i % BULB_COLORS.length], level: bulbIntensity(i, time, isNear),
    }
  })
}

function drawGarland(ctx, view, time, mouse, isLight) {
  const header = document.querySelector('header')
  const top = header ? header.getBoundingClientRect().bottom : 0
  const bulbs = bulbsOf(view, top, time, mouse)
  ctx.save()
  ctx.globalCompositeOperation = isLight ? 'multiply' : 'lighter'
  bulbs.forEach(b => drawBulbLight(ctx, b, isLight))
  ctx.globalCompositeOperation = 'source-over'
  drawGarlandWire(ctx, view, top, isLight)
  bulbs.forEach(b => drawBulbGlass(ctx, b, isLight))
  ctx.restore()
}

// ---- aurora (christmas keyword) ----

export const AURORA_LEN = 7
const AURORA_BANDS = [
  { color: '0,229,168', y: 0.1, amp: 38, k: 0 },
  { color: '167,139,250', y: 0.16, amp: 30, k: 2.1 },
  { color: '45,212,191', y: 0.22, amp: 26, k: 4.2 },
]

function drawAurora(ctx, view, t, isLight) {
  const fade = Math.min(1, t / 1.2, (AURORA_LEN - t) / 1.6)
  if (fade <= 0) return
  ctx.save()
  ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter'
  AURORA_BANDS.forEach((b) => {
    const base = view.h * b.y
    const g = ctx.createLinearGradient(0, base - b.amp, 0, base + 140)
    g.addColorStop(0, `rgba(${b.color},0)`)
    g.addColorStop(0.25, `rgba(${b.color},${(isLight ? 0.16 : 0.3) * fade})`)
    g.addColorStop(1, `rgba(${b.color},0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    for (let x = 0; x <= view.w; x += 8) {
      const y = base + Math.sin(x * 0.004 + t * 0.7 + b.k) * b.amp + Math.sin(x * 0.011 + t * 1.3) * 8
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineTo(view.w, base + 140)
    ctx.lineTo(0, base + 140)
    ctx.closePath()
    ctx.fill()
  })
  ctx.restore()
}

// ---- halloween: flashlight on arrival, bat swarm on keyword ----

export const FLASH_LEN = 5
export const IDLE_AFTER = 6
const IDLE_RAMP = 4
export const WAKE_DELAY = 2.5
const WAKE_FADE = 3.5

const flashFade = t => (t === null ? 0 : Math.max(0, Math.min(1, t / 0.6, (FLASH_LEN - t) / 1.2)))

// Darkness creeping in while the visitor sits still: none for IDLE_AFTER seconds, then a slow ramp to
// full. When they move again the dark lingers WAKE_DELAY seconds (only the flashlight shows) and then
// lifts slowly. wake counts the seconds since they came back, null while nothing is lifting; once
// waking starts it runs to full light even if they go still again, and woke tells the caller to
// restart the idle clock so the dark does not fall again the moment the page is lit.
export function nextDarkness({ dark, wake }, idle, dt) {
  const target = Math.min(1, Math.max(0, (idle - IDLE_AFTER) / IDLE_RAMP))
  if (wake === null && target >= dark) return { dark: target, wake: null, woke: false }
  const waited = (wake ?? 0) + dt
  if (waited < WAKE_DELAY) return { dark, wake: waited, woke: false }
  const next = Math.max(0, dark - dt / WAKE_FADE)
  return next > 0 ? { dark: next, wake: waited, woke: false } : { dark: 0, wake: null, woke: true }
}

function drawFlashlight(ctx, view, fade, mouse) {
  const x = mouse.seen ? mouse.x : view.w * 0.5
  const y = mouse.seen ? mouse.y : view.h * 0.45
  const g = ctx.createRadialGradient(x, y, 40, x, y, 190)
  g.addColorStop(0, 'rgba(4,4,12,0)')
  g.addColorStop(1, `rgba(2,2,8,${0.94 * fade})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, view.w, view.h)
}

const batSwarm = view => Array.from({ length: 24 }, () => ({
  kind: 'bat',
  x: -30 - rnd(0, 360),
  y: view.h * rnd(0.12, 0.75),
  r: rnd(12, 19),
  vx: rnd(230, 360),
  vy: 0,
  phase: rnd(0, TAU),
}))

function stepSwarm(bats, dt, view) {
  return bats
    .map(b => ({
      ...b, x: b.x + b.vx * dt, y: b.y + Math.cos(b.phase * 3) * 30 * dt, phase: b.phase + dt,
    }))
    .filter(b => b.x < view.w + 60)
}

// ---- birthday: confetti cannons from both bottom corners ----

const CONFETTI_KINDS = ['rect', 'rect', 'disc', 'ribbon']

function cannonPiece(fromLeft, view) {
  return {
    kind: CONFETTI_KINDS[Math.floor(rnd(0, CONFETTI_KINDS.length))],
    x: fromLeft ? 0 : view.w,
    y: view.h + 5,
    r: rnd(6, 10),
    vx: (fromLeft ? 1 : -1) * rnd(140, 480),
    vy: -rnd(560, 1000),
    phase: rnd(0, TAU),
    spin: rnd(-6, 6),
    angle: rnd(0, TAU),
    flip: rnd(0, TAU),
    flipSpeed: rnd(4, 10),
    tint: Math.floor(rnd(0, 5)),
  }
}

const cannons = view => [true, false].flatMap(fromLeft => Array.from({ length: 45 }, () => cannonPiece(fromLeft, view)))

function stepConfetti(pieces, dt, view) {
  return pieces
    .map(p => ({
      ...p,
      vy: Math.min(p.vy + 900 * dt, 70),
      vx: p.vx * (1 - 1.6 * dt),
      x: p.x + (p.vx + Math.sin(p.phase * 2) * 25) * dt,
      y: p.y + p.vy * dt,
      angle: p.angle + p.spin * dt,
      flip: p.flip + p.flipSpeed * dt,
      phase: p.phase + dt,
    }))
    .filter(p => p.y < view.h + 30)
}

// ---- the scene ----

// What each season's hidden word sets off, as the part of the scene state it changes.
const SURPRISES = {
  christmas: () => ({ aurora: 0 }),
  halloween: (st, view) => ({ swarm: st.swarm.concat(batSwarm(view)) }),
  birthday: (st, view) => ({ confetti: st.confetti.concat(cannons(view)) }),
}

const tick = (t, len, dt) => (t === null || t + dt > len ? null : t + dt)

export function createScene(season, view, { flashlight = false, idleDark = false } = {}) {
  const mouse = {
    x: -999, y: -999, seen: false, active: 0,
  }
  const watch = createKeywordWatcher(KEYWORDS[season] || [])
  const piles = new Map()
  const spill = new Map()
  const st = {
    particles: createParticles(season, view),
    confetti: season === 'birthday' ? cannons(view) : [],
    swarm: [],
    crumbs: [],
    surfaces: [],
    aurora: null,
    flash: flashlight ? 0 : null,
    darkness: { dark: 0, wake: null },
    time: 0,
    tilt: 0,
  }

  return {
    resize(next) {
      const from = { ...view }
      Object.assign(view, next)
      st.particles = fitParticles(st.particles, season, from, view)
      if (from.w !== view.w) this.shake(0)
    },
    // Knocks every pile off, from where its element sits now (after a rotation the page has reflowed).
    tilt(value) { st.tilt = value },
    shake(lean) {
      const now = new Map(readSurfaces(new Map()).map(s => [s.el, s]))
      st.crumbs = st.crumbs.concat(st.surfaces.flatMap(s => shakeOff(piles.get(s.el) || [], now.get(s.el) || s, Math.random, lean)))
      piles.clear()
    },
    pointer(x, y) {
      Object.assign(mouse, {
        x, y, seen: true, active: st.time,
      })
    },
    activity() { mouse.active = st.time },
    key(char) { if (watch(char)) Object.assign(st, SURPRISES[season]?.(st, view)) },
    step(dt) {
      st.time += dt
      st.particles = stepParticles(st.particles, dt, view, st.tilt * WIND)
      if (season === 'christmas') {
        st.surfaces = readSurfaces(piles)
        st.particles = landFlakes(st.particles, dt, st.surfaces, piles, view)
        st.crumbs = st.crumbs.concat(sweepPiles(st.surfaces, piles, mouse), slidePiles(st.surfaces, piles, spill, st.tilt, dt))
      }
      st.crumbs = stepCrumbs(st.crumbs, dt, view, st.tilt)
      st.confetti = stepConfetti(st.confetti, dt, view)
      st.swarm = stepSwarm(st.swarm, dt, view)
      st.aurora = tick(st.aurora, AURORA_LEN, dt)
      st.flash = tick(st.flash, FLASH_LEN, dt)
      if (idleDark) {
        st.darkness = nextDarkness(st.darkness, st.time - mouse.active, dt)
        if (st.darkness.woke) mouse.active = st.time
      }
    },
    draw(ctx, isLight) {
      if (st.aurora !== null) drawAurora(ctx, view, st.aurora, isLight)
      drawParticles(ctx, st.particles, season, isLight)
      if (season === 'christmas') {
        st.surfaces.forEach(s => drawPile(ctx, s, piles.get(s.el), isLight))
        drawCrumbs(ctx, st.crumbs, isLight)
        drawGarland(ctx, view, st.time, mouse, isLight)
      }
      drawParticles(ctx, st.confetti, season, isLight)
      drawParticles(ctx, st.swarm, season, isLight)
      const darkness = Math.max(flashFade(st.flash), st.darkness.dark)
      if (darkness > 0) drawFlashlight(ctx, view, darkness, mouse)
    },
  }
}
