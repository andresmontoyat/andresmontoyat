// Career progress: which houses the player has completed (talked to their host) and the stack that
// earns. Pure: ids in, ids and skills out. The skill set is always derived from the completed ids,
// so it can never hold a technology that is not in experience.json.
import { startYear } from './world/overworld.js'

const GROUPS = [
  { id: 'languages', label: { en: 'Languages', es: 'Lenguajes' }, items: ['Java', 'Kotlin', 'JavaScript', 'HTML'] },
  {
    id: 'frameworks',
    label: { en: 'Frameworks', es: 'Frameworks' },
    items: ['Spring Boot', 'Spring', 'Spring Security', 'Vert.x', 'React', 'Angular', 'Module Federation', 'JEE 5',
      'Struts', 'JSF', 'JSP', 'Servlets', 'WebSphere Portlets'],
  },
  {
    id: 'data',
    label: { en: 'Data & messaging', es: 'Datos y mensajería' },
    items: ['PostgreSQL', 'Oracle SQL', 'SQL Server', 'MySQL', 'Cassandra', 'Valkey', 'Kafka', 'RabbitMQ',
      'Oracle Service Bus', 'SOAP', 'OpenAPI', 'SPEI', 'Business Intelligence'],
  },
  {
    id: 'cloud',
    label: { en: 'Cloud & DevOps', es: 'Cloud y DevOps' },
    items: ['AWS', 'GCP', 'Kubernetes', 'Docker Compose', 'KrakenD', 'Grafana', 'CloudWatch', 'Mezmo', 'GitHub Actions',
      'Jenkins', 'CI/CD', 'DevOps', 'Tomcat', 'Testcontainers', 'IoT', 'Geolocation', 'SMS'],
  },
  {
    id: 'security',
    label: { en: 'Security & trust', es: 'Seguridad y confianza' },
    items: ['Keycloak', 'Cryptography', 'Blockchain', 'W3C Verifiable Credentials'],
  },
  {
    id: 'practices',
    label: { en: 'Architecture & AI', es: 'Arquitectura e IA' },
    items: ['Hexagonal Architecture', 'Clean Architecture', 'DDD', 'Microservices', 'Transactional Outbox', 'ArchUnit',
      'Claude Code'],
  },
]

export function groupOf(tech) {
  const g = GROUPS.find(x => x.items.includes(tech))
  return g ? g.id : 'other'
}

const byStart = entries => [...entries].sort((a, b) => startYear(a) - startYear(b))

function firstRoleWith(tech, entries) {
  return byStart(entries).find(e => (e.tech || []).includes(tech))
}

export function skillsOf(doneIds, entries) {
  const done = entries.filter(e => doneIds.includes(e.id))
  return [...new Set(done.flatMap(e => e.tech || []))]
}

export function completeSite(doneIds, entry, entries) {
  if (doneIds.includes(entry.id)) return { done: doneIds, gained: [] }
  const held = skillsOf(doneIds, entries)
  const gained = (entry.tech || []).filter(t => !held.includes(t)).map(tech => ({
    tech, first: firstRoleWith(tech, entries)?.id === entry.id, co: entry.company, year: startYear(entry),
  }))
  return { done: [...doneIds, entry.id], gained }
}

export function groupSkills(skills) {
  const known = GROUPS.map(g => ({ id: g.id, label: g.label, items: g.items.filter(t => skills.includes(t)) }))
  const other = skills.filter(t => groupOf(t) === 'other')
  const all = other.length ? known.concat({ id: 'other', label: { en: 'Other', es: 'Otros' }, items: other }) : known
  return all.filter(g => g.items.length)
}

export function isCareerComplete(doneIds, siteIds) {
  return siteIds.length > 0 && siteIds.every(id => doneIds.includes(id))
}

export function careerSummary(doneIds, entries, nowYear) {
  const first = Math.min(...entries.map(startYear).filter(Boolean))
  return { years: nowYear - first, roles: entries.length, groups: groupSkills(skillsOf(doneIds, entries)) }
}
