import { describe, expect, it } from 'vitest'
import { createKicker, motionKick, TILT_G, SHAKE_ACC } from './motion.js'

const still = { acc: { x: 0, y: 0, z: 0 }, grav: { x: 0, y: -9.8, z: 0 } }

describe('motionKick', () => {
  it('should ignore a phone held still and upright', () => {
    expect(motionKick(still)).toBeNull()
  })

  it('should tip the snow off when the phone leans to one side', () => {
    const leaning = { ...still, grav: { x: TILT_G + 1, y: -7, z: 0 } }

    expect(motionKick(leaning)).toBeGreaterThan(0)
  })

  it('should send the snow the other way when the phone leans the other way', () => {
    const leaning = { ...still, grav: { x: -(TILT_G + 1), y: -7, z: 0 } }

    expect(motionKick(leaning)).toBeLessThan(0)
  })

  it('should shake the snow off when the phone is shaken while upright', () => {
    const shaken = { ...still, acc: { x: SHAKE_ACC, y: 2, z: 0 } }

    expect(motionKick(shaken)).not.toBeNull()
  })

  it('should ignore a gentle wobble below both thresholds', () => {
    const wobble = { acc: { x: 2, y: 1, z: 1 }, grav: { x: TILT_G - 1, y: -8, z: 0 } }

    expect(motionKick(wobble)).toBeNull()
  })

  it('should ignore a sensor that reports nothing', () => {
    expect(motionKick({ acc: null, grav: null })).toBeNull()
  })
})

const tilt = x => ({ acc: { x: 0, y: 0, z: 0 }, grav: { x, y: -7, z: 0 } })
const shake = { acc: { x: SHAKE_ACC, y: 2, z: 0 }, grav: { x: 0, y: -9.8, z: 0 } }

describe('createKicker', () => {
  it('should tip the snow off when the phone leans about 25 degrees', () => {
    const kick = createKicker({ cooldown: 1000 })

    expect(kick(tilt(9.8 * Math.sin((25 * Math.PI) / 180)), 0)).toBeGreaterThan(0)
  })

  it('should kick once while the phone stays leaned', () => {
    const kick = createKicker({ cooldown: 1000 })
    kick(tilt(TILT_G + 1), 0)

    expect(kick(tilt(TILT_G + 1), 5000)).toBeNull()
  })

  it('should kick again after the phone comes back upright and leans again', () => {
    const kick = createKicker({ cooldown: 1000 })
    kick(tilt(TILT_G + 1), 0)
    kick(tilt(0), 1500)

    expect(kick(tilt(TILT_G + 1), 2000)).not.toBeNull()
  })

  it('should ignore a second shake inside the cooldown', () => {
    const kick = createKicker({ cooldown: 1000 })
    kick(shake, 0)

    expect(kick(shake, 500)).toBeNull()
  })

  it('should flip the lean on sensors that report gravity inverted', () => {
    const kick = createKicker({ cooldown: 1000, flip: -1 })

    expect(kick(tilt(TILT_G + 1), 0)).toBeLessThan(0)
  })
})
