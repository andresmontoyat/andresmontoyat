// The "new skills" toast a completed house raises: the count, the career firsts (the role where a
// technology first appears in the CV) and a capped list of the rest.
export const MAX_LISTED = 6
const MAX_FIRSTS = 2

const COPY = {
  en: { skill: n => (n === 1 ? 'skill' : 'skills'), first: 'first time with' },
  es: { skill: n => (n === 1 ? 'skill' : 'skills'), first: 'primera vez con' },
}

export function skillToastLines({ gained, co }, lang) {
  const c = COPY[lang] || COPY.en
  const firsts = gained.filter(g => g.first).slice(0, MAX_FIRSTS)
  const rest = gained.filter(g => !firsts.includes(g))
  const listed = rest.slice(0, MAX_LISTED).map(g => g.tech)
  const more = rest.length - listed.length
  const tail = listed.join(' · ') + (more > 0 ? ` · +${more}` : '')
  return [
    `+${gained.length} ${c.skill(gained.length)} · ${co}`,
    ...firsts.map(g => `★ ${c.first} ${g.tech} · ${g.year}`),
    ...(tail ? [tail] : []),
  ]
}

const BG = 'rgba(7,9,26,0.9)'
const BORDER = 'rgba(0,229,168,0.55)'
const TITLE = '#00E5A8'
const FIRST = '#ffd94a'
const TEXT = '#eafff6'
const LINE_H = 16
const TOP = 40

export function drawSkillToast(ctx, toast, lang, viewW) {
  const lines = skillToastLines(toast, lang)
  ctx.save()
  ctx.font = 'bold 11px monospace'
  const w = Math.min(viewW - 24, Math.max(...lines.map(l => ctx.measureText(l).width)) + 24)
  const h = lines.length * LINE_H + 12
  const x = (viewW - w) / 2
  ctx.fillStyle = BG
  ctx.fillRect(x, TOP, w, h)
  ctx.strokeStyle = BORDER
  ctx.strokeRect(x + 0.5, TOP + 0.5, w - 1, h - 1)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const colorOf = (line, i) => {
    if (i === 0) return TITLE
    return line.startsWith('★') ? FIRST : TEXT
  }
  lines.forEach((line, i) => {
    ctx.fillStyle = colorOf(line, i)
    ctx.fillText(line, viewW / 2, TOP + 6 + LINE_H * (i + 0.5), w - 16)
  })
  ctx.restore()
}
