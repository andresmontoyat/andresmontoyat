// @vitest-environment node
import { describe, expect, it } from 'vitest'
import cv from '../src/data/cv.json'
import exp from '../src/data/experience.json'
import skills from '../src/data/skills.json'
import { buildHtml, cvSkillCategories } from './generate-cv.mjs'

const labelsOf = (rows) => rows.flatMap((c) => c.chips.map((ch) => ch.label))
const row = (id) => cvSkillCategories().find((c) => c.id === id)

describe('cvSkillCategories', () => {
  it('should keep every skill chip from the site when regrouping for the cv', () => {
    const siteLabels = labelsOf(skills.categories)

    expect(labelsOf(cvSkillCategories())).toEqual(expect.arrayContaining(siteLabels))
  })

  it('should list each skill chip once when regrouping for the cv', () => {
    const labels = labelsOf(cvSkillCategories())

    expect(new Set(labels).size).toBe(labels.length)
  })

  it('should move databases out of the tools row when building the cv', () => {
    expect(labelsOf([row('data')])).toEqual(['PostgreSQL', 'MySQL', 'Oracle SQL', 'Cassandra'])
    expect(labelsOf([row('devops')])).not.toContain('PostgreSQL')
  })

  it('should list scrum master under practices when building the cv', () => {
    expect(labelsOf([row('practices')])).toContain('Scrum Master')
  })
})

describe('buildHtml', () => {
  it('should not mark featured roles when building the cv', () => {
    expect(buildHtml('en')).not.toContain('▸')
  })

  it('should not justify the summary when building the cv', () => {
    expect(buildHtml('es')).not.toContain('text-align: justify')
  })
})

describe('cv.json', () => {
  const MAX_BULLETS = 4
  const ids = exp.entries.filter((e) => e.visible !== false || e.cvOnly).map((e) => e.id)
  const bulletIds = Object.keys(cv.bullets)
  const earlierIds = Object.keys(cv.earlier.roles)

  it('should word every cv role either as bullets or as an earlier line', () => {
    expect([...bulletIds, ...earlierIds].sort()).toEqual([...ids].sort())
  })

  it('should keep at most four bullets per role in each language', () => {
    const counts = bulletIds.flatMap((id) => [cv.bullets[id].en.length, cv.bullets[id].es.length])

    expect(Math.max(...counts)).toBeLessThanOrEqual(MAX_BULLETS)
  })

  it('should give each role the same number of bullets in english and spanish', () => {
    const mismatched = bulletIds.filter((id) => cv.bullets[id].en.length !== cv.bullets[id].es.length)

    expect(mismatched).toEqual([])
  })

  it('should list earlier roles in one short line instead of bullets', () => {
    expect(buildHtml('en')).toContain(cv.earlier.roles['tcs-2013'].en)
    expect(buildHtml('en')).not.toContain(exp.entries.find((e) => e.id === 'tcs-2013').bullets.en[0])
  })
})

describe('contract roles', () => {
  // Two short remote stints read as job-hopping unless the CV says they were contracts.
  it('should label the Intermedia and Soldife roles as remote contracts in both languages', () => {
    const en = buildHtml('en')
    const es = buildHtml('es')
    expect(en).toContain('Intermedia · Remote contract')
    expect(en).toContain('Soldife · Remote contract')
    expect(es).toContain('Intermedia · Contrato remoto')
    expect(es).toContain('Soldife · Contrato remoto')
  })
})
