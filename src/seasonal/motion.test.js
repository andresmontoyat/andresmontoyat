import { describe, expect, it } from 'vitest'
import {
  createShakeDetector, gravityInverted, screenTilt, SHAKE_ACC,
} from './motion.js'

const G = 9.8
const sin = deg => Math.sin((deg * Math.PI) / 180)

describe('screenTilt', () => {
  it('should read zero for a phone held upright', () => {
    expect(screenTilt({ x: 0, y: G }, { inverted: false, angle: 0 })).toBeCloseTo(0)
  })

  it('should read positive when the right side goes down (spec sensors)', () => {
    expect(screenTilt({ x: -G * sin(30), y: G }, { inverted: false, angle: 0 })).toBeCloseTo(0.5)
  })

  it('should read the same lean from an inverted sensor', () => {
    expect(screenTilt({ x: G * sin(30), y: -G }, { inverted: true, angle: 0 })).toBeCloseTo(0.5)
  })

  it('should follow the screen when it is turned to landscape', () => {
    expect(screenTilt({ x: 0, y: G * sin(30) }, { inverted: false, angle: 90 })).toBeCloseTo(0.5)
  })

  it('should clamp to the range -1..1', () => {
    expect(screenTilt({ x: -3 * G, y: 0 }, { inverted: false, angle: 0 })).toBe(1)
  })

  it('should read zero when the sensor reports nothing', () => {
    expect(screenTilt(null, { inverted: false, angle: 0 })).toBe(0)
  })
})

describe('gravityInverted', () => {
  it('should detect a sensor whose upright reading points down', () => {
    expect(gravityInverted({ x: 0, y: -G }, false)).toBe(true)
  })

  it('should detect a spec sensor held upright', () => {
    expect(gravityInverted({ x: 0, y: G }, true)).toBe(false)
  })

  it('should keep the previous guess while the phone lies flat', () => {
    expect(gravityInverted({ x: 0, y: 1 }, true)).toBe(true)
  })
})

describe('createShakeDetector', () => {
  const still = { x: 0, y: 0, z: 0 }
  const shaken = { x: SHAKE_ACC, y: 2, z: 0 }

  it('should ignore a phone held still', () => {
    expect(createShakeDetector(1000)(still, 0)).toBe(false)
  })

  it('should report a hard shake', () => {
    expect(createShakeDetector(1000)(shaken, 0)).toBe(true)
  })

  it('should ignore a second shake inside the cooldown', () => {
    const shake = createShakeDetector(1000)
    shake(shaken, 0)

    expect(shake(shaken, 500)).toBe(false)
  })

  it('should ignore a sensor that reports nothing', () => {
    expect(createShakeDetector(1000)(null, 0)).toBe(false)
  })
})
