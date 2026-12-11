import { useEffect, useState } from 'react'
import { resolveSeason } from './season.js'

export const OFF_KEY = 'cam-season-off'
export const DEV_KEY = 'cam-season-dev'

function read(key) {
  try { return window.localStorage.getItem(key) } catch { return null }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}

// Only the dev server can force a season: in production the date alone decides.
function readDevOverride() {
  if (!import.meta.env.DEV) return null
  return new URLSearchParams(window.location.search).get('season') || read(DEV_KEY)
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

function stateFor(date, override) {
  const season = resolveSeason(date, override)
  return {
    season, override, hidden: season !== null && read(OFF_KEY) === season, reduced: prefersReducedMotion(),
  }
}

const NONE = {
  season: null, override: null, hidden: false, reduced: false,
}

// null season until mounted, so the server render and the first client render agree.
export default function useSeason(now = () => new Date()) {
  const [state, setState] = useState(NONE)

  // Resolved once per page view: a visit that crosses midnight keeps the season it opened with.
  useEffect(() => { setState(stateFor(now(), readDevOverride())) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    const hidden = !state.hidden
    write(OFF_KEY, hidden ? state.season : null)
    setState({ ...state, hidden })
  }

  const setOverride = (value) => {
    if (!import.meta.env.DEV) return
    const override = value === 'auto' ? null : value
    write(DEV_KEY, override)
    setState(stateFor(now(), override))
  }

  return { ...state, toggle, setOverride }
}
