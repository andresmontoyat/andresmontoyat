import { describe, expect, it } from 'vitest'
import { skillToastLines, MAX_LISTED } from './skillToast.js'

const gained = (n, firsts = []) => Array.from({ length: n }, (_, i) => ({
  tech: `T${i}`, first: firsts.includes(i), co: 'Tul', year: 2022,
}))

describe('skillToastLines', () => {
  it('should title the toast with the count and the company', () => {
    expect(skillToastLines({ gained: gained(2), co: 'Tul' }, 'en')[0]).toBe('+2 skills · Tul')
  })

  it('should title the toast in spanish', () => {
    expect(skillToastLines({ gained: gained(1), co: 'Tul' }, 'es')[0]).toBe('+1 skill · Tul')
  })

  it('should list career firsts with their year before the rest', () => {
    const lines = skillToastLines({ gained: gained(3, [2]), co: 'Tul' }, 'en')

    expect(lines[1]).toBe('★ first time with T2 · 2022')
    expect(lines[2]).toBe('T0 · T1')
  })

  it('should cap the listed skills and count the rest', () => {
    const lines = skillToastLines({ gained: gained(MAX_LISTED + 3), co: 'Tul' }, 'en')

    expect(lines[lines.length - 1]).toMatch(/\+3$/)
  })
})
