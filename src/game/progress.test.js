import { describe, expect, it } from 'vitest'
import experience from '../data/experience.json'
import {
  completeSite, groupOf, groupSkills, isCareerComplete, skillsOf, careerSummary,
} from './progress.js'

const visible = experience.entries.filter(e => e.visible !== false)
const entry = id => visible.find(e => e.id === id)
const KAFKA_FIRST = 'tul-2022'
const LATER_KAFKA = 'f2x-2024'

describe('completeSite', () => {
  it('should add the site and return its technologies when completed for the first time', () => {
    const { done, gained } = completeSite([], entry(KAFKA_FIRST), visible)

    expect(done).toEqual([KAFKA_FIRST])
    expect(gained.map(g => g.tech)).toEqual(entry(KAFKA_FIRST).tech)
  })

  it('should gain nothing when the site was already completed', () => {
    const { done, gained } = completeSite([KAFKA_FIRST], entry(KAFKA_FIRST), visible)

    expect(done).toEqual([KAFKA_FIRST])
    expect(gained).toEqual([])
  })

  it('should gain only technologies the player does not hold yet', () => {
    const { gained } = completeSite([KAFKA_FIRST], entry(LATER_KAFKA), visible)

    expect(gained.map(g => g.tech)).not.toContain('Kafka')
  })

  it('should flag a technology as a career first when this role is where it first appears', () => {
    const { gained } = completeSite([], entry(KAFKA_FIRST), visible)

    expect(gained.find(g => g.tech === 'Kafka')).toMatchObject({ first: true, co: entry(KAFKA_FIRST).company, year: 2022 })
  })

  it('should not flag a technology as a career first when an earlier role already used it', () => {
    const { gained } = completeSite([], entry(LATER_KAFKA), visible)

    expect(gained.find(g => g.tech === 'Kafka').first).toBe(false)
  })
})

describe('skillsOf', () => {
  it('should be exactly the union of the visible tech lists when every site is completed', () => {
    const union = [...new Set(visible.flatMap(e => e.tech || []))].sort()

    expect(skillsOf(visible.map(e => e.id), visible).sort()).toEqual(union)
  })

  it('should ignore ids that are not visible experiences', () => {
    expect(skillsOf(['no-such-job'], visible)).toEqual([])
  })
})

describe('groupOf', () => {
  it('should place every visible technology in a named group', () => {
    const unmapped = [...new Set(visible.flatMap(e => e.tech || []))].filter(t => groupOf(t) === 'other')

    expect(unmapped).toEqual([])
  })
})

describe('groupSkills', () => {
  it('should group skills in a fixed order and drop empty groups', () => {
    const groups = groupSkills(['Kafka', 'Java', 'AWS'])

    expect(groups.map(g => g.id)).toEqual(['languages', 'data', 'cloud'])
  })
})

describe('isCareerComplete', () => {
  it('should be complete when every site id is done', () => {
    expect(isCareerComplete(['a', 'b'], ['a', 'b'])).toBe(true)
  })

  it('should not be complete while a site is missing', () => {
    expect(isCareerComplete(['a'], ['a', 'b'])).toBe(false)
  })

  it('should not be complete when there are no sites', () => {
    expect(isCareerComplete([], [])).toBe(false)
  })
})

describe('careerSummary', () => {
  it('should count years from the earliest role, the roles and the grouped stack', () => {
    const summary = careerSummary(visible.map(e => e.id), visible, 2026)

    expect(summary.years).toBe(19)
    expect(summary.roles).toBe(visible.length)
    expect(summary.groups.flatMap(g => g.items).length).toBe(new Set(visible.flatMap(e => e.tech || [])).size)
  })
})
