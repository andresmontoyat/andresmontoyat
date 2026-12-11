import { describe, expect, it } from 'vitest'
import { resolveSeason, seasonFor } from './season.js'

const on = (month, day) => new Date(2026, month - 1, day, 12)

describe('seasonFor', () => {
  it.each([
    [12, 1], [12, 24], [12, 31], [1, 1], [1, 6],
  ])('should be christmas on %i/%i', (m, d) => {
    expect(seasonFor(on(m, d))).toBe('christmas')
  })

  it.each([
    [10, 24], [10, 31],
  ])('should be halloween on %i/%i', (m, d) => {
    expect(seasonFor(on(m, d))).toBe('halloween')
  })

  it('should be the birthday on 16 April', () => {
    expect(seasonFor(on(4, 16))).toBe('birthday')
  })

  it.each([
    [11, 30], [1, 7], [10, 23], [11, 1], [4, 15], [4, 17], [7, 1],
  ])('should be no season on %i/%i', (m, d) => {
    expect(seasonFor(on(m, d))).toBeNull()
  })
})

describe('resolveSeason', () => {
  it('should force the season an override names', () => {
    expect(resolveSeason(on(6, 1), 'halloween')).toBe('halloween')
  })

  it('should turn every season off when the override is off', () => {
    expect(resolveSeason(on(12, 10), 'off')).toBeNull()
  })

  it('should fall back to the date when the override is not a season', () => {
    expect(resolveSeason(on(12, 10), 'foo')).toBe('christmas')
  })

  it('should follow the date without an override', () => {
    expect(resolveSeason(on(4, 16), null)).toBe('birthday')
  })
})
