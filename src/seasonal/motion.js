// Tilting or shaking the phone knocks the settled snow off. Pure, so the thresholds are testable without
// a sensor. acc is the device's acceleration without gravity, grav with it, both in m/s².
export const TILT_G = 5 // sideways pull of gravity once the phone leans about 30°
export const SHAKE_ACC = 14

// The lean the snow falls toward (-1 left … 1 right, 0 for a straight shake), or null for no kick.
export function motionKick({ acc, grav }) {
  const gx = grav?.x ?? 0
  if (Math.abs(gx) > TILT_G) return Math.sign(gx) * Math.min(1, Math.abs(gx) / 9.8)
  if (acc && Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0) >= SHAKE_ACC) return 0
  return null
}
