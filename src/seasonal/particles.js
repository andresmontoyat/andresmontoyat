// The particles each season drops over the page: few and slow, so the page stays the subject, but each one
// drawn well enough to read at a glance (a crystal, a maple leaf, a bat, a piece of confetti).
// create and step are pure so the motion is testable without a canvas; drawing is browser-only.
export const MAX_PARTICLES = 60
export const MIN_PARTICLES = 20
const AREA_PER_PARTICLE = 30000
const TAU = Math.PI * 2

// kinds: [kind, share, radius range, fall speed range, sideways speed range]
const MIXES = {
  christmas: [
    ['dot', 0.7, [1, 3], [16, 36], [0, 0]],
    ['crystal', 0.3, [5, 9], [22, 40], [0, 0]],
  ],
  halloween: [
    ['leaf', 0.92, [8, 13], [22, 42], [0, 0]],
    ['bat', 0.08, [15, 21], [0, 0], [55, 90]],
  ],
  birthday: [
    ['rect', 0.5, [7, 11], [34, 60], [0, 0]],
    ['disc', 0.25, [4, 6], [34, 60], [0, 0]],
    ['ribbon', 0.25, [8, 12], [30, 52], [0, 0]],
  ],
}

const between = ([lo, hi], rand) => lo + (hi - lo) * rand()

function makeParticle([kind, , r, vy, vx], { w, h }, rand) {
  const isBat = kind === 'bat'
  return {
    kind,
    x: rand() * w,
    y: isBat ? h * (0.1 + rand() * 0.45) : rand() * h,
    r: between(r, rand),
    vy: between(vy, rand),
    vx: between(vx, rand) * (rand() < 0.5 ? -1 : 1),
    sway: isBat ? 0 : 8 + 20 * rand(),
    phase: rand() * TAU,
    spin: (rand() - 0.5) * 2.4,
    angle: rand() * TAU,
    flip: rand() * TAU,
    flipSpeed: 1.5 + rand() * 3,
    tint: Math.floor(rand() * 5),
  }
}

export function createParticles(season, view, rand = Math.random) {
  const mix = MIXES[season] || MIXES.christmas
  const wanted = Math.round((view.w * view.h) / AREA_PER_PARTICLE)
  const count = Math.min(MAX_PARTICLES, Math.max(MIN_PARTICLES, wanted))
  return mix.flatMap((entry) => Array.from(
    { length: Math.max(1, Math.round(count * entry[1])) },
    () => makeParticle(entry, view, rand),
  ))
}

// When the screen changes width (a phone turned sideways) the flakes stretch to the new width and the count
// follows the new area; a height-only change (a phone's toolbar sliding away) leaves them be.
export function fitParticles(particles, season, from, to, rand = Math.random) {
  if (from.w === to.w) return particles
  const scaled = particles.map(p => ({ ...p, x: p.x * (to.w / from.w) }))
  const fresh = createParticles(season, to, rand)
  return fresh.length > scaled.length ? scaled.concat(fresh.slice(scaled.length)) : scaled.slice(0, fresh.length)
}

const wrap = (x, w) => ((x % w) + w) % w

function stepOne(p, dt, { w, h }, wind) {
  const phase = p.phase + dt
  const bob = p.kind === 'bat' ? Math.cos(phase * 3) * 14 : 0
  const y = p.y + (p.vy + bob) * dt
  const x = wrap(p.x + (p.vx + wind + Math.sin(phase) * p.sway) * dt, w)
  const moved = {
    ...p, x, phase, angle: p.angle + p.spin * dt, flip: p.flip + p.flipSpeed * dt,
  }
  return y > h + p.r * 2 ? { ...moved, y: -p.r * 2 } : { ...moved, y }
}

// wind is a sideways push in px/s, from the phone leaning.
export function stepParticles(particles, dt, view, wind = 0) {
  return particles.map(p => stepOne(p, dt, view, wind))
}

