import { describe, expect, it } from 'vitest'
import { createParticles, stepParticles, MAX_PARTICLES, MIN_PARTICLES } from './particles.js'

const fixed = () => 0.5
const PHONE = { w: 375, h: 700 }
const DESKTOP = { w: 1920, h: 1080 }

describe('createParticles', () => {
  it('should keep a phone screen sparse', () => {
    expect(createParticles('christmas', PHONE, fixed).length).toBeGreaterThanOrEqual(MIN_PARTICLES)
  })

  it('should never go past the cap on a big screen', () => {
    expect(createParticles('christmas', DESKTOP, fixed).length).toBe(MAX_PARTICLES)
  })

  it('should build the same particles from the same random source', () => {
    expect(createParticles('birthday', PHONE, fixed)).toEqual(createParticles('birthday', PHONE, fixed))
  })
})

describe('stepParticles', () => {
  const flake = { x: 100, y: 100, r: 2, vy: 30, vx: 0, sway: 0, phase: 0, spin: 0, angle: 0 }

  it('should move a particle down over time', () => {
    const [next] = stepParticles([flake], 1, PHONE)

    expect(next.y).toBeGreaterThan(flake.y)
  })

  it('should bring a particle that left the bottom back above the top', () => {
    const [next] = stepParticles([{ ...flake, y: PHONE.h + 10 }], 0.1, PHONE)

    expect(next.y).toBeLessThan(0)
  })

  it('should wrap a particle that drifted off the side back into the viewport', () => {
    const [next] = stepParticles([{ ...flake, x: PHONE.w + 30 }], 0.1, PHONE)

    expect(next.x).toBeGreaterThanOrEqual(0)
    expect(next.x).toBeLessThanOrEqual(PHONE.w)
  })

  it('should not change the particles it was given', () => {
    const before = { ...flake }

    stepParticles([flake], 1, PHONE)

    expect(flake).toEqual(before)
  })
})
