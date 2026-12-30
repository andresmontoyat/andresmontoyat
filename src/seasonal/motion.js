// Reading the phone's sensors for the snow globe. Pure, so the maths is testable without a sensor.
// grav is accelerationIncludingGravity, acc is acceleration without gravity, both in m/s².
const G = 9.8
export const SHAKE_ACC = 14

const clamp = v => Math.max(-1, Math.min(1, v))

// The spec reports the push that holds the phone up, so a phone held upright reads y ≈ +9.8. Some sensors
// (iOS) report the opposite sign; an upright reading tells which. A phone lying flat keeps the last guess.
export function gravityInverted(grav, previous) {
  const y = grav?.y ?? 0
  return Math.abs(y) > G / 2 ? y < 0 : previous
}

// How far the screen leans: 1 means its right side points straight down, -1 its left side, 0 level.
// angle is the screen orientation, so a phone turned to landscape still slides along the screen.
export function screenTilt(grav, { inverted, angle }) {
  if (!grav) return 0
  const sign = inverted ? -1 : 1
  const x = (grav.x ?? 0) * sign
  const y = (grav.y ?? 0) * sign
  const rad = (angle * Math.PI) / 180
  const screenX = x * Math.cos(rad) - y * Math.sin(rad)
  return clamp(-screenX / G) || 0
}

// A hard shake, at most once per cooldown (ms).
export function createShakeDetector(cooldown) {
  let last = -Infinity
  return (acc, t) => {
    if (!acc || Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0) < SHAKE_ACC || t - last < cooldown) return false
    last = t
    return true
  }
}