// ---- drawing (browser only) ----

const LEAF_COLORS = ['#ea580c', '#c2410c', '#d97706', '#b45309', '#9a3412']
const CONFETTI_COLORS = ['#00E5A8', '#ffd94a', '#f472b6', '#60a5fa', '#a78bfa']

// A five-lobed maple leaf, right half, in unit coordinates (tip at y = -1, stem base at y = 0.42).
const MAPLE_RIGHT = [
  [0, -1], [0.14, -0.66], [0.36, -0.8], [0.3, -0.44], [0.74, -0.56], [0.6, -0.3], [0.98, -0.12],
  [0.56, 0.06], [0.64, 0.3], [0.24, 0.2], [0.1, 0.48], [0, 0.42],
]
const MAPLE = [...MAPLE_RIGHT, ...MAPLE_RIGHT.slice(1, -1).reverse().map(([x, y]) => [-x, y])]
const VEIN_TIPS = [[0, -0.9], [0.68, -0.5], [0.9, -0.12], [-0.68, -0.5], [-0.9, -0.12]]

const sprites = new Map()

function sprite(key, size, paint) {
  if (sprites.has(key)) return sprites.get(key)
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  if (g) paint(g, size)
  sprites.set(key, c)
  return c
}

const BRANCHES = [[0.42, 0.24], [0.7, 0.17]]

function paintCrystal(ctx, size, isLight) {
  const arm = size * 0.4
  ctx.translate(size / 2, size / 2)
  ctx.strokeStyle = isLight ? '#5b8fc9' : '#f0fbff'
  ctx.shadowColor = isLight ? 'rgba(91,143,201,0.5)' : 'rgba(170,225,255,0.95)'
  ctx.shadowBlur = size * 0.12
  ctx.lineWidth = Math.max(1, size / 22)
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(TAU / 6)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(arm, 0)
    BRANCHES.forEach(([at, len]) => {
      ctx.moveTo(arm * at, 0)
      ctx.lineTo(arm * (at + len), -arm * len)
      ctx.moveTo(arm * at, 0)
      ctx.lineTo(arm * (at + len), arm * len)
    })
    ctx.stroke()
  }
}

function paintLeaf(ctx, size, color) {
  const s = size * 0.46
  ctx.translate(size / 2, size / 2)
  ctx.fillStyle = color
  ctx.beginPath()
  MAPLE.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)))
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(60,20,5,0.45)'
  ctx.lineWidth = Math.max(0.8, size / 40)
  ctx.beginPath()
  VEIN_TIPS.forEach(([x, y]) => { ctx.moveTo(0, 0.3 * s); ctx.lineTo(x * s, y * s) })
  ctx.moveTo(0, 0.3 * s)
  ctx.lineTo(0, 0.95 * s)
  ctx.stroke()
}

