import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => JSON.parse(readFileSync(join(root, 'src/data', p), 'utf8'))
const exp = read('experience.json')
const skills = read('skills.json')
const about = read('about.json')
const contact = read('contact.json')
const projects = read('projects.json')
const cv = read('cv.json')

export const pick = (f, lang) => (typeof f === 'string' ? f : f?.[lang] ?? f?.en ?? '')
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const card = (id) => contact.cards.find((c) => c.id === id)
export { exp, skills, about, projects }

const photoUri = `data:image/webp;base64,${readFileSync(join(root, 'public/me-400.webp')).toString('base64')}`

export const STR = {
  en: {
    title: 'Senior Java Developer · Tech Lead & Architect',
    stack: 'Core stack',
    summary: 'Professional Summary',
    experience: 'Experience',
    skills: 'Technical Skills',
    sites: 'Live Sites',
  },
  es: {
    title: 'Desarrollador Java Senior · Tech Lead y Arquitecto',
    stack: 'Stack principal',
    summary: 'Perfil Profesional',
    experience: 'Experiencia',
    skills: 'Habilidades Técnicas',
    sites: 'Sitios en Vivo',
  },
}

// The site groups skills for browsing; a CV reader scans for data stores and practices as their own
// rows, so the CV regroups the same chips instead of editing skills.json.
const DATA_LABELS = ['PostgreSQL', 'MySQL', 'Oracle SQL', 'Cassandra']
const PRACTICE_LABELS = ['Scrum Master']
const DATA_ROW = { id: 'data', title: { en: 'Databases', es: 'Bases de datos' } }
const PRACTICE_ROW = {
  id: 'practices',
  title: { en: 'Architecture & Practices', es: 'Arquitectura y Prácticas' },
  lead: ['Hexagonal Architecture', 'DDD', 'Microservices', 'Event-Driven', 'Transactional Outbox', 'TDD'],
}

const allChips = () => skills.categories.flatMap((c) => c.chips)
const chipsIn = (labels) => labels.map((l) => allChips().find((ch) => ch.label === l)).filter(Boolean)
const withoutMoved = (c) => ({ ...c, chips: c.chips.filter((ch) => ![...DATA_LABELS, ...PRACTICE_LABELS].includes(ch.label)) })

export function cvSkillCategories() {
  const [first, ...rest] = skills.categories.map(withoutMoved)
  const data = { ...DATA_ROW, chips: chipsIn(DATA_LABELS) }
  const practices = { ...PRACTICE_ROW, chips: [...PRACTICE_ROW.lead.map((label) => ({ label })), ...chipsIn(PRACTICE_LABELS)] }
  return [first, data, ...rest, practices].filter((c) => c.chips.length)
}

