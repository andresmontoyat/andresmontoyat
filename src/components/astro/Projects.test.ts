// @vitest-environment node
//
// src/components/astro/Projects.test.ts
// Astro Container API parity test — ports all 8 it-blocks of the former
// src/components/Projects.test.jsx RTL suite against the zero-JS
// Projects.astro (D-01/D-06). Forced to the `node` environment per-file
// (see src/pages/_404.test.ts for the esbuild/jsdom rationale established in
// Phase 21) — renderToString() output is plain HTML text, no DOM APIs needed.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, it } from 'vitest'
import Projects from './Projects.astro'
import data from '../../data/projects.json'

async function renderProjects(locale = 'en') {
  const container = await AstroContainer.create()
  return container.renderToString(Projects, { props: { locale } })
}

describe('Projects.astro (Container API parity — D-06)', () => {
  it('renders the section with id="projects"', async () => {
    const result = await renderProjects('en')
    expect(result).toContain('id="projects"')
  })

  it('renders label + heading + intro (EN)', async () => {
    const result = await renderProjects('en')
    expect(result).toContain('Projects')
    expect(result).toContain('Selected work')
    expect(result).toMatch(/A focused look at the systems/)
  })

  const clients = data.projects.filter((p) => p.kind === 'client')
  const products = data.projects.filter((p) => p.kind === 'product')

  it('renders every project title (EN)', async () => {
    const result = await renderProjects('en')
    for (const p of data.projects) {
      expect(result).toContain(p.title.en)
    }
  })

  it('renders each project emoji icon + tech chips', async () => {
    const result = await renderProjects('en')
    for (const p of data.projects) {
      expect(result).toContain(p.icon)
      for (const tag of p.tech) {
        expect(result).toContain(tag)
      }
    }
  })

  it('translates label/h2/intro + ES project titles when locale=es', async () => {
    const result = await renderProjects('es')
    expect(result).toContain('Proyectos')
    expect(result).toContain('Trabajo destacado')
    expect(result).toMatch(/mirada enfocada/)
    for (const p of data.projects) {
      expect(result).toContain(p.title.es)
    }
  })

  it('shows the client block before the own-products block', async () => {
    const result = await renderProjects('en')
    const clientsAt = result.indexOf('For clients')
    const productsAt = result.indexOf('My own products')
    expect(clientsAt).toBeGreaterThan(-1)
    expect(productsAt).toBeGreaterThan(clientsAt)
  })

  it('renders each client project as an expandable row with its role and domain', async () => {
    const result = await renderProjects('es')
    expect(result.match(/<details/g) || []).toHaveLength(clients.length)
    for (const p of clients) {
      expect(result).toContain(p.role.es)
      expect(result).toContain(p.domain.es)
      expect(result).toContain(p.desc.es)
    }
  })

  it('says the client code is private once, not once per project', async () => {
    const result = await renderProjects('en')
    expect(result.match(/Private client code/g) || []).toHaveLength(1)
  })

  it('renders each own product as a live card with a View Live CTA', async () => {
    const result = await renderProjects('en')
    expect(result.match(/data-kind="product"/g) || []).toHaveLength(products.length)
    expect(result.match(/>View Live</g) || []).toHaveLength(products.length)
    expect(result.match(/class="pj-dot"/g) || []).toHaveLength(products.length)
    for (const p of products) {
      expect(result).toContain(p.liveUrl)
    }
    expect(result).not.toContain('>GitHub<')
  })

  it('drops the per-card path bar', async () => {
    const result = await renderProjects('en')
    expect(result).not.toContain('~/projects/')
  })

  it('projects.json schema sanity — each project has required bilingual keys', () => {
    expect(Array.isArray(data.projects)).toBe(true)
    expect(data.projects.length).toBeGreaterThan(0)
    for (const p of data.projects) {
      expect(typeof p.id).toBe('string')
      expect(typeof p.icon).toBe('string')
      expect(typeof p.title.en).toBe('string')
      expect(typeof p.title.es).toBe('string')
      expect(typeof p.desc.en).toBe('string')
      expect(typeof p.desc.es).toBe('string')
      expect(Array.isArray(p.tech)).toBe(true)
      expect(['client', 'product']).toContain(p.kind)
      if (p.kind === 'client') expect(typeof p.role.es).toBe('string')
      if (p.kind === 'product') expect(typeof p.liveUrl).toBe('string')
    }
  })
})
