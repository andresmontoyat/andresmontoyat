// Snow settling on top of an element: a row of column heights in px, one column every COL px.
export const COL = 4
export const MAX_DEPTH = 9
const SPREAD = [1, 0.5, 0.2]

export function createPile(width) {
  return Array(Math.max(1, Math.ceil(width / COL))).fill(0)
}

export function depthAt(pile, x) {
  const c = Math.floor(x / COL)
  return c >= 0 && c < pile.length ? pile[c] : 0
}

// A flake lands at x: its column rises most, the two either side a little, all capped at MAX_DEPTH.
export function landAt(pile, x, amount) {
  const c = Math.floor(x / COL)
  if (c < 0 || c >= pile.length) return pile
  return pile.map((h, i) => {
    const d = Math.abs(i - c)
    return d < SPREAD.length ? Math.min(MAX_DEPTH, h + amount * SPREAD[d]) : h
  })
}

// The cursor brushes the snow off within radius of x; removed is how much snow fell.
export function sweepAt(pile, x, radius) {
  let removed = 0
  const next = pile.map((h, i) => {
    if (Math.abs(i * COL + COL / 2 - x) > radius) return h
    removed += h
    return 0
  })
  return { pile: next, removed }
}

// Turning, tilting or shaking the phone knocks the snow off: every column falls as crumbs from where it sat,
// deeper ones as more; lean (-1 … 1) throws them toward the low side, 0 scatters them both ways.
export function shakeOff(pile, { left, top }, rand = Math.random, lean = 0) {
  return pile.flatMap((h, i) => (h <= 0.3 ? [] : Array.from({ length: Math.ceil(h / 3) }, () => ({
    x: left + i * COL + COL / 2 + (rand() - 0.5) * COL,
    y: top - rand() * h,
    vx: lean ? lean * (40 + rand() * 60) : (rand() - 0.5) * 70,
    vy: -rand() * 60,
    r: 1 + rand() * 1.2,
  }))))
}

// Snow-globe slide: while the phone leans, snow flows toward the lower side and spills off that edge.
// tilt is -1..1 (positive slides right); a small lean from a hand holding the phone does nothing.
export const SLIDE_DEADZONE = 0.12
const SLIDE_SPEED = 300 // px/s of slide for a phone lying fully on its side

export function slidePile(pile, tilt, dt) {
  const lean = Math.abs(tilt)
  if (lean < SLIDE_DEADZONE) return { pile, spilled: 0 }
  const share = Math.min(1, ((lean - SLIDE_DEADZONE) * SLIDE_SPEED * dt) / COL)
  const dir = tilt > 0 ? 1 : -1
  const next = pile.slice()
  let spilled = 0
  pile.forEach((h, i) => {
    const moved = h * share
    next[i] -= moved
    const to = i + dir
    if (to < 0 || to >= pile.length) spilled += moved
    else next[to] += moved
  })
  return { pile: next, spilled }
}