function drawDot(ctx, p, isLight) {
  const rgb = isLight ? '91,143,201' : '255,255,255'
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.6)
  g.addColorStop(0, `rgba(${rgb},${isLight ? 0.55 : 0.85})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(p.x, p.y, p.r * 1.6, 0, TAU)
  ctx.fill()
}

function drawSprite(ctx, p, img, scaleX = 1) {
  const size = img.width
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.angle)
  ctx.scale(scaleX, 1)
  ctx.drawImage(img, -size / 2, -size / 2)
  ctx.restore()
}

function drawCrystal(ctx, p, isLight) {
  const size = Math.round(p.r * 4)
  drawSprite(ctx, p, sprite(`crystal-${size}-${isLight}`, size, (g, s) => paintCrystal(g, s, isLight)))
}

// Tumbling: the leaf turns edge-on and back, its far side a little darker.
function drawLeaf(ctx, p) {
  const size = Math.round(p.r * 2.4)
  const color = LEAF_COLORS[p.tint % LEAF_COLORS.length]
  const turn = Math.cos(p.flip)
  ctx.globalAlpha = 0.65 + 0.35 * Math.abs(turn)
  drawSprite(ctx, p, sprite(`leaf-${size}-${color}`, size, (g, s) => paintLeaf(g, s, color)), turn)
  ctx.globalAlpha = 1
}

function batWing(ctx, side, s, lift) {
  ctx.moveTo(side * s * 0.18, 0)
  ctx.quadraticCurveTo(side * s * 0.6, -s * 0.55 * lift, side * s, -s * 0.2 * lift)
  ctx.quadraticCurveTo(side * s * 0.82, s * 0.1, side * s * 0.66, s * 0.08)
  ctx.quadraticCurveTo(side * s * 0.52, s * 0.28, side * s * 0.4, s * 0.12)
  ctx.quadraticCurveTo(side * s * 0.3, s * 0.3, side * s * 0.16, s * 0.16)
}

function drawBat(ctx, p, isLight) {
  const s = p.r * 1.6
  const lift = 0.35 + 0.65 * Math.abs(Math.sin(p.phase * 9))
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(p.vx < 0 ? -1 : 1, 1)
  ctx.fillStyle = isLight ? '#1f2937' : '#2b1d40'
  ctx.strokeStyle = isLight ? 'transparent' : 'rgba(251,146,60,0.55)'
  ctx.lineWidth = 1
  ctx.beginPath()
  batWing(ctx, 1, s, lift)
  batWing(ctx, -1, s, lift)
  ctx.ellipse(0, s * 0.05, s * 0.16, s * 0.24, 0, 0, TAU)
  ctx.moveTo(-s * 0.12, -s * 0.12)
  ctx.lineTo(-s * 0.1, -s * 0.34)
  ctx.lineTo(-s * 0.02, -s * 0.18)
  ctx.lineTo(s * 0.02, -s * 0.18)
  ctx.lineTo(s * 0.1, -s * 0.34)
  ctx.lineTo(s * 0.12, -s * 0.12)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#fb923c'
  ctx.fillRect(-s * 0.08, -s * 0.08, s * 0.05, s * 0.05)
  ctx.fillRect(s * 0.03, -s * 0.08, s * 0.05, s * 0.05)
  ctx.restore()
}

// Confetti flips in 3D: squashed by cos(flip), and its back face is shaded darker.
function drawConfetti(ctx, p) {
  const turn = Math.cos(p.flip)
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.angle)
  ctx.scale(1, turn)
  ctx.fillStyle = CONFETTI_COLORS[p.tint % CONFETTI_COLORS.length]
  ctx.strokeStyle = ctx.fillStyle
  if (p.kind === 'disc') {
    ctx.beginPath()
    ctx.arc(0, 0, p.r, 0, TAU)
    ctx.fill()
  } else if (p.kind === 'ribbon') {
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i <= 12; i += 1) {
      const x = (i / 12 - 0.5) * p.r * 3
      const y = Math.sin(i / 2 + p.phase * 4) * p.r * 0.45
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
    }
    ctx.stroke()
  } else {
    ctx.fillRect(-p.r * 0.6, -p.r * 0.35, p.r * 1.2, p.r * 0.7)
  }
  if (turn < 0) {
    ctx.globalAlpha = 0.3
    ctx.fillStyle = '#000'
    if (p.kind === 'rect') ctx.fillRect(-p.r * 0.6, -p.r * 0.35, p.r * 1.2, p.r * 0.7)
  }
  ctx.restore()
}

const DRAW = {
  dot: drawDot,
  crystal: drawCrystal,
  leaf: drawLeaf,
  bat: drawBat,
  rect: drawConfetti,
  disc: drawConfetti,
  ribbon: drawConfetti,
}

export function drawParticles(ctx, particles, season, isLight = false) {
  particles.forEach((p) => (DRAW[p.kind] || drawDot)(ctx, p, isLight))
}
