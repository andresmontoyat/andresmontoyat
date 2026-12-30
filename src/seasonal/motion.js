// Tilting or shaking the phone knocks the settled snow off. Pure, so the thresholds are testable without
// a sensor. acc is the device's acceleration without gravity, grav with it, both in m/s².
export const TILT_G = 4 // sideways pull of gravity once the phone leans about 25°
export const SHAKE_ACC = 14

// The lean the snow falls toward (-1 left … 1 right, 0 for a straight shake), or null for no kick.
export function motionKick({ acc, grav }) {
  const gx = grav?.x ?? 0
  if (Math.abs(gx) > TILT_G) return Math.sign(gx) * Math.min(1, Math.abs(gx) / 9.8)
  if (acc && Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0) >= SHAKE_ACC) return 0
  return null
}

// Feeds motion samples in and says when to kick. A lean kicks once and re-arms only after the phone comes
// back near upright, so holding it tilted doesn't keep clearing the snow. flip corrects sensors (iOS) whose
// gravity reads with the opposite sign.
export function createKicker({ cooldown, flip = 1 }) {
  let armed = true
  let last = -Infinity
  return (sample, t) => {
    if (Math.abs(sample.grav?.x ?? 0) < TILT_G / 2) armed = true
    const lean = motionKick(sample)
    if (lean === null || t - last < cooldown || (lean !== 0 && !armed)) return null
    if (lean !== 0) armed = false
    last = t
    return lean * flip
  }
}