export const cleanHost = (u) => String(u).replace(/^https?:\/\//, '').replace(/\/$/, '')

// The CV has its own shorter wording in cv.json, so the site's richer copy stays untouched.
const TECH_LIMIT = 8
export const cvEntries = () => exp.entries.filter((e) => e.visible !== false || e.cvOnly)
export const isEarlier = (e) => Boolean(cv.earlier.roles[e.id])
export const cvBullets = (e, lang) => pick(cv.bullets[e.id], lang) || pick(e.bullets, lang)
export const cvTech = (e) => (e.tech || []).slice(0, TECH_LIMIT)
export const earlierLine = (e, lang) => pick(cv.earlier.roles[e.id], lang)
export const earlierTitle = (lang) => pick(cv.earlier.title, lang)
export const cvSummary = (lang) => pick(cv.summary, lang)
export const liveSites = () => (projects.projects || []).filter((p) => p.liveUrl)

export function buildHtml(lang) {
  const s = STR[lang]
  const emailCard = card('email')
  const gh = card('github')
  const li = card('linkedin')
  const loc = 'Medellín, Colombia'
  const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`
  const summary = `<p>${esc(cvSummary(lang))}</p>`
  const highlights = exp.filter.chips.map(esc).join(' &nbsp;·&nbsp; ')

  const roles = cvEntries()
    .filter((e) => !isEarlier(e))
    .map((e) => {
      const bullets = cvBullets(e, lang).map((b) => `<li>${esc(b)}</li>`).join('')
      const tech = cvTech(e).map(esc).join(' · ')
      return `<div class="role">
        <div class="role-head">
          <span class="role-title">${esc(pick(e.title, lang))}</span>
          <span class="role-date">${esc(pick(e.date, lang))}</span>
        </div>
        <div class="role-sub">${esc(e.company)} · ${esc(pick(e.location, lang))}</div>
        <ul>${bullets}</ul>
        ${tech ? `<div class="tech">${tech}</div>` : ''}
      </div>`
    })
    .join('')

  const earlier = cvEntries()
    .filter(isEarlier)
    .map(
      (e) => `<div class="early">
        <div class="role-head">
          <span><span class="role-title">${esc(pick(e.title, lang))}</span> <span class="early-co">· ${esc(e.company)}</span></span>
          <span class="role-date">${esc(pick(e.date, lang))}</span>
        </div>
        <div>${esc(earlierLine(e, lang))}</div>
      </div>`,
    )
    .join('')

  const siteRows = liveSites()
    .map((p) => `<span class="site-name">${esc(pick(p.title, lang))}</span> ${link(p.liveUrl, cleanHost(p.liveUrl))}`)
    .join(' &nbsp;·&nbsp; ')

  const skillBlocks = cvSkillCategories()
    .map((c) => {
      const items = c.chips
        .map((ch) => (ch.core ? `<strong>${esc(ch.label)}</strong>` : esc(ch.label)))
        .join(' · ')
      return `<div class="skill-row"><span class="skill-cat">${esc(pick(c.title, lang))}</span><span class="skill-items">${items}</span></div>`
    })
    .join('')

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; font-size: 10pt; line-height: 1.3; margin: 0; }
    .head { border-bottom: 2.5px solid #00708a; padding-bottom: 8px; margin-bottom: 6px; display: flex; align-items: flex-start; gap: 16px; }
    .head-text { flex: 1; }
    .photo { width: 76px; height: 76px; border-radius: 50%; object-fit: cover; object-position: center 25%; border: 2px solid #00708a; flex-shrink: 0; }
    h1 { font-size: 20pt; margin: 0 0 1px; letter-spacing: .2px; color: #0b1020; }
    .subtitle { font-size: 11.5pt; color: #00708a; font-weight: bold; margin-bottom: 6px; }
    .contact { font-size: 9pt; color: #333; }
    .contact a { color: #333; text-decoration: none; }
    .stack { font-size: 9.5pt; color: #333; margin: 8px 0 2px; }
    .stack .lbl { font-weight: bold; text-transform: uppercase; letter-spacing: .6px; color: #00708a; font-size: 9pt; margin-right: 6px; }
    h2 { font-size: 11.5pt; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1.5px solid #00708a; padding-bottom: 3px; margin: 11px 0 6px; color: #0b1020; }
    .summary p { margin: 0 0 5px; }
    .role { margin-bottom: 8px; }
    .role-head, .role-sub { break-after: avoid; }
    li { break-inside: avoid; }
    .role-head { display: flex; justify-content: space-between; align-items: baseline; }
    .role-title { font-weight: bold; font-size: 11pt; color: #0b1020; }
    .role-date { font-size: 9.5pt; color: #555; white-space: nowrap; padding-left: 10px; }
    .role-sub { font-size: 10pt; color: #00708a; font-weight: bold; margin: 1px 0 3px; }
    ul { margin: 2px 0 3px; padding-left: 16px; }
    li { margin-bottom: 1px; }
    .tech { font-size: 9pt; color: #444; }
    .skill-row { margin-bottom: 4px; display: flex; }
    .skill-cat { font-weight: bold; min-width: 170px; color: #0b1020; }
    .skill-items { color: #333; }
    .skill-items strong { color: #00708a; }
    .site-row { margin-top: 2px; }
    .site-name { font-weight: bold; color: #0b1020; }
    .site-row a { color: #00708a; text-decoration: none; font-weight: bold; }
    .early { margin-bottom: 4px; page-break-inside: avoid; }
    .early .role-title { font-size: 10pt; }
    .early-co { color: #00708a; font-weight: bold; }
  </style></head><body>
    <div class="head">
      <div class="head-text">
        <h1>Carlos Andrés Montoya Tobón</h1>
        <div class="subtitle">${s.title}</div>
        <div class="contact">${esc(loc)} &nbsp;·&nbsp; ${link(emailCard.href, emailCard.value)} &nbsp;·&nbsp; ${link(gh.href, `github.com/${gh.value}`)} &nbsp;·&nbsp; ${link(li.href, `linkedin.com/in/${li.value}`)} &nbsp;·&nbsp; ${link('https://www.andresmontoyat.dev', 'andresmontoyat.dev')}</div>
        ${siteRows ? `<div class="contact site-row">${s.sites}: ${siteRows}</div>` : ''}
      </div>
      <img class="photo" src="${photoUri}" alt="" />
    </div>
    <div class="stack"><span class="lbl">${s.stack}</span>${highlights}</div>
    <h2>${s.summary}</h2>
    <div class="summary">${summary}</div>
    <h2>${s.experience}</h2>
    ${roles}
    ${earlier ? `<h2>${esc(earlierTitle(lang))}</h2>${earlier}` : ''}
    <h2>${s.skills}</h2>
    ${skillBlocks}
  </body></html>`
}

async function run() {
  const browser = await chromium.launch()
  mkdirSync(join(root, 'public'), { recursive: true })
  for (const lang of ['en', 'es']) {
    const page = await browser.newPage()
    await page.setContent(buildHtml(lang), { waitUntil: 'networkidle' })
    const out = join(root, 'public', `CarlosMontoya_CV_${lang.toUpperCase()}.pdf`)
    await page.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: '12mm', bottom: '11mm', left: '13mm', right: '13mm' } })
    console.log('wrote', out)
    await page.close()
  }
  await browser.close()
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await run()
}
