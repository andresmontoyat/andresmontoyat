import { describe, expect, it } from 'vitest'
import {
  createParticles, fitParticles, stepParticles, MAX_PARTICLES, MIN_PARTICLES,
} from './particles.js'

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

  it('should push a particle sideways with the wind', () => {
    const [next] = stepParticles([flake], 0.1, PHONE, 100)

    expect(next.x).toBeGreaterThan(flake.x)
  })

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

describe('fitParticles', () => {
  const PORTRAIT = { w: 390, h: 664 }
  const LANDSCAPE = { w: 844, h: 390 }
  const rand = () => 0.99

  it('should spread the flakes over the whole width when the phone turns sideways', () => {
    const flakes = createParticles('christmas', PORTRAIT, rand)
    const fitted = fitParticles(flakes, 'christmas', PORTRAIT, LANDSCAPE)

    expect(Math.max(...fitted.map(p => p.x))).toBeGreaterThan(PORTRAIT.w)
  })

  it('should keep every flake inside the new width when the screen narrows', () => {
    const flakes = createParticles('christmas', DESKTOP, rand)
    const fitted = fitParticles(flakes, 'christmas', DESKTOP, PORTRAIT)

    expect(fitted.every(p => p.x < PORTRAIT.w)).toBe(true)
  })

  it('should match the count a fresh screen of that size gets', () => {
    const fitted = fitParticles(createParticles('christmas', PORTRAIT, rand), 'christmas', PORTRAIT, DESKTOP, rand)

    expect(fitted.length).toBe(createParticles('christmas', DESKTOP, rand).length)
  })

  it('should leave the flakes alone when only the height changes', () => {
    const flakes = createParticles('christmas', PORTRAIT, rand)
    const taller = { w: PORTRAIT.w, h: PORTRAIT.h + 80 }

    expect(fitParticles(flakes, 'christmas', PORTRAIT, taller).map(p => p.x)).toEqual(flakes.map(p => p.x))
  })
})
