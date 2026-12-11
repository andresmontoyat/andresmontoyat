// Which seasonal touch the site wears on a given day. Read in the visitor's browser: the site is static,
// so a date taken at build time would freeze the season until the next deploy.
export const SEASONS = ['christmas', 'halloween', 'birthday']

// month is 1-12, both ends inclusive. Christmas runs over New Year, so it is two ranges.
const WINDOWS = [
  { season: 'christmas', from: [12, 1], to: [12, 31] },
  { season: 'christmas', from: [1, 1], to: [1, 6] },
  { season: 'halloween', from: [10, 24], to: [10, 31] },
  { season: 'birthday', from: [4, 16], to: [4, 16] },
]

const key = ([month, day]) => month * 100 + day

export function seasonFor(date) {
  const today = key([date.getMonth() + 1, date.getDate()])
  const hit = WINDOWS.find(w => today >= key(w.from) && today <= key(w.to))
  return hit ? hit.season : null
}

export function resolveSeason(date, override) {
  if (override === 'off') return null
  if (SEASONS.includes(override)) return override
  return seasonFor(date)
}
